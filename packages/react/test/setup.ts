// The first stylesheet decides the order of the cascade layers, whatever a test file imports first.
import "../src/styles/styles.css";
import { beforeEach } from "vitest";
import { commands } from "vitest/browser";

// The pointer stays where the last test left it, even one in another file, and would hover what appears there.
beforeEach(() => commands.parkPointer());
