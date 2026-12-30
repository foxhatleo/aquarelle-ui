import { Badge, Card, Group, Text, Title } from "@aquarelle-ui/react";
import { CodeBlock, CodeTabs } from "@aquarelle-ui/react/code";
import { Callout, Figure } from "@aquarelle-ui/react/editorial";

import "@aquarelle-ui/prose/styles.css";

/** Native elements take the styles of the article. Components keep their own and take only the space around them. */
export function ArticleElements() {
  return (
    <article className="aq-prose">
      <h2>Reading the gauge</h2>
      <p>
        Follow the <a href="#checklist">checklist</a> at each station and compare the level with the last visit.
      </p>
      <Callout title="Before you start">
        Check the <a href="#checklist">tide table</a>. The path floods within an hour of low water.
      </Callout>
      <Callout title="Slippery steps" tone="warning">
        Hold the rail on the last six steps.
      </Callout>
      <CodeBlock
        defaultWrap
        filename="station.csv"
        source={"station,time,temperature_c,depth_cm,visibility,observer_group\nNW-02,11:25,13.7,66,clear,north_coast"}
      />
      <CodeTabs
        label="Import scripts"
        files={[
          { filename: "import.ts", language: "TypeScript", source: 'await importRecords("station.csv");' },
          { filename: "check.ts", language: "TypeScript", source: 'await checkRecords("station.csv");' },
        ]}
      />
      <Figure caption="The gauge at West Pier">
        <svg viewBox="0 0 60 12" fill="none" stroke="var(--aq-accent)" aria-hidden="true">
          <path d="M0 9q5-3 10 0t10 0 10 0 10 0 10 0 10 0M30 1v10M27 3h6M27 5h6M27 7h6" strokeWidth="0.4" />
        </svg>
      </Figure>
      <Card withBorder>
        <Group justify="space-between">
          <Title order={3} size="h4">
            North Jetty
          </Title>
          <Badge component="a" href="#checklist" variant="filled">
            Reviewed
          </Badge>
        </Group>
        <Text>12 observations</Text>
      </Card>
      <h2>
        Readings from the northern stations, as imported from <code>station.csv</code>
      </h2>
      <p>
        The gauge at North Jetty reads two centimetres low<sup>1</sup> since the storm in March. The crew corrects each
        reading in <code>station.csv</code> until the new staff arrives.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Station</th>
            <th scope="col" align="right">
              Level (cm)
            </th>
            <th scope="col" align="center">
              Checked
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>North Jetty</td>
            <td align="right">16</td>
            <td align="center">Yes</td>
          </tr>
          <tr>
            <td>East Pier</td>
            <td align="right">9</td>
            <td align="center">No</td>
          </tr>
        </tbody>
      </table>
      <h2 id="checklist">Checklist</h2>
      <h3>At the gauge</h3>
      <ol>
        <li>Wipe the scale and wait for the water to settle.</li>
        <li>Read the level twice.</li>
      </ol>
      <h4>When the readings differ</h4>
      <p>Wait for five minutes and read it again. Write down all three values.</p>
      <h5>Observer</h5>
      <p>Sign with your initials.</p>
      <h3>In the bag</h3>
      <ul>
        <li>
          <input type="checkbox" id="tide-table" disabled defaultChecked />{" "}
          <label htmlFor="tide-table">Tide table</label>
        </li>
        <li>
          <input type="checkbox" id="staff-gauge" disabled /> <label htmlFor="staff-gauge">Staff gauge</label>
        </li>
      </ul>
      <h2>Terms</h2>
      <dl>
        <dt>Datum</dt>
        <dd>The height that reads zero on the gauge.</dd>
        <dt>Range</dt>
        <dd>High water minus low water on the same day.</dd>
      </dl>
      <h2>Questions</h2>
      <details open>
        <summary>When is the path open?</summary>
        <p>For two hours around low water.</p>
      </details>
      <details>
        <summary>Who checks the readings?</summary>
        <p>The next crew repeats one reading at each station.</p>
      </details>
      <details>
        <summary>Where do the records go?</summary>
        <p>Import them at the end of the day.</p>
      </details>
    </article>
  );
}
