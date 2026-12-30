import type { CompleteLabels } from "@aquarelle-ui/react";

/** The built-in labels of the components on this screen. `CompleteLabels` itself asks for a whole translation. */
type ScreenLabels = Pick<
  CompleteLabels,
  "close" | "appShell" | "dataTable" | "dateField" | "dateRange" | "saveBar" | "uploadQueue"
> & {
  chat: Pick<CompleteLabels["chat"], "assistant" | "copy" | "copied" | "copyFailed" | "regenerate">;
};

export interface Copy {
  /** For the document, the provider and the formats of numbers and dates. */
  locale: string;
  direction: "ltr" | "rtl";
  labels: ScreenLabels;
  title: string;
  summary: string;
  navigation: { records: string; stations: string; calibration: string; archive: string };
  table: { caption: string; station: string; temperature: string; date: string; select: (name: string) => string };
  stations: [string, string, string, string];
  assistant: { title: string; reply: string };
  form: {
    title: string;
    required: string;
    name: string;
    hint: string;
    period: string;
    files: string;
    file: string;
    saved: string;
  };
}

const german: Copy = {
  locale: "de",
  direction: "ltr",
  title: "Messwerte der Stationen",
  summary: "Prüfen Sie die Lufttemperaturen vom Januar und ergänzen Sie fehlende Feldnotizen.",
  navigation: {
    records: "Messwerte",
    stations: "Stationen",
    calibration: "Wassertemperaturmessgerätekalibrierung",
    archive: "Archiv",
  },
  table: {
    caption: "Lufttemperatur im Januar",
    station: "Station",
    temperature: "Temperatur (°C)",
    date: "Gemessen am",
    select: (name) => `${name} auswählen`,
  },
  stations: ["Ostkai", "Salzwiese", "Nordmole", "Alte Schleuse"],
  assistant: {
    title: "Auswertung",
    reply:
      "An der Station NW-034 war es am 14. Januar mit -12,5 °C am kältesten. Alle übrigen Werte liegen über -5 °C.",
  },
  form: {
    title: "Messung nachtragen",
    required: "Mit * markierte Felder sind Pflichtfelder.",
    name: "Bezeichnung der Messreihe",
    hint: "Zum Beispiel NW-034 Januar",
    period: "Messzeitraum",
    files: "Feldnotizen",
    file: "NW-034 Grundwasserstandsaufzeichnungen Januar 2027.csv",
    saved: "Messung gespeichert",
  },
  labels: {
    close: "Schließen",
    appShell: { navigation: "Bereiche", skip: "Zum Inhalt springen" },
    dataTable: {
      search: "Zeilen filtern",
      count: (n) => (n === 1 ? "1 Ergebnis" : `${n} Ergebnisse`),
      empty: "Es sind keine Einträge vorhanden.",
      noMatches: (term) => `Keine Zeile enthält „${term}“`,
      loading: "Wird geladen…",
      page: "Diese Seite auswählen",
      all: (n) => (n === 1 ? "1 Treffer auswählen" : `Alle ${n} Treffer auswählen`),
      selected: (n) => `${n} ausgewählt`,
      hidden: (n) => `${n} nicht auf dieser Seite`,
      resetSearch: "Suche löschen",
      previous: "Zurück",
      next: "Weiter",
      clear: "Auswahl aufheben",
      position: (page, pages) => `Seite ${page} von ${pages}`,
    },
    dateField: {
      calendar: "Kalender",
      previousMonth: "Vorheriger Monat",
      nextMonth: "Nächster Monat",
      empty: "Kein Datum gewählt",
      noSuchDay: "Diesen Tag gibt es nicht.",
      tooEarly: (date) => `Wählen Sie den ${date} oder einen späteren Tag.`,
      tooLate: (date) => `Wählen Sie den ${date} oder einen früheren Tag.`,
    },
    dateRange: {
      start: "Von",
      end: "Bis einschließlich",
      empty: "Kein Datum gewählt",
      chooseStart: "Wählen Sie den ersten Tag.",
      chooseEnd: "Wählen Sie den letzten Tag.",
    },
    saveBar: { save: "Änderungen speichern", reset: "Zurücksetzen" },
    uploadQueue: {
      queued: "Wartet",
      uploading: "Wird hochgeladen",
      complete: "Fertig",
      failed: "Hochladen fehlgeschlagen",
      cancelled: "Abgebrochen",
      add: "Dateien hinzufügen",
      drop: "oder hier ablegen",
      wrongType: "Dateityp nicht erlaubt",
      retry: "Erneut versuchen",
      cancel: "Abbrechen",
      remove: "Entfernen",
      reset: "Alle entfernen",
      retryFile: (name, retry) => `${name}: ${retry}`,
      cancelFile: (name, cancel) => `${name}: ${cancel}`,
      removeFile: (name, remove) => `${name}: ${remove}`,
      fileStatus: (name, text) => `${name}: ${text}`,
      filesChanged: (count, failed) => `${count - failed} von ${count} Dateien hochgeladen`,
    },
    chat: {
      assistant: "Assistent",
      copy: "Antwort kopieren",
      copied: "Kopiert",
      copyFailed: "Markieren Sie den Text und kopieren Sie ihn selbst.",
      regenerate: "Neu erstellen",
    },
  },
};

