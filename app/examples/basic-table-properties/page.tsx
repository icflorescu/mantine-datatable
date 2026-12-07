import { Code } from '@mantine/core';
import type { Route } from 'next';
import { MANTINE_LINK, PRODUCT_NAME } from '~/app/config';
import { CodeBlock } from '~/components/CodeBlock';
import { ExternalLink } from '~/components/ExternalLink';
import { InternalLink } from '~/components/InternalLink';
import { PageNavigation } from '~/components/PageNavigation';
import { PageSubtitle } from '~/components/PageSubtitle';
import { PageTitle } from '~/components/PageTitle';
import { Txt } from '~/components/Txt';
import { UnorderedList } from '~/components/UnorderedList';
import { readCodeFile } from '~/lib/code';
import { allPromiseProps, getRouteMetadata } from '~/lib/utils';
import { BasicTablePropertiesPageContent } from './BasicTablePropertiesPageContent';
import { ThemeDefaultPropsExample } from './ThemeDefaultPropsExample';

const PATH: Route = '/examples/basic-table-properties';

export const metadata = getRouteMetadata(PATH);

export default async function BasicTablePropertiesExamplePage() {
  const { code, themeCode, themeDefaultPropsCode } = await allPromiseProps({
    code: readCodeFile<string>(`${PATH}/BasicTablePropertiesExample.tsx`),
    themeCode: readCodeFile<string>(`${PATH}/theme.ts`),
    themeDefaultPropsCode: readCodeFile<string>(`${PATH}/ThemeDefaultPropsExample.tsx`),
  });

  return (
    <>
      <PageTitle of={PATH} />
      <Txt>
        The DataTable component passes most properties of the underlying{' '}
        <ExternalLink to={`${MANTINE_LINK}/core/table/`}>Mantine Table</ExternalLink> component through, and implements
        a number of additional ones. Try customizing some of them interactively below:
      </Txt>
      <BasicTablePropertiesPageContent initialCode={code} />
      <PageSubtitle value="Things to keep in mind" />
      <UnorderedList>
        <li>
          row borders are shown by default; set <Code>withRowBorders={'{false}'}</Code> to hide them;
        </li>
        <li>
          <Code>borderRadius</Code> is meant to round the corners of the outer table border, so it can only be set
          together with <Code>withTableBorder</Code> (TypeScript will complain otherwise);
        </li>
        <li>
          <Code>horizontalSpacing</Code>, <Code>verticalSpacing</Code>, <Code>fz</Code>, <Code>borderRadius</Code> and{' '}
          <Code>shadow</Code> accept a key of the corresponding Mantine theme property (<Code>xs</Code>, <Code>sm</Code>
          , <Code>md</Code>, <Code>lg</Code> or <Code>xl</Code>) as well as any valid CSS value;
        </li>
        <li>
          <Code>verticalAlign</Code> controls the vertical alignment of row cells and defaults to <Code>center</Code>;
          its effect is only visible when some cells span multiple lines (such as the <em>Mission statement</em> column
          above).
        </li>
      </UnorderedList>
      <PageSubtitle value="Setting default properties in the theme" />
      <Txt>
        If most tables in your application share the same properties, you don’t have to repeat them over and over. Just
        like Mantine components, {PRODUCT_NAME} reads{' '}
        <ExternalLink to={`${MANTINE_LINK}/theming/default-props/`}>default properties</ExternalLink> from the{' '}
        <Code>components</Code> object of the Mantine theme, under the <Code>DataTable</Code> key:
      </Txt>
      <CodeBlock fileName="theme.ts" code={themeCode} />
      <Txt>
        Pass the theme to your <Code>MantineProvider</Code> as usual, and all tables will use these properties by
        default. The properties you pass to a table always take precedence over the ones in the theme; in the example
        below, the second table overrides some of them:
      </Txt>
      <ThemeDefaultPropsExample />
      <CodeBlock code={themeDefaultPropsCode} />
      <Txt info>
        Any DataTable property can be set in the theme, including{' '}
        <InternalLink to="/examples/default-column-properties">
          <Code>defaultColumnProps</Code>
        </InternalLink>
        . You can also provide a function receiving the theme and returning the default properties. Keep in mind that
        default properties are shallow-merged with the ones passed to a table, so an object property such as{' '}
        <Code>classNames</Code>, <Code>styles</Code> or <Code>defaultColumnProps</Code> passed to a table replaces the
        one set in the theme instead of being merged with it.
      </Txt>
      <PageSubtitle value="Other table properties" />
      <Txt>
        Since {PRODUCT_NAME} passes unknown properties down to the Mantine Table component, you can also use other{' '}
        <ExternalLink to={`${MANTINE_LINK}/core/table/?t=props`}>Table properties</ExternalLink>, such as{' '}
        <Code>tabularNums</Code> (which applies <Code>font-variant-numeric: tabular-nums</Code>, so that numbers in
        different rows line up nicely).
      </Txt>
      <Txt>Other examples cover related properties in more detail:</Txt>
      <UnorderedList compact>
        <li>
          <InternalLink to="/examples/overriding-the-default-styles">overriding the default styles</InternalLink>{' '}
          &mdash; text, background, border, striped and hover colors, class names and styles;
        </li>
        <li>
          <InternalLink to="/examples/scrollable-vs-auto-height">scrollable vs. auto-height</InternalLink> &mdash;{' '}
          <Code>height</Code>, <Code>minHeight</Code> and <Code>maxHeight</Code>;
        </li>
        <li>
          <InternalLink to="/examples/disabling-text-selection">disabling text selection</InternalLink> &mdash;{' '}
          <Code>textSelectionDisabled</Code>.
        </li>
      </UnorderedList>
      <Txt>Head over to the next example to discover more features.</Txt>
      <PageNavigation of={PATH} />
    </>
  );
}
