import { Pagination } from "@aquarelle-ui/react";

export const defaults = { total: 5, size: "sm", defaultValue: 2 };
export function Example(props: Partial<Parameters<typeof Pagination>[0]> = {}) {
  return (
    <nav aria-label="Result pages">
      <Pagination {...defaults} {...props} />
    </nav>
  );
}
