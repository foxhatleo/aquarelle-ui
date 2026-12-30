import { ScrollRegion, Table } from "@aquarelle-ui/react";

export const defaults = { withTableBorder: true } as const;
export function Example(props: Partial<Parameters<typeof Table>[0]> = {}) {
  return (
    <ScrollRegion label="Depth records">
      <Table {...defaults} {...props}>
        <Table.Caption>Station depths</Table.Caption>
        <Table.Thead>
          <Table.Tr>
            <Table.Th scope="col">Site</Table.Th>
            <Table.Th scope="col" ta="end">
              Depth
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>Jetty</Table.Td>
            <Table.Td ta="end">
              <bdi dir="ltr">16 cm</bdi>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>Pier</Table.Td>
            <Table.Td ta="end">
              <bdi dir="ltr">9 cm</bdi>
            </Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
    </ScrollRegion>
  );
}