const arabic: Copy = {
  locale: "ar",
  direction: "rtl",
  title: "قراءات المحطات",
  summary: "راجع درجات حرارة الهواء لشهر يناير وأضف الملاحظات الميدانية الناقصة.",
  navigation: {
    records: "القراءات",
    stations: "المحطات",
    calibration: "معايرة أجهزة قياس حرارة المياه",
    archive: "الأرشيف",
  },
  table: {
    caption: "حرارة الهواء في يناير",
    station: "المحطة",
    temperature: "الحرارة (°م)",
    date: "تاريخ القياس",
    select: (name) => `تحديد ${name}`,
  },
  stations: ["الرصيف الشرقي", "المستنقع المالح", "الرصيف الشمالي", "الهويس القديم"],
  assistant: {
    title: "التحليل",
    reply:
      "سجلت المحطة NW-034 أدنى حرارة يوم 14 يناير وبلغت \u200e-12.5 درجة مئوية. بقيت القراءات الأخرى فوق \u200e-5 درجات.",
  },
  form: {
    title: "إضافة قياس",
    required: "الحقول المميزة بعلامة * مطلوبة.",
    name: "اسم سلسلة القياس",
    hint: "مثل NW-034 يناير",
    period: "فترة القياس",
    files: "الملاحظات الميدانية",
    file: "NW-034 ملاحظات يناير (2027).csv",
    saved: "تم حفظ القياس",
  },
  labels: {
    close: "إغلاق",
    appShell: { navigation: "الأقسام", skip: "الانتقال إلى المحتوى" },
    dataTable: {
      search: "تصفية الصفوف",
      count: (n) => `عدد النتائج: ${n}`,
      empty: "لا توجد سجلات لعرضها.",
      noMatches: (term) => `لا يوجد صف يطابق «${term}»`,
      loading: "جارٍ التحميل…",
      page: "تحديد هذه الصفحة",
      all: (n) => `تحديد كل النتائج (${n})`,
      selected: (n) => `المحدد: ${n}`,
      hidden: (n) => `خارج هذه الصفحة: ${n}`,
      resetSearch: "مسح البحث",
      previous: "السابق",
      next: "التالي",
      clear: "إلغاء التحديد",
      position: (page, pages) => `الصفحة ${page} من ${pages}`,
    },
    dateField: {
      calendar: "التقويم",
      previousMonth: "الشهر السابق",
      nextMonth: "الشهر التالي",
      empty: "لم يُحدد تاريخ",
      noSuchDay: "هذا التاريخ غير موجود.",
      tooEarly: (date) => `اختر ${date} أو تاريخًا بعده.`,
      tooLate: (date) => `اختر ${date} أو تاريخًا قبله.`,
    },
    dateRange: {
      start: "من",
      end: "حتى",
      empty: "لم يُحدد تاريخ",
      chooseStart: "اختر اليوم الأول.",
      chooseEnd: "اختر اليوم الأخير.",
    },
    saveBar: { save: "حفظ التغييرات", reset: "إعادة الضبط" },
    uploadQueue: {
      queued: "في الانتظار",
      uploading: "جارٍ الرفع",
      complete: "اكتمل",
      failed: "تعذر الرفع",
      cancelled: "أُلغي",
      add: "إضافة ملفات",
      drop: "أو أفلتها هنا",
      wrongType: "نوع الملف غير مقبول",
      retry: "إعادة المحاولة",
      cancel: "إلغاء",
      remove: "إزالة",
      reset: "إزالة الكل",
      retryFile: (name, retry) => `${retry}: ${name}`,
      cancelFile: (name, cancel) => `${cancel}: ${name}`,
      removeFile: (name, remove) => `${remove}: ${name}`,
      fileStatus: (name, text) => `${name}: ${text}`,
      filesChanged: (count, failed) => `اكتمل رفع ${count - failed} من ${count}`,
    },
    chat: {
      assistant: "المساعد",
      copy: "نسخ الرد",
      copied: "تم النسخ",
      copyFailed: "حدد النص وانسخه يدويًا.",
      regenerate: "إعادة الإنشاء",
    },
  },
};

