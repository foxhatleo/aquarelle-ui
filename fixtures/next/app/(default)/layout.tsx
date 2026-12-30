import type { ReactNode } from "react";

import { Document } from "../document";

export const metadata = { title: "Coastal field notes" };

export default function Layout({ children }: { children: ReactNode }) {
  return <Document>{children}</Document>;
}
