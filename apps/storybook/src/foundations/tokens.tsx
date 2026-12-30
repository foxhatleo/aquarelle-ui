import { Button, Code, ScrollRegion, Table, Text, TextInput, VisuallyHidden, useClipboard } from "@aquarelle-ui/react";
import {
  foundationVariables,
  fontVariables,
  semanticColors,
  shadows,
  type Accent,
  type ColorRole,
  type Scheme,
} from "@aquarelle-ui/tokens";
import { useState, type CSSProperties } from "react";

import { colorProp } from "../catalog/props";
import { colorGroups, colorRoles, scales } from "../catalog/token-roles";
import { Chapter } from "../reference";
import { useToolbar } from "./toolbar";

interface Token {
  name: string;
  scale: string;
  key: string;
  title: string;
  value: string;
  purpose: string;
  prop?: string | undefined;
}

function colorTokens(accent: Accent, scheme: Scheme): Token[] {
  const colors = semanticColors(accent, scheme);
  return Object.entries(colorGroups).flatMap(([group, pattern]) =>
    (Object.keys(colorRoles) as ColorRole[])
      .filter((key) => pattern.test(key))
      .map((key) => ({
        name: "--aq-" + key,
        scale: "color",
        key,
        title: `${group} (${accent}, ${scheme})`,
        value: colors[key],
        purpose: colorRoles[key].purpose,
        prop: colorProp(key),
      })),
  );
}

function scaleTokens(scheme: Scheme): Token[] {
  const variables: Record<string, string> = {
    ...foundationVariables,
    ...fontVariables(),
    ...Object.fromEntries(Object.entries(shadows[scheme]).map(([key, value]) => ["--aq-shadow-" + key, value])),
  };
  return Object.entries(scales).flatMap(([scale, { title, prop, uses }]) =>
    Object.entries(uses).map(([key, purpose]) => {
      const name = "--aq-" + (scale === "heading" ? key : scale + "-" + key);
      const value = variables[name];
      if (value === undefined) throw new Error("Unknown token " + name);
      return { name, scale, key, title, value, purpose, prop: prop?.(key) };
    }),
  );
}

/** Paint a token with the variable itself, so the sample follows the theme. */
function Sample({ token: { scale, key, name } }: { token: Token }) {
  const value = `var(${name})`;
  const shapes: Record<string, CSSProperties> = {
    color: { background: value },
    space: { inlineSize: value, blockSize: "var(--aq-space-sm)", background: "var(--aq-accent-fill)", border: 0 },
    radius: { borderRadius: value },
    control: { blockSize: value },
    "control-padding": {
      inlineSize: value,
      blockSize: "var(--aq-space-sm)",
      background: "var(--aq-accent-fill)",
      border: 0,
    },
    "control-compact": { blockSize: value },
    "control-fixed": { blockSize: value },
    shadow: { boxShadow: value },
  };
  const words: Record<string, CSSProperties> = {
    type: { fontSize: value },
    weight: { fontWeight: value },
    font: { fontFamily: value },
    heading: {
      fontSize: value,
      fontFamily: `var(--aq-font-${/^h[56]/.test(key) ? "sans" : "serif"})`,
      fontWeight: 600,
    },
  };
  if (shapes[scale]) return <span className="token-shape" aria-hidden="true" style={shapes[scale]} />;
  if (!words[scale] || (scale === "heading" && !key.endsWith("-size"))) return null;
  return (
    <span className="token-word" aria-hidden="true" style={words[scale]}>
      Aa
    </span>
  );
}

function Row({ token, copied, copy }: { token: Token; copied: boolean; copy: () => void }) {
  return (
    <Table.Tr>
      <Table.Td>
        <Sample token={token} />
      </Table.Td>
      <Table.Th scope="row">
        <code className="aq-identifier">{token.name}</code>
        <Text>{token.purpose}</Text>
      </Table.Th>
      <Table.Td>
        <bdi className="aq-identifier">{token.value}</bdi>
      </Table.Td>
      <Table.Td>{token.prop && <Code>{token.prop}</Code>}</Table.Td>
      <Table.Td ta="end">
        <Button variant="default" size="xs" onClick={copy}>
          {copied ? "Copied" : "Copy"}
          <VisuallyHidden> {token.name}</VisuallyHidden>
        </Button>
      </Table.Td>
    </Table.Tr>
  );
}

export function Tokens() {
  const { accent, scheme } = useToolbar();
  const [query, search] = useState("");
  const [last, remember] = useState("");
  const clipboard = useClipboard();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = [...scaleTokens(scheme), ...colorTokens(accent, scheme)].filter(
    ({ name, title, value, purpose, prop }) => {
      const text = [name, title, value, purpose, prop].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    },
  );
  return (
    <Chapter
      section="Foundations"
      title="Tokens"
      description="Every design value, with its CSS variable. Pass the matching prop to a component and use the variable in your own CSS."
    >
      <TextInput
        type="search"
        label="Filter tokens"
        placeholder="e.g. space, border or 1.5rem"
        value={query}
        onChange={(event) => search(event.currentTarget.value)}
      />
      <Text component="output" display="block" c="text-muted" my="md">
        {matches.length === 1 ? "1 token" : `${matches.length} tokens`}
      </Text>
      <ScrollRegion label="Design tokens">
        <Table className="token-table">
          <Table.Thead>
            <Table.Tr>
              <Table.Th scope="col">Sample</Table.Th>
              <Table.Th scope="col">CSS variable</Table.Th>
              <Table.Th scope="col">Value</Table.Th>
              <Table.Th scope="col">Prop</Table.Th>
              <Table.Th scope="col">
                <VisuallyHidden>Copy</VisuallyHidden>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          {Object.entries(Object.groupBy(matches, ({ title }) => title)).map(([title, tokens]) => (
            <Table.Tbody key={title}>
              <Table.Tr>
                <Table.Th colSpan={5} scope="rowgroup">
                  <Text inherit mt="xs">
                    {title}
                  </Text>
                </Table.Th>
              </Table.Tr>
              {tokens?.map((token) => (
                <Row
                  key={token.name}
                  token={token}
                  copied={clipboard.copied && last === token.name}
                  copy={() => {
                    clipboard.copy(`var(${token.name})`);
                    remember(token.name);
                  }}
                />
              ))}
            </Table.Tbody>
          ))}
        </Table>
      </ScrollRegion>
      <VisuallyHidden aria-live="polite">{clipboard.copied && `Copied var(${last})`}</VisuallyHidden>
    </Chapter>
  );
}
