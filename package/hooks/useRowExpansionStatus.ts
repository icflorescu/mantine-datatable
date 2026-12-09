import { useMantineTheme } from '@mantine/core';
import { useReducedMotion, useTimeout } from '@mantine/hooks';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Extra time added to the fallback timer that can remove the expansion rows
 * after a collapse. Mantine's Collapse starts its height transition only
 * after two animation frames (plus however long a busy main thread takes to
 * run them), so a timer set to exactly `transitionDuration` can fire while
 * the transition is still running and remove the rows mid-animation.
 */
// About six frames at 60fps: enough slack for the delayed transition start
// without leaving invisible rows hanging around for long if the transition
// end event is ever lost.
const FALLBACK_DELAY_BUFFER = 100;

export function useRowExpansionStatus(
  open: boolean,
  transitionDuration?: number
): { expanded: boolean; visible: boolean; onTransitionEnd: () => void } {
  const [expanded, setExpanded] = useState(open);
  const [visible, setVisible] = useState(open);

  // Mirror the effective duration calculation of the Mantine Collapse
  // component, so that the fallback timer below agrees with the transition
  // Collapse actually runs (in particular, it is 0 when reduced motion is
  // respected, in which case no transition runs at all).
  const theme = useMantineTheme();
  const shouldReduceMotion = useReducedMotion();
  const duration = theme.respectReducedMotion && shouldReduceMotion ? 0 : (transitionDuration ?? 200);

  const hide = useTimeout(() => setVisible(false), duration === 0 ? 0 : duration + FALLBACK_DELAY_BUFFER);

  const openRef = useRef(open);

  // The expanding flip must happen only after the collapsed rows have been
  // committed and painted at least once; otherwise Collapse mounts straight
  // into its fully expanded state and no animation runs. A zero timeout does
  // not guarantee that ordering - it can fire before React has committed the
  // `visible` render, in which case both state updates are batched together
  // (this is what happens on a busy main thread, notably in Safari, where it
  // makes expanded content suddenly jump to full height). Waiting for two
  // animation frames guarantees a painted collapsed frame in between.
  const expandAnimationFrames = useRef<number[]>([]);
  const cancelExpand = useCallback(() => {
    expandAnimationFrames.current.forEach((frameId) => {
      cancelAnimationFrame(frameId);
    });
    expandAnimationFrames.current = [];
  }, []);

  useEffect(() => {
    openRef.current = open;
    if (open) {
      hide.clear();
      setVisible(true);
      const firstFrame = requestAnimationFrame(() => {
        const secondFrame = requestAnimationFrame(() => setExpanded(true));
        expandAnimationFrames.current.push(secondFrame);
      });
      expandAnimationFrames.current.push(firstFrame);
    } else {
      cancelExpand();
      setExpanded(false);
      hide.start();
    }
  }, [cancelExpand, hide, open]);

  useEffect(() => cancelExpand, [cancelExpand]);

  // Remove the expansion rows as soon as the collapse transition actually
  // ends, whatever the browser and however long its start was delayed, instead
  // of guessing its end with a timer. The fallback timer above only steps in
  // when no transition runs (duration of 0) or its end event never fires.
  // Collapse also reports the end of expanding transitions, hence the guard.
  const onTransitionEnd = () => {
    if (!openRef.current) {
      hide.clear();
      setVisible(false);
    }
  };

  return { expanded, visible, onTransitionEnd };
}
