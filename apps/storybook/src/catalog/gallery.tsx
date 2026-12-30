import { Fragment, type ReactNode } from "react";

/** The variants that Aquarelle recommends, from the strongest to the weakest. */
export const recommended = ["filled", "default", "light", "outline", "subtle"] as const;
export const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

/** Show a component once for each variant and size, with the value to pass below it. */
export function gallery<Variant extends string = never, Size extends string = never>(
  show: (look: { variant?: Variant; size?: Size }, value: string) => ReactNode,
  looks: { variant?: readonly Variant[]; size?: readonly Size[] },
) {
  return function Gallery() {
    return Object.entries(looks).map(([prop, values]) => (
      <Fragment key={prop}>
        <h3>{prop === "variant" ? "Variants" : "Sizes"}</h3>
        <div className="guide-strip">
          {values.map((value) => (
            <figure key={value}>
              {show({ [prop]: value }, value)}
              <figcaption>
                <code>{value}</code>
              </figcaption>
            </figure>
          ))}
        </div>
      </Fragment>
    ));
  };
}
