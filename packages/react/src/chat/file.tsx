import { useState, type ReactNode } from "react";

import { ArrowUpRightBold, FileBold } from "../icons/phosphor.js";
import type { FilePart } from "./parts.js";

/** A link to a source or a file. Anything that is not safe to open is shown as text. */
export function Source({ title, href, newTab }: { title: ReactNode; href: string; newTab: string }) {
  if (href.startsWith("#"))
    return (
      <a href={href} className="aq-source">
        {title}
      </a>
    );
  if (!/^https?:\/\//i.test(href) || !URL.canParse(href)) return <span>{title}</span>;
  // The conversation lives in this page, so a source never replaces it.
  return (
    <>
      <a href={href} className="aq-source" target="_blank" rel="noopener noreferrer">
        {title}
        <span className="aq-external" aria-hidden="true">
          {/* With its nowrap, a word joiner keeps the mark on the line of the last word in every engine. */}
          {"\u2060"}
          <ArrowUpRightBold size={12} />
        </span>
        <span className="aq-unseen"> {newTab}</span>
      </a>{" "}
      <small className="aq-source-host">
        <bdi>{new URL(href).hostname.replace(/^www\./, "")}</bdi>
      </small>
    </>
  );
}

// Opening a conversation must not contact another site, so only an image that is already here is shown. An SVG can load
// more, so it stays a file.
const raster = "image/(png|jpe?g|gif|webp|avif|bmp)";
const localImage = new RegExp(`^data:${raster}[;,]`, "i");
const imageType = new RegExp(`^${raster}$`, "i");
export function File({ part: { name, href = "", mediaType = "" }, newTab }: { part: FilePart; newTab: string }) {
  const [missing, setMissing] = useState("");
  const local = /^blob:/i.test(href);
  if (missing !== href && (local ? imageType.test(mediaType) : localImage.test(href)))
    return <img className="aq-file-image" src={href} alt={name} onError={() => setMissing(href)} />;
  const title = <bdi>{name}</bdi>;
  return (
    <span className="aq-file">
      <FileBold size={16} />
      <span>
        {local && missing !== href ? (
          // In a tab of its own a local page would run with the rights of this application.
          <a href={href} className="aq-source" download={name}>
            {title}
          </a>
        ) : (
          <Source title={title} href={href} newTab={newTab} />
        )}
      </span>
    </span>
  );
}
