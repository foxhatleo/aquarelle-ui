import { AquarelleProvider, type AquarelleProviderProps } from "@aquarelle-ui/react";
import { accents, defaultAccent } from "@aquarelle-ui/tokens";
import type { DocsContainerProps } from "@storybook/addon-docs/blocks";
import type { Decorator, Preview } from "@storybook/react-vite";
import { lazy, Suspense, type ComponentType } from "react";

import "@aquarelle-ui/fonts/styles.css";
import "@aquarelle-ui/react/styles.css";
import "@aquarelle-ui/react/features.css";
import "@aquarelle-ui/prose/styles.css";
import "../src/catalog.css";
import type { PropsWithChildren } from "react";
import { useGlobals } from "storybook/preview-api";
import { MINIMAL_VIEWPORTS } from "storybook/viewport";

import { Settings } from "../src/catalog/settings";
import { resolveScheme } from "../src/catalog/theme";

const Guide = lazy(() => import("../src/catalog/guide").then((m) => ({ default: m.Guide })));
const Container = lazy(() => import("../src/catalog/guide").then((m) => ({ default: m.GuideContainer })));
function GuideContainer(props: PropsWithChildren<DocsContainerProps>) {
  return (
    <Suspense fallback={<p>Loading documentation…</p>}>
      <Container {...props} />
    </Suspense>
  );
}

// Storybook opens links in the manager. A link to a place on the page would replace the whole catalog with the preview.
document.addEventListener(
  "click",
  ({ target }) => {
    const link = target instanceof Element && target.closest('a[href^="#"]:not([target])');
    if (link) link.setAttribute("target", "_self");
  },
  true,
);

// The toolbar owns the appearance. Setting it from an effect would turn off transitions with every change of a control.
const Frame: Decorator = (Story, { globals, parameters, title }) => {
  const [, updateGlobals] = useGlobals();
  // One provider owns the document. A story that needs other options replaces it instead of adding a second one.
  const Provider: ComponentType<AquarelleProviderProps> = parameters.provider ?? AquarelleProvider;
  return (
    <Provider
      accent={globals.accent}
      appearance={globals.appearance}
      onAppearanceChange={(appearance) => updateGlobals({ appearance })}
      direction={globals.direction}
    >
      <main
        className={parameters.fullPage ? "full-plate" : "sample-plate"}
        data-group={title.split("/")[1]}
        data-section={title.split("/")[0]}
      >
        <Settings value={globals}>
          <Story />
        </Settings>
      </main>
    </Provider>
  );
};
export default {
  // Controls leave out the attributes that every element shares. Show the ones that a named state sets.
  argTypesEnhancers: [
    ({ argTypes, initialArgs }) =>
      Object.fromEntries(
        Object.entries(argTypes).map(([name, type]) => [
          name,
          name in initialArgs && type.table?.disable ? { ...type, table: { ...type.table, disable: false } } : type,
        ]),
      ),
  ],
  // Some components measure themselves before the provider sets the scheme. Without this their colors would fade in.
  beforeEach: ({ globals, parameters }) => {
    document.documentElement.dataset.mantineColorScheme = resolveScheme(globals.appearance);
    document.documentElement.lang = parameters.lang ?? "en";
  },
  afterEach: ({ canvasElement, id }) => {
    canvasElement.dataset.completed = id;
  },
  globalTypes: {
    accent: { description: "Accent", toolbar: { icon: "paintbrush", items: [...accents], dynamicTitle: true } },
    appearance: {
      description: "Appearance",
      toolbar: { icon: "contrast", items: ["light", "dark", "system"], dynamicTitle: true },
    },
    direction: {
      // A sentence ends on the wrong side in this check of the layout. Localized records shows real right-to-left text.
      description: "Layout direction of the English pages",
      toolbar: {
        icon: "paragraph",
        items: [
          { value: "ltr", title: "Left to right" },
          { value: "rtl", title: "Right to left, English words" },
        ],
        dynamicTitle: true,
      },
    },
  },
  // Standalone browser tests run their own full-document axe scan, including portals.
  initialGlobals: {
    a11y: { manual: new URLSearchParams(location.search).has("externalAudit") },
    accent: defaultAccent,
    appearance: "light",
    direction: "ltr",
  },
  parameters: {
    docs: { page: Guide, container: GuideContainer },
    layout: "fullscreen",
    a11y: { test: "error" },
    backgrounds: { disable: true },
    viewport: { options: MINIMAL_VIEWPORTS },
  },
  decorators: [Frame],
} satisfies Preview;
