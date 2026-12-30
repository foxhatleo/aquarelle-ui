import type { Meta, StoryObj } from "@storybook/react-vite";

import { Color as ColorPage } from "./foundations/color";
import { DarkMode as DarkModePage } from "./foundations/dark-mode";
import { Depth as DepthPage } from "./foundations/depth";
import { Geometry as GeometryPage } from "./foundations/geometry";
import { Motion as MotionPage } from "./foundations/motion";
import { Theme as ThemePage, ThemePreview } from "./foundations/theme";
import { Tokens as TokensPage } from "./foundations/tokens";
import { Typography as TypographyPage } from "./foundations/typography";

export default { title: "Foundations" } satisfies Meta;

export const Color: StoryObj = { render: () => <ColorPage /> };
export const Typography: StoryObj = { render: () => <TypographyPage /> };
export const Geometry: StoryObj = { name: "Spacing and radius", render: () => <GeometryPage /> };
export const Depth: StoryObj = { name: "Depth and z-index", render: () => <DepthPage /> };
export const Tokens: StoryObj = { render: () => <TokensPage /> };
export const Customization: StoryObj = {
  name: "Theme",
  parameters: { provider: ThemePreview },
  render: () => <ThemePage />,
};
export const DarkMode: StoryObj = { name: "Dark mode", render: () => <DarkModePage /> };

export const Motion: StoryObj = { render: () => <MotionPage /> };
