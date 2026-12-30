import { AquarelleProvider, Tabs, useAquarelle } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { DocsContainer, DocsContext, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import {
  use,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ContextType,
  type PropsWithChildren,
} from "react";

import { Source } from "../reference";
import { Advice, type AdviceInfo } from "./advice";
import inventory from "./inventory.json";
import { groupFor, pathFor, pageUrl, withGlobals } from "./links";
import { stateOf, usageFor } from "./props";
import { inlineCode, Reference, Types, type Demo } from "./reference";
import { theme, systemScheme, resolveScheme } from "./theme";

import "./guide.css";

export interface GuideInfo extends AdviceInfo {
  name: string;
  description: string;
  /** How to use the component in an application, whatever the example shows. */
  guidance: string;
  related: string[];
  /** A workflow that shows the component in a complete task. */
  workflow?: { label: string; id: string };

  Example: ComponentType;
  demoSource?: string;
  /** The variants and sizes side by side. */
  Gallery?: ComponentType;
  /** The names that the example sets or logs. The story adds them. */
  demo: string[];
}

function subscribe(listener: () => void) {
  const media = systemScheme();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
function Surface({ context, children }: PropsWithChildren<DocsContainerProps>) {
  const { appearance } = useAquarelle();
  const scheme = useSyncExternalStore(subscribe, () => resolveScheme(appearance));
  const { globals } = context.getStoryContext(context.storyById());
  return (
    <DocsContainer context={context} theme={theme(globals.accent, scheme)}>
      {children}
    </DocsContainer>
  );
}
export function GuideContainer({ context, children }: PropsWithChildren<DocsContainerProps>) {
  const { globals } = context.getStoryContext(context.storyById());
  return (
    <AquarelleProvider appearance={globals.appearance} accent={globals.accent} direction={globals.direction}>
      <Surface context={context}>{children}</Surface>
    </AquarelleProvider>
  );
}

function Part({ name, url, demo }: { name: string; url: string; demo: Demo }) {
  const [open, toggle] = useState(false);
  return (
    <details open={open} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>{name}</summary>
      {open && (
        <>
          <p>
            {inlineCode(inventory.placement[name as keyof typeof inventory.placement])}
            {!name.includes(".") && (
              <>
                {" "}
                You can also import <code>{name}</code> from <code>@aquarelle-ui/react</code>.
              </>
            )}
          </p>
          <a href={url} target="_top">
            Try {name}
          </a>
          <Reference name={name} demo={demo} />
        </>
      )}
    </details>
  );
}
const files = import.meta.glob<string>(["../components/*.tsx", "!../components/*.stories.tsx"], {
  query: "?raw",
  import: "default",
});
function ExampleSource({ name }: { name: string }) {
  const [code, setCode] = useState("");
  const path = "../components/" + name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase() + ".tsx";
  useEffect(() => {
    const load = files[path];
    if (!load) throw Error("Missing source for " + path);
    void load().then(setCode);
  }, [path]);
  return code ? <Source label="Playground source" code={code.trim()} /> : <p>Loading example…</p>;
}
type Story = ReturnType<ContextType<typeof DocsContext>["componentStories"]>[number];
const demoOf = ({ initialArgs, parameters }: Story): Demo => ({ args: initialArgs, names: parameters.catalog.demo });
export function Guide() {
  const context = use(DocsContext);
  const [primary, ...stories] = context.componentStories();
  if (!primary) return null;
  const info = primary.parameters.catalog as GuideInfo;
  const { name, description, guidance, accessibility, tryIt, workflow, Example, demoSource, Gallery } = info;
  const related = info.related.filter((other) => !info.alternatives?.[other]);
  const state = stateOf(name, info.demo);
  const parts = [
    ...(inventory.parts[name as keyof typeof inventory.parts] ?? []),
    ...(inventory.nested[name as keyof typeof inventory.nested] ?? []),
  ];
  // Parts have their own section, and a replay only repeats a state for the tests. Both leave the sidebar too.
  const scenarios = stories.filter((s) => s.tags.includes("dev"));
  const path = pathFor(name);
  const { globals } = context.getStoryContext(primary);
  const link = (id: string) => withGlobals("./?path=/story/" + id, globals);
  return (
    <main>
      <article className="aq-guide sb-unstyled">
        <header>
          <div className="aq-eyebrow">{groupFor(name)}</div>
          <h1>{name}</h1>
          <p>{inlineCode(description)}</p>
        </header>
        <section className="guide-demo">
          <div className="guide-preview">
            <Example {...primary.initialArgs} />
          </div>{" "}
          {tryIt && <p>{inlineCode(tryIt)}</p>}
          <div className="guide-links">
            <a href={link(primary.id)} target="_top">
              Open Playground
            </a>
            {scenarios.map((s) => (
              <a key={s.id} href={link(s.id)} target="_top">
                {s.name}
              </a>
            ))}
          </div>
        </section>
        {Gallery && (
          <section className="guide-gallery">
            <h2>Appearance</h2>
            <Gallery />
          </section>
        )}
        <h2>Usage</h2>
        <p>{inlineCode(guidance)}</p>
        <Advice info={info} globals={globals} />
        {workflow && (
          <p>
            <a target="_top" href={link(workflow.id)}>
              See it in {workflow.label}
            </a>
          </p>
        )}
        {demoSource ? (
          <Tabs defaultValue="basic" key={name}>
            <Tabs.List aria-label={name + " examples"}>
              <Tabs.Tab value="basic">Basic</Tabs.Tab>
              <Tabs.Tab value="interactive">Interactive example</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="basic">
              <CodeBlock language="TSX" source={usageFor(name)} wrap showWrapControl={false} />
            </Tabs.Panel>
            <Tabs.Panel value="interactive">
              <CodeBlock language="TSX" source={demoSource.trim()} defaultWrap />
            </Tabs.Panel>
          </Tabs>
        ) : (
          <CodeBlock language="TSX" source={usageFor(name)} wrap showWrapControl={false} />
        )}
        <p>
          Wrap your app in <code>AquarelleProvider</code>.{" "}
          {path !== "@aquarelle-ui/react" && (
            <>
              Load <code>@aquarelle-ui/react/features.css</code> after the base stylesheet.{" "}
            </>
          )}
          <a target="_top" href={link("start-here--getting-started")}>
            Setup guide
          </a>
        </p>
        {!demoSource && <ExampleSource name={name} key={"source-" + name} />}
        {accessibility && (
          <>
            <h2>Accessibility</h2>
            <p>{inlineCode(accessibility)}</p>
          </>
        )}
        <h2>API reference</h2>
        <p>
          Open Playground to edit props and inspect events.{" "}
          {state && (
            <>
              Pass <code>{state.initial}</code> to let the component manage its state, or <code>{state.value}</code>{" "}
              with <code>{state.event}</code> to manage it yourself.
            </>
          )}
        </p>
        <Reference name={name} demo={demoOf(primary)} />
        <Types components={[name, ...parts]} />
        {parts.length > 0 && (
          <section className="guide-parts">
            <h2>Composition</h2>
            {parts.map((part) => {
              const s = stories.find((st) => st.name === part);
              return s && <Part key={part} name={part} url={link(s.id)} demo={demoOf(s)} />;
            })}
          </section>
        )}
        {related.length > 0 && (
          <>
            <h2>Related components</h2>
            <div className="guide-links">
              {related.map((item) => (
                <a key={item} target="_top" href={withGlobals(pageUrl(item), globals)}>
                  {item}
                </a>
              ))}
            </div>
          </>
        )}
      </article>
    </main>
  );
}
