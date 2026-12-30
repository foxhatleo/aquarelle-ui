import { CodeBlock } from "@aquarelle-ui/react/code";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { ComponentIndex as Index, loadDescriptions } from "./component-index";
import { NewCollection } from "./examples/quick-start";
import type { GuideName } from "./project-guide";
import { Chapter, PageLink, Source } from "./reference";
import { exampleSource } from "./source";
import { Welcome } from "./welcome";

export default { title: "Start here" } satisfies Meta;
export const Introduction: StoryObj = { parameters: { fullPage: true }, render: () => <Welcome /> };
export const GettingStarted: StoryObj = {
  name: "Getting started",
  render: () => (
    <Chapter
      section="First steps"
      title="Getting started"
      description="Add the React package, load its styles and put the provider around your app."
    >
      <div className="aq-prose">
        <h2>Render a component</h2>
        <p>
          In your app’s folder, run <code>npm install @aquarelle-ui/react</code>. See{" "}
          <PageLink href="./?path=/story/start-here--integration">Integration</PageLink> to try a local build or add
          optional packages.
        </p>
        <CodeBlock language="TSX" source={exampleSource("first-app").trim()} wrap showWrapControl={false} />
        <p>
          This needs React and React DOM 19.2 or later in the 19.x line and a bundler that loads CSS. Mantine comes with
          the package. Use one provider for the whole document.
        </p>
        <h2>Add what you need</h2>
        <p>
          Chat, tables, code and other{" "}
          <PageLink href="./?path=/story/start-here--component-index">feature components</PageLink> have entries and a
          stylesheet of their own. Fonts and article styles are separate packages. Keep this order and put your own CSS
          last.
        </p>
        <CodeBlock
          language="TypeScript"
          wrap
          showWrapControl={false}
          source={`import "@aquarelle-ui/fonts/styles.css"; // Typefaces to host yourself
import "@aquarelle-ui/react/styles.css";
import "@aquarelle-ui/react/features.css"; // Feature components
import "@aquarelle-ui/prose/styles.css"; // Articles`}
        />
        <h2>Try a component</h2>
        <p>
          Open <PageLink href="./?path=/docs/components-actions-button--docs">Button</PageLink> to see its import and
          props. Playground lets you change them and logs each press under Actions.
        </p>
        <h2>Build a form</h2>
        <p>The browser checks this form and submitting clears it. Connect your own handler to save the title.</p>
      </div>
      <div className="plate">
        <NewCollection />
      </div>
      <Source code={exampleSource("quick-start")} open />
      <div className="aq-prose">
        <h2>Licenses and security</h2>
        <p>
          See the{" "}
          <a href="./notices/third-party.txt" target="_top">
            third-party notices
          </a>{" "}
          for this Storybook. Report vulnerabilities privately to{" "}
          <a href="mailto:aquarelle-ui@d.leoliang.com" dir="ltr" style={{ display: "inline-block" }}>
            aquarelle-ui@d.leoliang.com
          </a>
          .
        </p>
      </div>
    </Chapter>
  ),
};
export const ComponentIndex: StoryObj = {
  name: "Component index",
  loaders: [async () => ({ descriptions: await loadDescriptions() })],
  render: (_, { loaded }) => <Index descriptions={loaded.descriptions} />,
};
/** A guide of the repository. Edit the file, which GitHub shows too. */
const guide = (file: GuideName): StoryObj => ({
  loaders: [async () => ({ ...(await import("./project-guide")) })],
  render: (_, { loaded: { ProjectGuide } }) => <ProjectGuide name={file} />,
});
export const Integration = { ...guide("integration") };
export const ServerRendering = { ...guide("serverRendering"), name: "Server rendering" };
export const Customization = { ...guide("customization") };
export const Accessibility = { ...guide("accessibility") };
export const DesignPrinciples = { ...guide("design"), name: "Design principles" };
export const Typography = { ...guide("typography") };
export const State = { ...guide("state"), name: "State ownership" };
export const Workflows = { ...guide("workflows"), name: "Building with workflows" };
export const Conversation = { ...guide("conversation"), name: "Building a conversation" };
export const Upgrades: StoryObj = {
  render: () => (
    <Chapter section="Maintenance" title="Upgrades" description="Migrate one complete screen at a time.">
      <div className="aq-prose">
        <h2>Existing Mantine apps</h2>
        <p>
          Inventory providers, CSS imports, fonts, direct hooks and portals. Check the resolved React and Mantine
          versions. Replace the root provider and stylesheet together. Switch supported imports, keeping prop names and
          compound APIs. Test dialogs, form focus and appearance persistence before migrating the next screen.
        </p>
        <h2>Stability</h2>
        <p>
          During 0.x, minor releases may require migration. Pin an exact version and read the changelog. From 1.0,
          documented exports, subpaths, role names and public CSS classes follow semantic versioning. Internal selectors
          can change. A removal requires a deprecation notice and a major release.
        </p>
        <p>
          For each upgrade run your application’s type checks, keyboard flows and screenshots against the actual
          tarball. Check both schemes and the defaults for <code>appearance</code> and <code>direction</code>.
        </p>
      </div>
    </Chapter>
  ),
};
