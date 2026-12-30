import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import { Decisions } from "./catalog/decisions";
import { Actions as ActionsDemo } from "./examples/actions";
import { ArticleElements as ArticleElementsDemo } from "./examples/article-elements";
import { Choices as ChoicesDemo } from "./examples/choices";
import { Feedback as FeedbackDemo } from "./examples/feedback";
import { Fields as FieldsDemo } from "./examples/fields";
import { FocusExample } from "./examples/focus";
import { Layout as LayoutDemo } from "./examples/layout";
import { Overlays as OverlaysDemo } from "./examples/overlays";
import { ReadingAids } from "./examples/reading-aids";
import { SearchTools } from "./examples/utility";
import { Chapter, PageLink } from "./reference";
import { exampleSource } from "./source";
const ActionsSource = exampleSource("actions");
const ArticleElementsSource = exampleSource("article-elements");
const ChoicesSource = exampleSource("choices");
const FeedbackSource = exampleSource("feedback");
const FieldsSource = exampleSource("fields");
const LayoutSource = exampleSource("layout");
const OverlaysSource = exampleSource("overlays");
export default { title: "Patterns" } satisfies Meta;
export const Actions: StoryObj = {
  name: "Choosing an action",
  render: () => (
    <Chapter
      section="Patterns"
      measure="column"
      title="Choosing an action"
      description="Use a Button to change something and an Anchor to navigate. Reserve ActionIcon for familiar shortcuts with an accessible name."
      hint={
        <>
          Name every icon button. Convey toggle state with <code>aria-pressed</code>. Keep essential information outside
          tooltips.
        </>
      }
      source={ActionsSource}
    >
      <div className="plate">
        <ActionsDemo />
      </div>
    </Chapter>
  ),
  play: async ({ canvas, userEvent }) => {
    const bookmark = canvas.getByRole("button", { name: "Bookmark" });
    await userEvent.click(bookmark);
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(bookmark);
    await userEvent.keyboard("{Escape}");
  },
};
export const Fields: StoryObj = {
  name: "Form validation",
  render: () => (
    <Chapter
      section="Patterns"
      title="Form validation"
      description="Mark required fields. In a form with several fields, explain the mark once above them. Put the fix beside an invalid field and keep read-only values available for copying."
      hint="Use the visible label as the accessible name. Describe exactly what will repair an invalid field."
      source={FieldsSource}
    >
      <div className="plate">
        <FieldsDemo />
      </div>
    </Chapter>
  ),
};
export const Choices: StoryObj = {
  name: "Choosing an input",
  render: () => (
    <Chapter
      section="Patterns"
      measure="column"
      title="Choosing an input"
      description="Offer a list when you know every value, and a field when people bring their own."
      hint="Use arrow keys to move through suggestions. Test removal and the no-results state with a screen reader."
      source={ChoicesSource}
    >
      <Decisions of="input" />
      <div className="plate">
        <ChoicesDemo />
      </div>
    </Chapter>
  ),
};

