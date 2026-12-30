import { AquarelleProvider, Button, Modal, Tabs, useAquarelle, useDisclosure } from "@aquarelle-ui/react";
import { Composer } from "@aquarelle-ui/react/chat";
import { CollectionToolbar } from "@aquarelle-ui/react/data";
import { AsyncChoice, DateRange, UploadQueue } from "@aquarelle-ui/react/forms";
import { StrictMode, useState } from "react";

function Screen() {
  const [opened, { open, close }] = useDisclosure();
  const { setAppearance, resetAppearance } = useAquarelle();
  return (
    <>
      <Button onClick={open}>فتح</Button>
      <Button onClick={() => setAppearance("dark")}>داكن</Button>
      <Button onClick={resetAppearance}>إعادة ضبط</Button>
      <Modal title="مراجعة" opened={opened} onClose={close}>
        ملاحظات
      </Modal>
    </>
  );
}
// React 19.2 is the earliest supported version. Check that a hidden panel keeps its transfers and answers a form reset
// there too.
let finish = () => {};
function Transfers() {
  const [locked, setLocked] = useState(true);
  return (
    <form
      onReset={(event) => {
        if (locked) event.preventDefault();
      }}
    >
      <Tabs defaultValue="files" onChange={() => finish()}>
        <Tabs.List>
          <Tabs.Tab value="files">الملفات</Tabs.Tab>
          <Tabs.Tab value="notes">الملاحظات</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="files">
          <UploadQueue
            label="الصور"
            labels={{ add: "إضافة", complete: "اكتمل", cancelled: "أُلغي" }}
            upload={(_, { signal }) =>
              new Promise((resolve, reject) => {
                finish = resolve;
                signal.addEventListener("abort", reject);
              })
            }
          />
        </Tabs.Panel>
        <Tabs.Panel value="notes">لا توجد ملاحظات</Tabs.Panel>
      </Tabs>
      <Button onClick={() => setLocked(false)}>إلغاء القفل</Button>
      <Button type="reset">تفريغ</Button>
    </form>
  );
}
// Text typed before hydration must reach the state behind each field, unless its owner refuses it.
const loadStations = async () => [];
function EarlyFields() {
  const [heard, hear] = useState<unknown[]>([]);
  const log = (value: unknown) => hear((all) => [...all, value]);
  return (
    <StrictMode>
      <Composer
        status="idle"
        defaultDraft="مسودة"
        labels={{ prompt: "رسالة" }}
        onSend={() => true}
        onStop={() => {}}
        onRetry={() => {}}
        onDraftChange={log}
      />
      <CollectionToolbar label="تصفية" search="ثابت" onSearchChange={log} />
      <AsyncChoice label="محطة" labels={{ search: "بحث" }} load={loadStations} onQueryChange={log} />
      <DateRange
        label="المدة"
        labels={{ start: "من", end: "إلى" }}
        defaultValue={{ start: "2026-01-02", end: "2026-01-31" }}
        onChange={log}
      />
      <pre data-testid="heard">{JSON.stringify(heard)}</pre>
    </StrictMode>
  );
}
export function App({ nonce }: { nonce: string }) {
  const [dir, setDir] = useState<"ltr" | "rtl" | null>("rtl");
  if (!dir) return null;
  return (
    <AquarelleProvider
      nonce={nonce}
      direction={dir}
      labels={{ close: "إغلاق" }}
      accent={[
        "#fff0f3",
        "#fbdde6",
        "#fab5c9",
        "#f393ae",
        "#ee7896",
        "#e2577c",
        "#a3264b",
        "#861c3d",
        "#681634",
        "#50132b",
      ]}
      colors={{ light: { text: "#201e28" } }}
      fonts={{ sans: "system-ui, sans-serif" }}
      radius="lg"
    >
      <Screen />
      <Transfers />
      <EarlyFields />
      <Button onClick={() => setDir("ltr")}>تغيير الاتجاه</Button>
      <Button onClick={() => setDir(null)}>إنهاء</Button>
    </AquarelleProvider>
  );
}
