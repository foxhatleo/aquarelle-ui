"use client";
import { rem, Spoiler as BaseSpoiler, useProps, type SpoilerProps as BaseProps } from "@mantine/core";
import type { ComponentProps } from "react";

import type { StrictProps } from "../components/props.js";
import { withStatics, type WithStatics } from "./statics.js";

export type SpoilerProps = StrictProps<ComponentProps<typeof BaseSpoiler>>;

/** The last line fades out. This mask is a line taller than an open spoiler, so the fade leaves with the height. */
const fade = "linear-gradient(#000 calc(100% - 1lh), transparent) 0 0 / 100% calc(100% + 1lh)";
const movement = "max-height, -webkit-mask-size, mask-size";

function FadingSpoiler(props: BaseProps) {
  const { maxHeight } = useProps("Spoiler", { maxHeight: 100 }, props);
  // The end of a whole line, but never less than one.
  const cut = `max(1lh, round(down, ${rem(maxHeight)}, 1lh))`;
  return <BaseSpoiler {...props} __vars={{ "--aq-cut": cut, "--aq-fade": fade, "--aq-moves": movement }} />;
}
export const Spoiler: WithStatics<SpoilerProps, typeof BaseSpoiler> = /* @__PURE__ */ withStatics(
  FadingSpoiler,
  BaseSpoiler,
);
