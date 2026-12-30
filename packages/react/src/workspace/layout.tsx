"use client";
import { Title } from "@mantine/core";
import { useIsomorphicEffect, useMergedRef } from "@mantine/hooks";
import { useCallback, useEffect, useState, useRef, useId, type ReactNode } from "react";

import { SkipLink } from "../patterns/skip-link.js";
import { useLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { useControllable, type Ownership } from "../state/model.js";
import { Drawer } from "../state/overlays.js";
import { groupProps, type RootProps } from "../state/root.js";
import { watchFocus } from "./focus.js";
import { shellEnglish, type AppShellLabels } from "./labels.js";

/** Root attributes go to the element around the navigation and the content. */
export type AppShellProps = Ownership<boolean, "opened", "defaultOpened"> & {
  /** Links beside the page, or a function that receives a way to close the drawer on narrow screens. */
  sidebar: ReactNode | ((close: () => void) => ReactNode);
  /**
   * The page. A function receives the button that opens the navigation on narrow screens, for a row of your own such as
   * the actions of a PageHeader. Always render it. Otherwise it has a row above the page.
   */
  children: ReactNode | ((navigation: ReactNode) => ReactNode);
  /** Whether the drawer of a narrow page is open, when the application owns the state. */
  opened?: boolean;
  /**
   * Whether the drawer of a narrow page starts open. It then appears after hydration.
   * @default false
   */
  defaultOpened?: boolean;
  /**
   * Make the shell the frame of the whole page. It fills the window, keeps its content off the edges, and its
   * navigation stays in view. Leave it out for a shell inside a page.
   * @default false
   */
  fullPage?: boolean;
  /** Requests a change when you set `opened`. Otherwise reports it. An open drawer closes on a wide page. */
  onOpenedChange?: (opened: boolean) => void;
  /** Replace the provider's labels for this shell. */
  labels?: AppShellLabels;
} & RootProps<HTMLDivElement>;
/** Follow the layout that the stylesheet chooses, and keep focus when the rail, its button or the drawer goes away. */
function useRail(open: boolean, set: (opened: boolean) => void) {
  const [compact, layout] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const opener = useRef<{ element: HTMLElement; focus: ReturnType<typeof watchFocus> }>(null);
  const placeOpener = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const focus = watchFocus(element);
    opener.current = { element, focus };
    return () => {
      opener.current = null;
      focus.stop();
    };
  }, []);
  // The observer outlives each render, because a new one would measure again and act without a resize.
  const latest = useRef({ open, set });
  useIsomorphicEffect(() => {
    latest.current = { open, set };
  });
  useEffect(() => {
    const el = shell.current;
    const rail = el?.querySelector<HTMLElement>(".aq-rail");
    if (!el || !rail) return;
    const railFocus = watchFocus(rail);
    let previous: boolean | undefined;
    const observer = new ResizeObserver(() => {
      if (!el.getClientRects().length) {
        railFocus.forget();
        opener.current?.focus.forget();
        return;
      }
      // The page can hide the button that it places itself, or add it later. The rail is always here.
      const next = !rail.getClientRects().length;
      if (next === previous) return;
      const crossed = previous !== undefined;
      previous = next;
      layout(next);
      if (!crossed) return;
      const { open: wasOpen, set: request } = latest.current;
      // Move focus before React removes the links that hold it.
      if (next && railFocus.held()) opener.current?.element.querySelector("button")?.focus();
      if (!next && opener.current?.focus.held()) content.current?.focus();
      else if (!next && wasOpen) {
        const drawer = menu.current?.closest("[role=dialog]");
        const active = document.activeElement;
        // A dialog that was opened from the drawer keeps its focus.
        if (drawer && (active === document.body || drawer.contains(active))) content.current?.focus();
      }
      if (wasOpen) request(false);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      railFocus.stop();
    };
  }, []);
  return { compact, shell, opener: placeOpener, menu, content };
}
export function AppShell({
  opened,
  defaultOpened,
  onOpenedChange,
  sidebar,
  children,
  fullPage = false,
  labels: own,
  ref,
  ...rest
}: AppShellProps) {
  const labels = useLabels("appShell", shellEnglish, own);
  const [open, set] = useControllable(opened, defaultOpened ?? false, onOpenedChange);
  const id = useId();
  const { compact, shell, opener, menu, content } = useRail(open, set);
  const root = useMergedRef(shell, ref);
  const links = typeof sidebar === "function" ? sidebar(() => set(false)) : sidebar;
  const button = (
    <div className="aq-mobile-menu" ref={opener}>
      <Drawer
        opened={open && compact}
        onOpenedChange={set}
        title={labels.navigation}
        renderTrigger={(props) => (
          <Button variant="default" {...props}>
            {labels.navigation}
          </Button>
        )}
      >
        <nav aria-label={labels.navigation} ref={menu}>
          {compact && links}
        </nav>
      </Drawer>
    </div>
  );
  const placed = typeof children === "function";
  return (
    <div {...groupProps("aq-shell", rest)} data-full-page={fullPage || undefined} ref={root}>
      <SkipLink href={`#${id}`}>{labels.skip}</SkipLink>
      <nav aria-label={labels.navigation} className="aq-rail aq-hyphenate">
        <div>{!compact && links}</div>
      </nav>
      <div>
        {!placed && button}
        <div className="aq-shell-main" id={id} ref={content} tabIndex={-1}>
          {placed ? children(button) : children}
        </div>
      </div>
    </div>
  );
}
/** Root attributes go to the row that holds the heading and the actions. */
export interface PageHeaderProps extends RootProps<HTMLDivElement> {
  /** The heading of the page or section. */
  title: ReactNode;
  /** A quiet line below the heading, such as a count. */
  description?: ReactNode;
  /** Buttons at the end of the row. They wrap below the heading when there is no room. */
  actions?: ReactNode;
  /**
   * The heading level. Use 1 once per page.
   * @default 1
   */
  order?: 1 | 2 | 3;
}
export function PageHeader({ title, description, actions, order = 1, ...rest }: PageHeaderProps) {
  return (
    <div {...groupProps("aq-page-head", rest)}>
      <div>
        <Title order={order}>{title}</Title>
        {description && <div className="aq-caption">{description}</div>}
      </div>
      {actions}
    </div>
  );
}