const japanese: Copy = {
  locale: "ja",
  direction: "ltr",
  title: "観測所の測定値",
  summary: "1月の気温を確認し、不足している野帳を追加してください。",
  navigation: {
    records: "測定値",
    stations: "観測所",
    calibration: "水温計の校正",
    archive: "アーカイブ",
  },
  table: {
    caption: "1月の気温",
    station: "観測所",
    temperature: "気温 (°C)",
    date: "測定日",
    select: (name) => `${name}を選択`,
  },
  stations: ["東埠頭", "塩性湿地", "北防波堤", "旧水門"],
  assistant: {
    title: "分析",
    reply: "最も気温が低かったのは1月14日のNW-034で、-12.5 °Cでした。そのほかの測定値はすべて-5 °Cを上回っています。",
  },
  form: {
    title: "測定の追加",
    required: "* の付いた項目は必須です。",
    name: "測定シリーズ名",
    hint: "例: NW-034 1月",
    period: "測定期間",
    files: "野帳",
    file: "NW-034 水位観測記録 2027年1月.csv",
    saved: "測定を保存しました",
  },
  labels: {
    close: "閉じる",
    appShell: { navigation: "セクション", skip: "本文へ移動" },
    dataTable: {
      search: "行を絞り込む",
      count: (n) => `${n}件`,
      empty: "表示する記録がありません。",
      noMatches: (term) => `「${term}」に一致する行はありません`,
      loading: "読み込み中…",
      page: "このページを選択",
      all: (n) => `${n}件すべてを選択`,
      selected: (n) => `${n}件を選択中`,
      hidden: (n) => `このページ以外に${n}件`,
      resetSearch: "検索をクリア",
      previous: "前へ",
      next: "次へ",
      clear: "選択を解除",
      position: (page, pages) => `${pages}ページ中${page}ページ目`,
    },
    dateField: {
      calendar: "カレンダー",
      previousMonth: "前の月",
      nextMonth: "次の月",
      empty: "日付が未設定です",
      noSuchDay: "存在しない日付です。",
      tooEarly: (date) => `${date}以降の日付を選んでください。`,
      tooLate: (date) => `${date}以前の日付を選んでください。`,
    },
    dateRange: {
      start: "開始日",
      end: "終了日",
      empty: "日付が未設定です",
      chooseStart: "最初の日を選んでください。",
      chooseEnd: "最後の日を選んでください。",
    },
    saveBar: { save: "変更を保存", reset: "リセット" },
    uploadQueue: {
      queued: "待機中",
      uploading: "アップロード中",
      complete: "完了",
      failed: "アップロードできませんでした",
      cancelled: "キャンセル済み",
      add: "ファイルを追加",
      drop: "またはここにドロップ",
      wrongType: "このファイル形式には対応していません",
      retry: "再試行",
      cancel: "キャンセル",
      remove: "削除",
      reset: "すべて削除",
      retryFile: (name, retry) => `${name}を${retry}`,
      cancelFile: (name, cancel) => `${name}を${cancel}`,
      removeFile: (name, remove) => `${name}を${remove}`,
      fileStatus: (name, text) => `${name}: ${text}`,
      filesChanged: (count, failed) => `${count}件中${count - failed}件をアップロードしました`,
    },
    chat: {
      assistant: "アシスタント",
      copy: "回答をコピー",
      copied: "コピーしました",
      copyFailed: "テキストを選択してコピーしてください。",
      regenerate: "再生成",
    },
  },
};

export const copy = { german, arabic, japanese };
export type Language = keyof typeof copy;
