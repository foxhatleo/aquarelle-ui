import type { Breadcrumbs, Burger, NavLink, Pagination, PaginationLabel, Stepper, Tabs } from "@mantine/core";

import { type Labels, ink, movement } from "./shared.js";

// Mantine picks white or black by the light scheme alone.
const tabs: Record<string, string> = { "--tabs-text-color": ink() };

export function navigation(labels: Labels) {
  const position = labels.pagination?.position;
  return {
    Breadcrumbs: { classNames: { root: "aq-crumbs", breadcrumb: "aq-crumb" } } satisfies Parameters<
      typeof Breadcrumbs.extend
    >[0],
    Burger: { defaultProps: movement, classNames: { root: "aq-burger" } } satisfies Parameters<typeof Burger.extend>[0],
    NavLink: {
      classNames: {
        root: "aq-nav-link aq-hover",
        section: "aq-nav-link-section",
        label: "aq-nav-link-label",
        chevron: "aq-nav-link-chevron",
      },
    } satisfies Parameters<typeof NavLink.extend>[0],
    Pagination: {
      classNames: {
        root: "aq-pages",
        items: "aq-page-items",
        label: "aq-page-label",
        control: "aq-page aq-tabular aq-hover",
        dots: "aq-page-dots",
      },
      defaultProps: {
        // The numbers have no boxes that would need space between them.
        gap: 2,
        layout: "responsive",
        getControlProps: (key) => ({
          "aria-label":
            labels.pagination?.[key] ??
            { first: "First page", previous: "Previous page", next: "Next page", last: "Last page" }[key],
        }),
      },
      vars: (_, { total }) => ({
        root: {
          "--pagination-active-bg": "var(--aq-accent-subtle)",
          "--pagination-active-color": "var(--aq-on-accent-subtle)",
          // The width of every number, so that the row keeps its place. Longer numbers grow by themselves.
          "--aq-page-width": `max(var(--pagination-control-size), ${Math.min(String(total).length, 4) * 0.65 + 0.5}em)`,
        },
      }),
    } satisfies Parameters<typeof Pagination.extend>[0],
    PaginationLabel: {
      defaultProps: position ? { formatLabel: ({ page, totalPages }) => position(page, totalPages) } : {},
    } satisfies Parameters<typeof PaginationLabel.extend>[0],
    Stepper: {
      classNames: (_, props) => ({
        step: props.orientation === "vertical" ? "aq-step-button aq-step" : "aq-step-button",
        steps: props.orientation === "vertical" ? "" : "aq-steps",
        separator: "aq-step-line",
        stepIcon: "aq-step-icon",
        stepBody: "aq-step-body",
        stepLabel: "aq-step-label",
        stepDescription: "aq-step-description",
      }),
      vars: (_, { color }) => ({ root: { "--stepper-icon-color": ink(color) } }),
    } satisfies Parameters<typeof Stepper.extend>[0],
    Tabs: {
      classNames: (_, props) => ({
        panel: props.orientation === "vertical" ? "aq-vertical-panel" : props.inverted ? "aq-panel-above" : "aq-panel",
        list: props.orientation === "vertical" ? "aq-vertical-tabs" : "",
        tabLabel: props.orientation === "vertical" ? "aq-vertical-tab-label" : "",
        tab: props.variant === "pills" ? "aq-tab aq-hover aq-pill-tab" : "aq-tab aq-hover",
      }),
      vars: () => ({ root: tabs }),
    } satisfies Parameters<typeof Tabs.extend>[0],
  };
}
