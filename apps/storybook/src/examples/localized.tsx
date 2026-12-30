import {
  AquarelleProvider,
  NavLink,
  Stack,
  Text,
  TextInput,
  Title,
  type AquarelleProviderProps,
} from "@aquarelle-ui/react";
import { ChatMessage, type Message } from "@aquarelle-ui/react/chat";
import { DataTable, type Column } from "@aquarelle-ui/react/data";
import {
  DateRange,
  FormSection,
  SaveBar,
  UploadQueue,
  useUploads,
  type Dates,
  type Upload,
  type UploadItem,
} from "@aquarelle-ui/react/forms";
import { AppShell, PageHeader } from "@aquarelle-ui/react/workspace";
import { useMemo, useState } from "react";

import { copy, type Copy, type Language } from "./localized-copy";

/** Set the same `lang` and `dir` on the html element. */
export function LocalizedProvider({ language, ...rest }: AquarelleProviderProps & { language: Language }) {
  const { locale, direction, labels } = copy[language];
  return <AquarelleProvider {...rest} locale={locale} direction={direction} labels={labels} />;
}

const readings = [
  { id: "NW-021", temperature: 1.4, date: "2027-01-08" },
  { id: "NW-027", temperature: -4.6, date: "2027-01-11" },
  { id: "NW-034", temperature: -12.5, date: "2027-01-14" },
  { id: "NW-040", temperature: 0.2, date: "2027-01-19" },
];
type Reading = (typeof readings)[number] & { name: string };

function columnsFor({ locale, table }: Copy): Column<Reading>[] {
  const degrees = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  return [
    {
      id: "station",
      label: table.station,
      value: ({ name }) => name,
      searchValue: ({ name, id }) => `${name} ${id}`,
      render: ({ name, id }) => (
        <>
          <bdi>{name}</bdi>{" "}
          <Text span c="text-muted" style={{ whiteSpace: "nowrap" }}>
            <bdi className="aq-identifier">{id}</bdi>
          </Text>
        </>
      ),
      sortable: true,
    },
    {
      id: "temperature",
      label: table.temperature,
      value: ({ temperature }) => temperature,
      // A sign or a unit beside a number needs its own direction in right-to-left text.
      render: ({ temperature }) => <bdi>{degrees.format(temperature)}</bdi>,
      align: "end",
      sortable: true,
    },
    {
      id: "date",
      label: table.date,
      value: ({ date }) => date,
      render: ({ date }) => <bdi>{day.format(new Date(date))}</bdi>,
      nowrap: true,
    },
  ];
}

const transfer: Upload = async (_, { report }) => report(100);

const january: Dates = { start: "2027-01-14", end: "2027-01-19" };

function AddReading({ form }: { form: Copy["form"] }) {
  const [name, setName] = useState("");
  const [dates, setDates] = useState(january);
  const [saved, setSaved] = useState(false);
  // A file that came with the record. Its name mixes scripts, digits and punctuation.
  const [record] = useState<UploadItem[]>(() => [
    { id: "stored", file: new File(["station,level"], form.file), status: "complete", progress: 100 },
  ]);
  const [stored, setStored] = useState(record);
  const uploads = useUploads(transfer);
  return (
    <form
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
      onReset={(event) => {
        // The state owns every field. A native reset would also empty the file list.
        event.preventDefault();
        setName("");
        setDates(january);
        setStored(record);
        uploads.onReset();
        setSaved(false);
      }}
    >
      <FormSection title={form.title} order={2} description={form.required}>
        <TextInput
          name="name"
          label={form.name}
          description={form.hint}
          required
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <DateRange id="period" label={form.period} value={dates} onChange={setDates} />
        <UploadQueue
          label={form.files}
          {...uploads}
          items={[...stored, ...uploads.items]}
          onRemove={(id: string) => {
            if (id === "stored") setStored([]);
            else uploads.onRemove(id);
          }}
          onReset={() => {
            setStored([]);
            uploads.onReset();
          }}
        />
        <SaveBar status={saved && form.saved} statusTone={saved ? "success" : undefined} />
      </FormSection>
    </form>
  );
}

function Sections({ navigation }: { navigation: Copy["navigation"] }) {
  return (
    <>
      <NavLink href="#records" label={navigation.records} active aria-current="page" />
      <NavLink label={navigation.stations} defaultOpened component="button" type="button">
        <NavLink href="#calibration" label={navigation.calibration} />
      </NavLink>
      <NavLink href="#archive" label={navigation.archive} />
    </>
  );
}

export function Records({ language }: { language: Language }) {
  const text = copy[language];
  const columns = useMemo(() => columnsFor(text), [text]);
  const rows = readings.map((reading, index) => ({ ...reading, name: text.stations[index]! }));
  const reply: Message = { id: "reply", author: "assistant", parts: [{ type: "text", text: text.assistant.reply }] };
  return (
    <AppShell fullPage sidebar={<Sections navigation={text.navigation} />}>
      <Stack gap="xl">
        <PageHeader title={text.title} description={text.summary} />
        <DataTable
          caption={text.table.caption}
          columns={columns}
          rows={rows}
          pageSize={3}
          getId={({ id }) => id}
          rowLabel={({ name }) => text.table.select(name)}
        />
        <section aria-labelledby="analysis">
          <Title order={2} size="h3" id="analysis" mb="sm">
            {text.assistant.title}
          </Title>
          <ChatMessage message={reply} showAuthor />
        </section>
        <AddReading form={text.form} />
      </Stack>
    </AppShell>
  );
}
