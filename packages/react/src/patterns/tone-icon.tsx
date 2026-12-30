import type { IconProps } from "../icons/icon.js";
import { CheckCircleBold, InfoBold, MinusCircleBold, WarningBold, XCircleBold } from "../icons/phosphor.js";
import type { Tone } from "../theme/tones.js";

const icons: Record<Tone, typeof InfoBold> = {
  success: CheckCircleBold,
  warning: WarningBold,
  danger: XCircleBold,
  info: InfoBold,
  neutral: MinusCircleBold,
};
/** The icon of a tone. Beside small words it takes 16px, because the sign inside the outline blurs in a smaller one. */
export function ToneIcon({ tone, size = "1.143em", style }: { tone: Tone } & Pick<IconProps, "size" | "style">) {
  const Icon = icons[tone];
  return <Icon size={size} style={style} />;
}
