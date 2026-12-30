import { Anchor, Group, ScrollRegion, SkipLink, Stack, Table, Text, Title } from "@aquarelle-ui/react";

const columns = ["Station", "Time", "Sea", "Air", "Wind", "Light", "Notes", "Recorded by"];
const readings = [
  [
    "north-jetty",
    "North Jetty",
    "06:10",
    "14.2 °C",
    "11.8 °C",
    "18 km/h, west",
    "Overcast",
    "Fresh kelp on the lower steps after the storm",
    "Mara Lindqvist",
  ],
  [
    "east-pier",
    "East Pier",
    "06:35",
    "13.9 °C",
    "12.1 °C",
    "15 km/h, west",
    "Low sun",
    "Gauge moved to the sheltered post",
    "Tomás Rey",
  ],
  [
    "south-bank",
    "South Bank",
    "07:05",
    "14.6 °C",
    "12.9 °C",
    "9 km/h, south-west",
    "Clear",
    "Two lapwing nests beside the path",
    "Mara Lindqvist",
  ],
] as const;

export function ReadingAids() {
  return (
    <Stack>
      <SkipLink href="#readings">Skip to readings</SkipLink>
      <nav aria-label="Stations">
        <Group gap="md">
          {readings.map(([id, station]) => (
            <Anchor key={id} href={"#" + id}>
              {station}
            </Anchor>
          ))}
        </Group>
      </nav>
      <Title order={2} id="readings" tabIndex={-1}>
        Morning readings
      </Title>
      <Text>When the table is too wide, Tab into it and scroll with the arrow keys.</Text>
      <ScrollRegion label="Morning readings">
        <Table style={{ whiteSpace: "nowrap" }}>
          <Table.Thead>
            <Table.Tr>
              {columns.map((column) => (
                <Table.Th key={column} scope="col">
                  {column}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {readings.map(([id, station, ...values]) => (
              <Table.Tr key={id} id={id}>
                <Table.Th scope="row">{station}</Table.Th>
                {values.map((value) => (
                  <Table.Td key={value}>
                    <bdi>{value}</bdi>
                  </Table.Td>
                ))}
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollRegion>
    </Stack>
  );
}
