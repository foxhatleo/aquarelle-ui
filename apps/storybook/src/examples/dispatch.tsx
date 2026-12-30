import { ScrollRegion, SkipLink, Text } from "@aquarelle-ui/react";
import { CodeBlock } from "@aquarelle-ui/react/code";
import { useId } from "react";

import "@aquarelle-ui/prose/styles.css";

export function Dispatch() {
  return (
    <>
      <SkipLink href="#report">Skip to report</SkipLink>
      <article id="report" className="aq-prose" tabIndex={-1} style={{ marginInline: "auto" }}>
        <header>
          <p className="aq-eyebrow">Field notes / 07</p>
          <h1>The island at low water</h1>
          <p>
            At six in the morning, the ferry crosses the narrowest part of the channel. By noon, it is possible to walk.
          </p>
          <Text c="text-muted">
            North coast survey, <time dateTime="2026-06-12">12 June 2026</time>
          </Text>
        </header>
        <figure>
          <Sandbar />
          <figcaption>West approach. The sandbar is visible for about two hours.</figcaption>
        </figure>
        <h2>What the water leaves behind</h2>
        <p>
          The first pools appear beneath the old pier. Below them lies a strip of <em>Ulva</em>, bright as grass. We
          count the fronds in a half-metre square, then move the frame a metre towards the sea.
        </p>
        <blockquote>
          Where the posts used to stand, six small gardens have taken root.
          <br />
          <cite>June survey log</cite>
        </blockquote>
        <p>
          At the <a href="#samples">second station</a> the sand gives way to slate.{" "}
          <mark>Measure the water before moving the frame.</mark>
        </p>
        <h2 id="samples">Station records</h2>
        <ScrollRegion label="Station measurements">
          <table>
            <caption>Measurements before midday</caption>
            <thead>
              <tr>
                <th scope="col">Location</th>
                <th scope="col">Temperature</th>
                <th scope="col">Depth</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Pier</th>
                <td>
                  <bdi>14.2 °C</bdi>
                </td>
                <td>
                  <bdi>42 cm</bdi>
                </td>
              </tr>
              <tr>
                <th scope="row">Channel</th>
                <td>
                  <bdi>13.7 °C</bdi>
                </td>
                <td>
                  <bdi>66 cm</bdi>
                </td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
        <details>
          <summary>How we record a sample</summary>
          <ol>
            <li>Scan the station marker.</li>
            <li>Enter the time and two readings.</li>
            <li>
              Press <kbd>Enter</kbd> to save.
            </li>
          </ol>
          <CodeBlock
            filename="station.csv"
            labels={{ region: "Sample in CSV format" }}
            source={
              "station,time,temperature_c,depth_cm,visibility,observer_group\nNW-02,11:25,13.7,66,clear,north_coast"
            }
          />
        </details>
        <h2>Summary in Chinese</h2>
        <p lang="zh-Hans">退潮以后，一条小路连接了岛屿和海岸。</p>
      </article>
    </>
  );
}

// A broken wash and fine ink lines keep the strip of sand distinct in both schemes.
function Sandbar() {
  const paper = useId();
  const sky = useId();
  // Displace each shape alone. Safari mixes translucent shapes differently inside one filter, which turns the hills violet.
  const wash = `url(#${paper})`;
  return (
    <svg
      viewBox="0 0 620 235"
      role="img"
      aria-label="An exposed sandbar curves west from a low island past the old pier."
    >
      <defs>
        <filter id={paper} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="24" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="10" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={sky} x1="0" x2=".15" y1="0" y2="1">
          <stop stopColor="var(--aq-accent)" stopOpacity=".35" />
          <stop offset="1" stopColor="var(--aq-surface)" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <path filter={wash} fill={`url(#${sky})`} d="M14 149L7 64 Q24 18 190 14T417 11Q519 15 599 43L608 158Z" />
      <circle filter={wash} fill="#f3ab67" cx="176" cy="75" r="31" opacity=".82" />
      <path
        filter={wash}
        fill="var(--aq-accent)"
        opacity=".24"
        d="M4 125 Q74 67 118 104T217 106Q252 93 300 118L407 99 573 125 605 143 11 148Z"
      />
      <path
        filter={wash}
        fill="var(--aq-accent-fill)"
        opacity=".52"
        d="M9 127L609 120 593 197Q422 222 301 211T38 229L16 197Z"
      />
      <path
        filter={wash}
        fill="var(--aq-accent)"
        opacity=".6"
        d="M251 130Q313 112 362 86T468 95Q477 106 518 109L586 123 521 136 319 142Z"
      />
      <path
        filter={wash}
        fill="var(--aq-accent)"
        opacity=".72"
        d="M286 135Q358 124 402 101L499 108 569 132 482 147 379 145Z"
      />
      <path
        filter={wash}
        fill="var(--aq-bg)"
        opacity=".95"
        d="M22 194Q89 152 193 169T347 166Q373 151 296 137L436 143Q367 145 400 165Q423 193 224 183T71 215Z"
      />
      <path
        filter={wash}
        fill="#e9b075"
        opacity=".69"
        d="M8 204Q66 153 196 174T375 161L333 142 391 145Q365 150 397 166Q420 187 220 182T65 223Z"
      />
      <path
        filter={wash}
        fill="var(--aq-accent)"
        opacity=".55"
        d="M599 158Q513 161 469 185L569 179 379 210 551 215 600 191Z"
      />
      <path
        filter={wash}
        fill="var(--aq-bg)"
        opacity=".6"
        d="M35 145L215 142 86 148ZM421 150L589 139 501 148ZM157 196L318 190 243 198Z"
      />
      <g fill="none" stroke="var(--aq-text)" strokeWidth="1.4" strokeLinecap="round">
        <path d="M20 139l94-5 32 1m50 2 54-3M34 182Q85 157 173 168M335 144Q396 161 345 170M294 130q41-12 79-13M406 113l5-23h8l4 23m-13-25h10l-5-6zM412 94h6M437 109v-7l6-4 9 5v6M462 113v-7l5-2 7 4v6M522 131l51 2M492 194l29-3M555 169l22-2M242 67q8-4 14 4 4-9 15-7M273 57q4-3 9 2 3-6 10-5" />
        <path strokeWidth="2" d="M37 146l73-3m-65-6 2 23m17-24v20m21-22-1 21m20-20v18M50 161l18-1m32-4h10" />
      </g>
    </svg>
  );
}
