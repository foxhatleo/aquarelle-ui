import type { ReactNode } from "react";

/** Text that came from a person or a model. Each paragraph takes its own direction, so languages can mix. */
export function Words({ text }: { text: string }) {
  const paragraphs = text.split(/\n(?:[^\S\n]*\n)+/).filter((paragraph) => paragraph.trim());
  return (
    <div className="aq-text">
      {paragraphs.map((paragraph, i) => (
        // An element inside would hide the text from automatic direction.
        <p key={i} dir="auto">
          {paragraph}
        </p>
      ))}
    </div>
  );
}
export function Details({ summary, text }: { summary: ReactNode; text: string }) {
  return (
    <details className="aq-tool-details">
      <summary>{summary}</summary>
      <Words text={text} />
    </details>
  );
}
