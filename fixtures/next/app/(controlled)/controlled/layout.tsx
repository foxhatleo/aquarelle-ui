import type { ReactNode } from "react";

import { Document } from "../../document";

export const metadata = { title: "Coastal field notes in light" };

export default function Layout({ children }: { children: ReactNode }) {
  return <Document appearance="light">{children}</Document>;
}
