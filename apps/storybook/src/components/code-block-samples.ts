const raw = String.raw;

/** One short file in every language that CodeBlock knows. */
export const samples: Readonly<Record<string, { filename: string; source: string }>> = {
  Bash: {
    filename: "import.sh",
    source: raw`#!/usr/bin/env bash
set -euo pipefail

# Import every survey of this week.
for file in "$HOME"/surveys/*.csv; do
  rows=$(wc -l < "$file")
  if [[ $rows -gt 1 ]]; then
    pnpm import "$file" --station 'North Jetty'
  fi
done`,
  },
  C: {
    filename: "depth.c",
    source: raw`#include <stdio.h>
#define MAX_DEPTH 25.0

/* One row of the survey. */
typedef struct { char station[40]; double depth; } reading_t;

static int deeper(const void *a, const void *b) {
  const reading_t *left = a, *right = b;
  if (left->depth > MAX_DEPTH) return -1;
  printf("%s: %.2f\n", left->station, left->depth);
  return left->depth < right->depth ? 1 : 0;
}`,
  },
  "C++": {
    filename: "survey.cpp",
    source: raw`#include <algorithm>
#include <vector>

namespace tide {
template <typename T>
class Survey final : public Base<T> {
 public:
  explicit Survey(std::vector<T> rows) : rows_{std::move(rows)} {}
  T deepest() const { return *std::max_element(rows_.begin(), rows_.end()); }

 private:
  std::vector<T> rows_;  // Metres
};
}`,
  },
  "C#": {
    filename: "Survey.cs",
    source: raw`using System.Linq;

namespace Tide;

/// <summary>One row of the survey.</summary>
public record Reading(string Station, double Depth);

public class Survey(List<Reading> rows)
{
    public async Task<string> LabelAsync(int limit = 25)
    {
        var row = rows.FirstOrDefault(r => r.Depth > limit);
        await Task.Delay(100);
        return row is null ? "No row" : $"{row.Station} is too deep";
    }
}`,
  },
  CSS: {
    filename: "station.css",
    source: raw`/* A card for each station. */
:root {
  --gap: 1.5rem;
}
.station > a:hover {
  color: #0a7f5b;
  padding: calc(var(--gap) * 2) 10px;
  font-family: "Geist", sans-serif;
}
@media (width < 40rem) {
  .station { display: none; }
}`,
  },
  Go: {
    filename: "reading.go",
    source: raw`package tide

import "fmt"

// Reading is one row of the survey.
type Reading struct {
	Station string
	Depth   float64
}

func (r *Reading) Label(unit string) (string, error) {
	if r == nil || r.Depth <= 0 {
		return "", fmt.Errorf("no depth at %s", r.Station)
	}
	return fmt.Sprintf("%s: %.2f %s", r.Station, r.Depth, unit), nil
}`,
  },
  HTML: {
    filename: "station.html",
    source: raw`<!doctype html>
<html lang="en">
  <head>
    <!-- Colors of the page -->
    <style>
      main { max-width: 40rem; color: #221f26; }
    </style>
    <script type="module">
      const main = document.querySelector("main");
      main.dataset.depth = String(16); // centimetres
    </script>
  </head>
  <body>
    <main><a href="/stations?sort=depth&amp;page=2">Tide &amp; depth</a></main>
  </body>
</html>`,
  },
  Java: {
    filename: "Reading.java",
    source: raw`package org.tide;

import java.util.List;

/** One row of the survey. */
public record Reading(String station, double depth) implements Comparable<Reading> {
  private static final int MAX_DEPTH = 25;

  @Override
  public int compareTo(Reading other) {
    return Double.compare(depth, other.depth); // Shallow first
  }

  static List<Reading> valid(List<Reading> rows) {
    return rows.stream().filter(row -> row.depth() < MAX_DEPTH).toList();
  }
}`,
  },
  JavaScript: {
    filename: "import.js",
    source: raw`import { readFile } from "node:fs/promises";

const columns = /^station,depth_cm$/;

/** Read a survey, or stop at an unknown header. */
export async function readSurvey(path, { limit = 200 } = {}) {
  const [header, ...rows] = (await readFile(path, "utf8")).split("\n");
  if (!columns.test(header)) throw new Error(${"`Unexpected columns: ${header}`"});
  return rows.slice(0, limit).map((row) => row.split(",")); // One list for each row
}`,
  },
  JSON: {
    filename: "station.json",
    source: raw`{
  "station": "North Jetty",
  "position": [51.372, 1.83],
  "depth": 16.5,
  "open": true,
  "note": null
}`,
  },
  JSX: {
    filename: "station.jsx",
    source: raw`export function Station({ name, depth, onSelect }) {
  const deep = depth > 12;
  return (
    <li className={deep ? "deep" : undefined}>
      {/* Selects the station on the map */}
      <button type="button" onClick={() => onSelect(name)}>
        Don't move {name}
      </button>
      <Depth value={depth} unit="m" />
    </li>
  );
}`,
  },
  Kotlin: {
    filename: "Reading.kt",
    source: raw`package org.tide

/** One row of the survey. */
data class Reading(val station: String, val depth: Double = 0.0) {
    fun label(unit: String? = null): String = when {
        depth > 25 -> "Too deep"
        else -> "$station: ${"$"}{depth.toInt()} ${"$"}{unit ?: "m"}" // Whole metres
    }
}

fun main() = listOf(Reading("North Jetty", 16.5)).map { it.label() }.forEach(::println)`,
  },
  Markdown: {
    filename: "README.md",
    source: raw`# Tide survey

Import **one file** for each station with ${"`pnpm import`"}.

- Read the [field guide](https://example.com/guide) first.
- Depths are in *metres*.

> The path floods within an hour of low water.`,
  },
  PHP: {
    filename: "Reading.php",
    source: raw`<?php
namespace Tide;

// One row of the survey.
final class Reading implements \JsonSerializable {
  public function __construct(private string $station, private ?float $depth = null) {}

  public function label(int $digits = 2): string {
    if ($this->depth === null) {
      throw new \RuntimeException("No depth at {$this->station}");
    }
    return sprintf('%s: %s m', $this->station, round($this->depth, $digits));
  }
}`,
  },
  Python: {
    filename: "survey.py",
    source: raw`from dataclasses import dataclass


@dataclass(frozen=True)
class Reading:
    """One row of the survey."""

    station: str
    depth: float = 0.0

    def label(self, *, unit: str = "m") -> str:
        return f"{self.station}: {self.depth:>8.2f} {unit}"


print(max(16, 9), None)  # The deepest station`,
  },
  Ruby: {
    filename: "survey.rb",
    source: raw`require "csv"

# A survey with its rows.
class Survey < Struct
  MAX_DEPTH = 25.0

  def self.read(path, limit: 200)
    rows = CSV.foreach(path, headers: true).first(limit)
    raise ArgumentError, "No rows in #{path}" if rows.empty?
    new(rows.map { |row| row["depth"].to_f / 100 })
  end
end`,
  },
  Rust: {
    filename: "parser.rs",
    source: raw`use std::fmt::Display;

/// Borrows the text of a survey.
#[derive(Debug)]
pub struct Parser<'a, T: Display> {
    input: &'a str,
    last: Option<T>,
}

impl<'a, T: Display> Parser<'a, T> {
    pub fn next(&mut self) -> Option<&'a str> {
        let (row, rest) = self.input.split_once('\n')?;
        self.input = rest;
        println!("{} of {}", row, 0x10); // Progress
        Some(row)
    }
}`,
  },
  SQL: {
    filename: "deepest.sql",
    source: raw`-- The deepest stations of this year
CREATE TABLE reading (id INTEGER PRIMARY KEY, station VARCHAR(40) NOT NULL);

SELECT station, COUNT(*) AS readings, MAX(depth) AS deepest
FROM reading
WHERE depth > 12 AND station LIKE 'North%'
GROUP BY station
ORDER BY deepest DESC
LIMIT 10;`,
  },
  Swift: {
    filename: "Reading.swift",
    source: raw`import Foundation

/// One row of the survey.
struct Reading: Codable {
  let station: String
  var depth: Double? = 16.5

  func label(unit: String = "m") throws -> String {
    guard let depth else { throw SurveyError.missing(station) }
    return "\(station): \(depth) \(unit)" // Metres
  }
}`,
  },
  TSX: {
    filename: "station-list.tsx",
    source: raw`import { useMemo, type ReactNode } from "react";

interface ListProps<T extends { id: string }> {
  items: readonly T[];
  render: (item: T) => ReactNode;
}

/** Keeps the order of its items. */
export function List<T extends { id: string }>({ items, render }: ListProps<T>) {
  const [open, setOpen] = useState<string | null>(null);
  if (items.length === 0) return <p>No stations</p>;
  return (
    <ul className="stations" onClick={() => setOpen(null)}>
      {items.map((item) => (
        <li key={item.id} hidden={open !== item.id}>
          {render(item)} <Badge tone="info" />
        </li>
      ))}
    </ul>
  );
}`,
  },
  TypeScript: {
    filename: "reading.ts",
    source: raw`type Draft<T> = { [Key in keyof T]?: T[Key] };

export class Store<Row extends object> {
  static #count = 0;
  constructor(private readonly rows: Map<string, Row>) {}

  /** Load one row, or undefined when it is missing. */
  async load(id: string, signal?: AbortSignal): Promise<Draft<Row> | undefined> {
    const response = await fetch(${"`/stations/${id}`"}, { signal });
    if (!response.ok) throw new Error("Failed with " + response.status);
    return (await response.json()) as Draft<Row>; // Not checked
  }
}`,
  },
  XML: {
    filename: "station.svg",
    source: raw`<?xml version="1.0" encoding="UTF-8"?>
<!-- The mark of a station -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <title>Tide &amp; depth</title>
  <path d="M4 12l5 5 11-11" fill="none" stroke="currentColor" />
</svg>`,
  },
  YAML: {
    filename: "stations.yml",
    source: raw`# Stations of the northern coast
stations:
  - name: North Jetty
    depth: 16.5
    open: true
  - name: "East Pier"
    depth: 9
    note: null
defaults: &defaults
  unit: m`,
  },
};
