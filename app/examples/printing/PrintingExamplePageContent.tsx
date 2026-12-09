'use client';

import { Button, Group, Paper, Switch } from '@mantine/core';
import { IconPrinter } from '@tabler/icons-react';
import { useState } from 'react';
import { PrintingExample } from './PrintingExample';
import classes from './PrintingExamplePage.module.css';

export function PrintingExamplePageContent() {
  const [pinned, setPinned] = useState(false);
  const [selectable, setSelectable] = useState(false);

  const togglePinned = () => setPinned((value) => !value);
  const toggleSelectable = () => setSelectable((value) => !value);

  return (
    <>
      <Paper p="md" mb="sm" withBorder className={classes.controls}>
        <Group>
          <Button leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>
            Print this page
          </Button>
          <Switch label="Pin first and last columns" checked={pinned} onChange={togglePinned} />
          <Switch label="Enable row selection" checked={selectable} onChange={toggleSelectable} />
        </Group>
      </Paper>
      <PrintingExample pinned={pinned} selectable={selectable} />
    </>
  );
}
