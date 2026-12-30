import { useInsertionEffect } from "react";

/**
 * Release work when the component is removed. Inactive tabs and collapsed panels keep their content in a hidden
 * Activity. React runs the cleanup of ordinary effects there although the state survives, so an effect would cancel
 * work that the reader expects to find again. Insertion effects stay until the component is really deleted.
 */
export function useDispose(dispose: () => void) {
  // Insertion effects cannot update state or notify a store, so leave the commit first.
  useInsertionEffect(() => () => queueMicrotask(dispose), [dispose]);
}
