import {
  useElementSize,
  useMediaQuery,
  useResizeObserver,
  AspectRatio,
  BackgroundImage,
  Box,
  Center,
  Container,
  Divider,
  Flex,
  Grid,
  Paper,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
} from "@aquarelle-ui/react";
export function Layout() {
  const { ref, width } = useElementSize();
  const [list, bounds] = useResizeObserver();
  const compact = useMediaQuery("(max-width: 40em)");
  return (
    <Container size="md" px={0}>
      <Stack ref={ref}>
        <Grid>
          <Grid.Col span={{ base: 12, sm: 8 }}>
            <Paper withBorder>Survey notebook</Paper>
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Paper withBorder>Index</Paper>
          </Grid.Col>
        </Grid>
        <Divider label="Stations" labelPosition="left" />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <AspectRatio ratio={2}>
            <BackgroundImage src="./photos/low-tide.webp" aria-hidden="true" />
          </AspectRatio>
          <Center>
            <Flex direction="column">
              <Text fw={600}>East Pier</Text>
              <Box>56 observations</Box>
            </Flex>
          </Center>
        </SimpleGrid>
        <ScrollArea ref={list} h={100} viewportProps={{ tabIndex: 0, role: "region", "aria-label": "Station list" }}>
          {Array.from({ length: 9 }, (_, i) => (
            <Text key={i} py="xs">
              Station {i + 1}
            </Text>
          ))}
        </ScrollArea>
        <Text>
          {compact ? "Narrow" : "Wide"} viewport ({Math.round(width)} px). The list is {Math.round(bounds.height)} px
          tall.
        </Text>
      </Stack>
    </Container>
  );
}
