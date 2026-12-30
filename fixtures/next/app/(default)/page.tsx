import { Figure } from "@aquarelle-ui/react/editorial";
import { initialQuery, queryRows } from "@aquarelle-ui/react/ssr";
import { Mark } from "@mantine/core";

import { Article } from "../../article";
import { Screen } from "../../screen";
import { Hydrated } from "../hydrated";
import { findRecords } from "../records";
import { RecordsTable } from "../records-table";
import { StationChoice } from "../station-choice";
import { findStations } from "../stations";

export default function Page() {
  return (
    <main>
      <Article />
      <Screen />
      <RecordsTable first={findRecords(initialQuery)} />
      <StationChoice first={findStations("")} />
      <Figure caption="Station index">
        <Mark>{queryRows(["Harbour"], [], initialQuery, 10).rows[0]}</Mark>
      </Figure>
      <Hydrated />
    </main>
  );
}
