import { Anchor, Button, Card, Group, SimpleGrid, Text, Title } from "@aquarelle-ui/react";
import { accents } from "@aquarelle-ui/tokens";
import { use } from "react";

import inventory from "./catalog/inventory.json";
import { withGlobals } from "./catalog/links";
import { Settings } from "./catalog/settings";

function Estuary() {
  return (
    <svg viewBox="0 0 410 308" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0.4" y2="1">
          <stop stopColor="var(--aq-accent-fill)" stopOpacity=".4" />
          <stop offset="1" stopColor="#e9b075" stopOpacity=".08" />
        </linearGradient>
        <filter id="paper" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="8" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="11" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      {/* Displace each shape alone. Safari mixes translucent shapes differently inside one filter. */}
      <path
        filter="url(#paper)"
        fill="url(#sky)"
        d="M35 201Q26 86 103 40T267 29Q372 65 372 186Q322 265 238 276T35 201"
      />
      <circle filter="url(#paper)" cx="263" cy="126" r="39" fill="#f3ab67" opacity=".82" />
      <path
        filter="url(#paper)"
        fill="var(--aq-accent)"
        opacity=".29"
        d="M21 205L85 151 114 162 137 143 201 188 303 166 383 194 342 229 97 243Z"
      />
      <path
        filter="url(#paper)"
        fill="var(--aq-accent)"
        opacity=".54"
        d="M24 218L130 188 197 202 325 168 389 178 377 213 308 232 144 225 102 244Z"
      />
      <path
        filter="url(#paper)"
        fill="var(--aq-accent-fill)"
        opacity=".5"
        d="M61 214L217 206 368 211 305 241 194 268 116 251Z"
      />
      <path
        filter="url(#paper)"
        fill="var(--aq-bg)"
        opacity=".72"
        d="M123 215L275 216 194 234 258 240 188 266 218 245 147 237 241 219Z"
      />
      <g stroke="var(--aq-text)" strokeLinecap="round" fill="none" strokeWidth="1.3">
        <path d="M19 219Q75 196 108 198T189 202M237 206Q339 199 391 215M317 214l41 2M95 227l27-1M233 254l21 1" />
        <path d="M104 195l10-29 9 30M114 166v-7M108 185h12M110 178h8M72 192q7-20 13 0M126 102q7-4 13 4 6-11 16-9M156 89q5-1 8 3 5-7 11-6" />
      </g>
    </svg>
  );
}
const count = Object.values(inventory.groups).flat().length;
const sections = [
  {
    title: "Components",
    text: "A live example, the code and every prop of each component. Search by the name you know.",
    story: "start-here--component-index",
  },
  {
    title: "Foundations",
    text: "Color, type, spacing and motion. See what each token is for and copy its name.",
    story: "foundations--color",
  },
  {
    title: "Patterns",
    text: "Choose the right action, input or overlay, and build a form that explains its errors.",
    story: "patterns--actions",
  },
  {
    title: "Workflows",
    text: "Complete screens to try and copy, such as a record table, a review and an AI conversation.",
    story: "workflows-station-records--overview",
  },
];

export function Welcome() {
  const globals = use(Settings);
  const story = (id: string) => withGlobals("./?path=/story/" + id, globals);
  return (
    <div className="welcome">
      <div className="hero">
        <div>
          <h1>Aquarelle</h1>
          <p className="aq-prose">
            An accessible React design system built on Mantine, with {count} documented components, {accents.length}{" "}
            accents and a light and a dark scheme.
          </p>
          <Group>
            <Button component="a" target="_top" href={story("start-here--getting-started")}>
              Get started
            </Button>
            <Anchor target="_top" href={story("start-here--component-index")}>
              Browse components
            </Anchor>
          </Group>
        </div>
        <Estuary />
      </div>
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        {sections.map(({ title, text, story: id }) => (
          <Card key={title} withBorder>
            <Title order={2} size="h4" mb="2xs">
              <Anchor inherit target="_top" href={story(id)}>
                {title}
              </Anchor>
            </Title>
            <Text>{text}</Text>
          </Card>
        ))}
      </SimpleGrid>
    </div>
  );
}
