import { Code } from '@mantine/core';
import type { Route } from 'next';
import { PRODUCT_NAME } from '~/app/config';
import { CodeBlock } from '~/components/CodeBlock';
import { PageNavigation } from '~/components/PageNavigation';
import { PageTitle } from '~/components/PageTitle';
import { Txt } from '~/components/Txt';
import { readCodeFile } from '~/lib/code';
import { getRouteMetadata } from '~/lib/utils';
import classes from './PrintingExamplePage.module.css';
import { PrintingExamplePageContent } from './PrintingExamplePageContent';

const PATH: Route = '/examples/printing';

export const metadata = getRouteMetadata(PATH);

export default async function PrintingExamplePage() {
  const code = await readCodeFile<string>(`${PATH}/PrintingExample.tsx`);

  return (
    <>
      <div className={classes.screenOnly}>
        <PageTitle of={PATH} />
        <Txt>
          A {PRODUCT_NAME} that is vertically scrollable on screen is printed at its full height: the on-screen{' '}
          <Code>height</Code> and overflow constraints are released automatically in the print stylesheet, so no rows
          are lost. The browser repeats the table header on every page, and sticky elements such as pinned columns, the
          selection column and the footer become static.
        </Txt>
        <Txt>
          Use the button below (or your browser’s print command) to print a 200-record table. Toggle the switches to
          test pinned columns and row selection:
        </Txt>
        <Txt>
          Print output is limited to the width of the page: a table wider than the printable area will be scaled down or
          clipped by the browser, so print in landscape or use fewer, narrower columns if you need predictable output.
        </Txt>
        <Txt info title="Heads up">
          Enable your browser’s “background graphics” option to keep the striped rows in the printed output.
        </Txt>
      </div>
      <PrintingExamplePageContent />
      <div className={classes.screenOnly}>
        <CodeBlock code={code} />
        <Txt>Head over to the next example to discover more features.</Txt>
        <PageNavigation of={PATH} />
      </div>
    </>
  );
}
