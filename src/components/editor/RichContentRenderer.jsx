import { Fragment, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import katex from "katex";
import { ExternalLink, FileText, Maximize2, X } from "lucide-react";
import { resolveMediaUrl } from "@/lib/mediaUrl";
import { normalizeEmbedUrl } from "@/components/editor/extensions/MediaBlockNode";

const SAFE_CSS_PROPS = new Set([
  "color",
  "background-color",
  "text-align",
  "width",
  "max-width",
  "height",
]);

function parseInlineStyle(styleStr) {
  if (!styleStr) return undefined;
  const obj = {};
  for (const decl of styleStr.split(";")) {
    const colon = decl.indexOf(":");
    if (colon <= 0) continue;
    const rawProp = decl.slice(0, colon).trim().toLowerCase();
    const rawVal = decl.slice(colon + 1).trim();
    if (!SAFE_CSS_PROPS.has(rawProp) || !rawVal) continue;
    const camel = rawProp.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    obj[camel] = rawVal;
  }
  return Object.keys(obj).length > 0 ? obj : undefined;
}

function AudioWithLimit({ src, title, caption, maxPlays }) {
  const audioRef = useRef(null);
  const [playCount, setPlayCount] = useState(0);
  const limit = Number(maxPlays) || 0;
  const exhausted = limit > 0 && playCount >= limit;

  const handleEnded = () => {
    if (limit > 0) {
      setPlayCount((c) => c + 1);
    }
  };

  const handlePlay = () => {
    if (exhausted && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  return (
    <figure className="my-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600">
        <span className="font-medium text-slate-800">{title || "Audio Clip"}</span>
        {limit > 0 && (
          <span className={exhausted ? "font-semibold text-red-600" : "text-slate-500"}>
            {Math.max(0, limit - playCount)} / {limit} plays remaining
          </span>
        )}
      </div>
      <audio
        ref={audioRef}
        src={src}
        controls={!exhausted}
        preload="metadata"
        onPlay={handlePlay}
        onEnded={handleEnded}
        className="w-full"
      />
      {exhausted && (
        <p className="mt-1 text-xs font-medium text-red-600">
          Playback limit reached for this audio clip.
        </p>
      )}
      {caption && (
        <figcaption className="mt-1.5 text-center text-xs text-slate-500">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function PdfViewer({ src, title, caption }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <figure className="my-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <FileText className="h-4 w-4 text-indigo-600" />
          {title || "PDF Document"}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="rounded border border-slate-300 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100"
          >
            {expanded ? "Collapse PDF" : "Preview PDF"}
          </button>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-700"
          >
            Open
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
      {expanded && (
        <iframe
          src={src}
          title={title || "PDF Document"}
          className="mt-2 h-72 w-full rounded-lg border border-slate-200 bg-white"
        />
      )}
      {caption && (
        <figcaption className="mt-1.5 text-center text-xs text-slate-500">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

const VOID_TAGS = new Set(["br", "hr", "img", "source"]);

function domNodeToReact(node, key, onZoomImage) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const tag = node.tagName.toLowerCase();

  // KaTeX Math node
  if (node.getAttribute("data-type") === "math") {
    const latex = node.getAttribute("data-latex") || node.textContent || "";
    const display = node.getAttribute("data-display") === "true";
    let html = "";
    try {
      html = katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      html = latex;
    }
    return (
      <span
        key={key}
        className={display ? "my-2 block text-center" : "mx-0.5 inline-block align-middle"}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // Interactive Quiz Media block
  if (node.getAttribute("data-type") === "quiz-media") {
    const rawSrc = node.getAttribute("data-src") || node.getAttribute("src") || "";
    const kind = node.getAttribute("data-kind") || node.getAttribute("data-media-kind") || "image";
    const title = node.getAttribute("data-title") || node.getAttribute("title") || "";
    const width = node.getAttribute("data-width") || "100%";
    const caption = node.getAttribute("data-caption") || "";
    const maxPlays = Number(node.getAttribute("data-max-plays") || 0);
    const resolved = kind === "embed" ? normalizeEmbedUrl(rawSrc) : resolveMediaUrl(rawSrc);

    if (kind === "audio") {
      return (
        <AudioWithLimit
          key={key}
          src={resolved}
          title={title}
          caption={caption}
          maxPlays={maxPlays}
        />
      );
    }

    if (kind === "pdf") {
      return <PdfViewer key={key} src={resolved} title={title} caption={caption} />;
    }

    if (kind === "video") {
      return (
        <figure key={key} style={{ width }} className="mx-auto my-3 max-w-full">
          <video
            src={resolved}
            controls
            preload="metadata"
            className="max-h-96 w-full rounded-xl bg-black shadow-xs"
          />
          {caption && (
            <figcaption className="mt-1.5 text-center text-xs text-slate-500">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (kind === "embed") {
      return (
        <figure key={key} style={{ width }} className="mx-auto my-3 max-w-full">
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
            <iframe
              src={resolved}
              title={title || "Embedded media"}
              className="h-full w-full"
              allowFullScreen
            />
          </div>
          {caption && (
            <figcaption className="mt-1.5 text-center text-xs text-slate-500">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    // Default: image or svg with click-to-zoom lightbox
    return (
      <figure key={key} style={{ width }} className="group mx-auto my-3 max-w-full">
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
          <img
            src={resolved}
            alt={caption || title || "Quiz diagram"}
            onClick={() => onZoomImage({ src: resolved, caption: caption || title })}
            className="max-h-96 w-full cursor-zoom-in object-contain"
          />
          <button
            type="button"
            onClick={() => onZoomImage({ src: resolved, caption: caption || title })}
            className="absolute right-2 top-2 rounded-lg bg-slate-900/70 p-1.5 text-white opacity-0 transition group-hover:opacity-100"
            title="Enlarge image"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
        {caption && (
          <figcaption className="mt-1.5 text-center text-xs text-slate-500">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  const props = { key };
  const className = node.getAttribute("class");
  if (className) props.className = className;

  const styleObj = parseInlineStyle(node.getAttribute("style"));
  if (styleObj) props.style = styleObj;

  if (tag === "img") {
    props.src = resolveMediaUrl(node.getAttribute("src") || "");
    props.alt = node.getAttribute("alt") || "";
    props.className = `${className || ""} max-h-96 max-w-full rounded-lg cursor-zoom-in object-contain`.trim();
    props.onClick = () => onZoomImage({ src: props.src, caption: props.alt });
  } else if (tag === "a") {
    props.href = node.getAttribute("href") || "#";
    props.target = "_blank";
    props.rel = "noopener noreferrer nofollow";
    props.className = `${className || ""} text-indigo-600 underline hover:text-indigo-700`.trim();
  } else if (tag === "td" || tag === "th") {
    const colspan = node.getAttribute("colspan");
    const rowspan = node.getAttribute("rowspan");
    if (colspan) props.colSpan = Number(colspan);
    if (rowspan) props.rowSpan = Number(rowspan);
  }

  if (VOID_TAGS.has(tag)) {
    const Tag = tag;
    return <Tag {...props} />;
  }

  const children = Array.from(node.childNodes).map((child, i) =>
    domNodeToReact(child, `${key}-${i}`, onZoomImage)
  );

  const Tag = tag;
  return <Tag {...props}>{children}</Tag>;
}

export default function RichContentRenderer({ html, text, className = "" }) {
  const [zoomed, setZoomed] = useState(null);

  const sanitizedNodes = useMemo(() => {
    if (!html || !String(html).trim()) return null;

    const clean = DOMPurify.sanitize(String(html), {
      ADD_TAGS: ["iframe", "video", "audio", "source", "figure", "figcaption", "mark"],
      ADD_ATTR: [
        "data-type",
        "data-latex",
        "data-display",
        "data-src",
        "data-kind",
        "data-media-kind",
        "data-title",
        "data-width",
        "data-caption",
        "data-max-plays",
        "controls",
        "preload",
        "allowfullscreen",
        "frameborder",
        "target",
        "rel",
        "colspan",
        "rowspan",
      ],
    });

    if (typeof window === "undefined" || !window.DOMParser) return null;
    const doc = new DOMParser().parseFromString(clean, "text/html");
    return Array.from(doc.body.childNodes);
  }, [html]);

  return (
    <>
      {sanitizedNodes ? (
        <div className={`quiz-rich-content text-slate-800 ${className}`}>
          {sanitizedNodes.map((node, idx) => (
            <Fragment key={idx}>{domNodeToReact(node, `n-${idx}`, setZoomed)}</Fragment>
          ))}
        </div>
      ) : (
        <span className={`whitespace-pre-wrap ${className}`}>{text || ""}</span>
      )}

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-5xl rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomed(null)}
              className="absolute right-3 top-3 rounded-full bg-slate-900/80 p-1.5 text-white hover:bg-slate-900"
              aria-label="Close zoomed image"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={zoomed.src}
              alt={zoomed.caption || "Enlarged diagram"}
              className="max-h-[82vh] max-w-full rounded-lg object-contain"
            />
            {zoomed.caption && (
              <p className="mt-2 text-center text-xs text-slate-600">
                {zoomed.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
