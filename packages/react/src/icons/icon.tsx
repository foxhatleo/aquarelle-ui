import type { ComponentProps } from "react";

export interface IconProps extends ComponentProps<"svg"> {
  /**
   * The width and height. The drawing keeps a margin inside them.
   * @default "1em"
   */
  size?: string | number;
}
/** Turn a drawing on Phosphor's grid into a component. The control or the words around it give it a name. */
export const icon = (path: string) =>
  function Icon({ size = "1em", ...rest }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 256 256"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        {...rest}
      >
        <path d={path} />
      </svg>
    );
  };
