"use client";
import { AsyncChoice, type Choice } from "@aquarelle-ui/react/forms";

import { findStations } from "./stations";

export function StationChoice({ first }: { first: readonly Choice[] }) {
  return (
    <AsyncChoice
      label="Station"
      labels={{ search: "Find a station" }}
      defaultChoices={first}
      load={async (term) => {
        performance.mark("stations-request");
        return findStations(term);
      }}
    />
  );
}
