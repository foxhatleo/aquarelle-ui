"use client";
import { useEffect } from "react";

/** Mark when React has taken over the page. Until then a click on the server's markup is lost. */
export function Hydrated() {
  useEffect(() => {
    performance.mark("hydrated");
  }, []);
  return null;
}