export const Feedback: StoryObj = {
  name: "Status and empty states",
  render: () => (
    <Chapter
      section="Patterns"
      title="Status and empty states"
      description="Put a message where people will act on it, and keep it for as long as it matters."
      hint="Keep the next step beside the result. Name the rows that need attention and explain what can be saved."
      source={FeedbackSource}
    >
      <Decisions of="feedback" />
      <div className="plate">
        <FeedbackDemo />
      </div>
    </Chapter>
  ),
};
export const Overlays: StoryObj = {
  name: "Choosing an overlay",
  render: () => (
    <Chapter
      section="Patterns"
      title="Choosing an overlay"
      description="Interrupt people only when a task needs their full attention. Everything else can open beside its button."
      hint="Give dialogs a title. Check Tab, Escape and focus return. Keep hover-only content optional."
      source={OverlaysSource}
    >
      <Decisions of="overlay" />
      <div className="plate">
        <OverlaysDemo />
      </div>
    </Chapter>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Review import" });
    await userEvent.click(trigger);
    const dialog = await within(document.body).findByRole("dialog", { name: "Review import" });
    await waitFor(() => expect(dialog).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const Layout: StoryObj = {
  name: "Responsive layout",
  render: () => (
    <Chapter
      section="Patterns"
      title="Responsive layout"
      description="Use Grid when columns need different widths and SimpleGrid for equal columns. Keep the reading order intact as they stack."
      hint="Keep document order meaningful when columns collapse. Only give a scrolling pane its own tab stop when necessary."
      source={LayoutSource}
    >
      <div className="plate">
        <LayoutDemo />
      </div>
    </Chapter>
  ),
};

export const Utilities: StoryObj = {
  name: "Search tools",
  render: () => (
    <Chapter
      section="Patterns"
      title="Search tools"
      description="Focus a search field, debounce the result message and copy the current query."
      source={exampleSource("utility")}
    >
      <div className="plate">
        <SearchTools />
      </div>
    </Chapter>
  ),
};

export const Hooks: StoryObj = {
  render: () => (
    <Chapter
      section="Patterns"
      title="Hooks"
      description="Use a component first. It already handles names, focus and dismissal. Add a hook for state or measurements that no component owns."
    >
      <article className="aq-prose">
        <h2>Values and preferences</h2>
        <p>
          Use <code>useToggle</code> to cycle a short set of values and <code>useLocalStorage</code> for non-sensitive
          preferences. Read browser state after hydration.
        </p>
        <h2>Size and clicks outside</h2>
        <p>
          Use <code>useResizeObserver</code> for element dimensions, as{" "}
          <PageLink href="./?path=/story/patterns--layout">Responsive layout</PageLink> does. Use{" "}
          <code>useClickOutside</code> only with an equivalent keyboard action.
        </p>
        <h2>Focus</h2>
        <p>
          Dialogs already trap focus. Reserve <code>FocusTrap</code> and <code>useFocusTrap</code> for a custom modal
          interaction with Escape and focus restoration. See{" "}
          <PageLink href="./?path=/story/patterns--focus">Focus and dismissal</PageLink>.
        </p>
        <h2>Search and shortcuts</h2>
        <p>
          Use <code>useDebouncedValue</code> to wait for a pause in typing, <code>useHotkeys</code> for a shortcut and{" "}
          <code>useClipboard</code> to copy a value.{" "}
          <PageLink href="./?path=/story/patterns--utilities">Search tools</PageLink> combines them.
        </p>
      </article>
    </Chapter>
  ),
};

export const Reading: StoryObj = {
  name: "Skip links and wide content",
  render: () => (
    <Chapter
      section="Patterns"
      title="Skip links and wide content"
      description="Put the skip link before repeated navigation and give the destination a tab index of −1."
      hint="Press Tab from the top of the page to reveal the skip link. A region only becomes a tab stop while its content overflows."
      source={exampleSource("reading-aids")}
    >
      <div className="plate">
        <ReadingAids />
      </div>
    </Chapter>
  ),
};

export const ArticleElements: StoryObj = {
  name: "Article elements",
  render: () => (
    <Chapter
      section="Patterns"
      title="Article elements"
      description={
        <>
          Give an article the class <code>aq-prose</code> to style its native elements. Components inside it keep their
          own styles.
        </>
      }
      hint={
        <>
          Add the class <code>aq-not-prose</code> to native content that should keep its own styles.
        </>
      }
      source={ArticleElementsSource}
    >
      <div className="plate">
        <ArticleElementsDemo />
      </div>
    </Chapter>
  ),
};

export const Focus: StoryObj = {
  name: "Focus and dismissal",
  render: () => (
    <Chapter
      section="Patterns"
      title="Focus and dismissal"
      description="Use a dialog for a blocking decision. A small non-modal panel can close on an outside click, Escape or an explicit close button."
      source={exampleSource("focus")}
      hint={
        <>
          Use <code>useFocusTrap</code> only in a modal surface that prevents interaction outside it. Modal and Drawer
          handle focus trapping and restoration for you.
        </>
      }
    >
      <div className="plate">
        <FocusExample />
      </div>
    </Chapter>
  ),
};
