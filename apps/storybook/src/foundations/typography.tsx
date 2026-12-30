import { Stack, Text, Title } from "@aquarelle-ui/react";
import { fontSizes, headingSizes, leading, reading } from "@aquarelle-ui/tokens";

import { scales } from "../catalog/token-roles";
import { Chapter } from "../reference";
import { TokenName } from "./token-name";

export function Typography() {
  return (
    <Chapter
      section="Foundations"
      title="Typography"
      description="Newsreader for a title, Geist for a sentence and Geist Mono for the specimen number."
    >
      <div className="plate">
        <div className="aq-eyebrow">Newsreader for headings, Geist for the last two</div>
        {([1, 2, 3, 4, 5, 6] as const).map((order) => {
          const { fontSize, lineHeight, letterSpacing } = headingSizes[`h${order}`];
          return (
            <div key={order} style={{ paddingBlock: "var(--aq-space-sm)" }}>
              {/* Samples of a style, not headings of this page. */}
              <Title order={order} renderRoot={(props) => <div {...props} />}>
                Notes from the estuary
              </Title>
              <TokenName name={`--aq-h${order}-size`} value={`${fontSize} / ${lineHeight} / ${letterSpacing}`} />
            </div>
          );
        })}
      </div>
      <div className="plate">
        <div className="aq-eyebrow">Geist for body text</div>
        {Object.entries(fontSizes).map(([size, value]) => (
          <div key={size} style={{ marginBlock: "var(--aq-space-sm)" }}>
            <TokenName name={"--aq-type-" + size} value={value} />
            <Text size={size} maw="52ch" mt="xs">
              Heavy rain gave way to a clear sky. We followed the line of wet sand until the pier came into view.
            </Text>
          </div>
        ))}
      </div>
      <div className="plate">
        <div className="aq-eyebrow">Geist Mono for identifiers</div>
        <p>
          <bdi className="aq-identifier">NW-034</bdi> recorded 16 cm at 06:00 UTC.
        </p>
        <p className="aq-prose hint">
          Use monospace for strings people check character by character, such as station IDs, filenames and hex codes.
          Keep dates, times and measurements in Geist. Use tabular numerals for values that line up or change in place.
        </p>
      </div>
      <div className="plate">
        <Title order={2}>Line height</Title>
        <Stack>
          {[
            ...Object.entries(leading).map(([key, ratio]) => ["--aq-leading-" + key, ratio, scales.leading?.uses[key]]),
            ["--aq-reading-leading", reading.leading, "Long passages"],
          ].map(([name = "", ratio = "", purpose]) => (
            <div key={name}>
              <TokenName name={name} value={ratio} />
              <Text fw={550} mt="xs">
                {purpose}
              </Text>
              <Text maw="42ch" style={{ lineHeight: ratio }}>
                At the edge of the estuary, a row of white posts marks the path across the sand. The nearest post casts
                a long shadow. Beyond it, the incoming tide has already covered the footprints we left on the way out.
              </Text>
            </div>
          ))}
        </Stack>
      </div>
      <div className="plate">
        <div className="aq-eyebrow">Scripts and reading direction</div>
        <div className="aq-prose" style={{ marginBlockStart: "var(--aq-space-xs)" }}>
          <p>Compare punctuation, emphasis and the direction of the station ID in the Arabic sentence.</p>
          <h2 lang="zh-Hans">海岸观察手记</h2>
          <p lang="zh-Hans">清晨，潮水渐退。礁石上留下了一层薄薄的盐。</p>
          <p lang="ja">
            夕暮れの海岸に<em>小さな足跡</em>が残っていた。
          </p>
          <p lang="ko">아침 바다에서 발견한 조개껍데기와 해초.</p>
          <p dir="rtl" lang="ar">
            سجل قياسات الساحل <bdi className="aq-identifier">NW-034</bdi> عند الغروب.
          </p>
        </div>
      </div>
    </Chapter>
  );
}
