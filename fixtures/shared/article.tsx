import { ScrollRegion, StatusIndicator, SkipLink, EmptyState } from "@aquarelle-ui/react";
import { Figure } from "@aquarelle-ui/react/editorial";
export function Article() {
  return (
    <>
      <SkipLink href="#observations">Skip to observations</SkipLink>
      <article className="aq-prose">
        <h1>The tide notebook</h1>
        <p>At low tide, a narrow band of slate connects the island to the shore.</p>
        <p lang="ja">
          海峡で観察した植物と波の記録。<span lang="en">Laminaria</span>
        </p>
        <p lang="ar" dir="rtl">
          سجل المد والجزر <bdi>2026</bdi>
        </p>
        <p>
          Specimen <code>LM-04</code>
        </p>
        <h2 id="observations" tabIndex={-1}>
          Observations
        </h2>
        <StatusIndicator tone="success">Verified</StatusIndicator>
        <ScrollRegion label="Sampling data">
          <table style={{ minWidth: "30rem" }}>
            <caption>Shore samples</caption>
            <thead>
              <tr>
                <th scope="col">Station</th>
                <th scope="col">Depth</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Eastern reef</td>
                <td>35 cm</td>
              </tr>
            </tbody>
          </table>
        </ScrollRegion>
        <Figure caption="West approach at low water">
          <svg viewBox="0 0 4 1" role="img" aria-label="A sandbar">
            <path d="M0 1L4 0V1Z" />
          </svg>
        </Figure>
        <EmptyState title="No specimens to review" order={3}>
          Every sample has been checked.
        </EmptyState>
      </article>
    </>
  );
}
