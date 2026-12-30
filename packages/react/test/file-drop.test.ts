import { expect, test } from "vitest";

import { isAccepted } from "../src/state/file-drop.js";

const csv = { name: "Tide.CSV", type: "text/csv" };
const photo = { name: "pier.png", type: "image/png" };
/** The system knows no type for this one. */
const log = { name: "gauge.log", type: "" };

test.each([
  [undefined, [csv, photo, log]],
  ["", [csv, photo, log]],
  [" , ", [csv, photo, log]],
  ["*/*", [csv, photo, log]],
  [".csv", [csv]],
  [".txt, .CSV", [csv]],
  ["text/csv", [csv]],
  ["IMAGE/*", [photo]],
  ["image/jpeg,.log", [log]],
  // Part of a type or of a name is no match.
  ["image", []],
  ["text/*", [csv]],
  ["csv", []],
])("accept=%j takes what the picker would offer", (accept, expected) => {
  expect([csv, photo, log].filter((file) => isAccepted(file, accept))).toEqual(expected);
});
