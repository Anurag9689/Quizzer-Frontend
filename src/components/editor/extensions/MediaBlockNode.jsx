import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { FileText, Film, Music, Trash2 } from "lucide-react";
import { resolveMediaUrl } from "@/lib/mediaUrl";

export function normalizeEmbedUrl(rawUrl) {
  if (!rawUrl) return "";
  const url = String(rawUrl).trim();
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch) {
    return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}`;
  }
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }
  return url;
}

function MediaBlockComponent({ node, updateAttributes, deleteNode }) {
  const { src, kind, title, width, caption, maxPlays } = node.attrs;
  const resolved =
    kind === "embed" ? normalizeEmbedUrl(src) : resolveMediaUrl(src);

  return (
    <NodeViewWrapper
      as="div"
      className="my-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
      contentEditable={false}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-slate-700">
          {kind === "video" || kind === "embed" ? (
            <Film className="h-3.5 w-3.5 text-indigo-600" />
          ) : kind === "audio" ? (
            <Music className="h-3.5 w-3.5 text-indigo-600" />
          ) : kind === "pdf" ? (
            <FileText className="h-3.5 w-3.5 text-indigo-600" />
          ) : null}
          {kind || "media"} {title ? `· ${title}` : ""}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {(kind === "image" || kind === "svg" || kind === "video") && (
            <select
              value={width || "100%"}
              onChange={(e) => updateAttributes({ width: e.target.value })}
              className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs text-slate-700"
              title="Display width"
            >
              <option value="25%">25%</option>
              <option value="50%">50%</option>
              <option value="75%">75%</option>
              <option value="100%">100%</option>
            </select>
          )}
          {kind === "audio" && (
            <label className="inline-flex items-center gap-1 text-xs">
              <span>Max plays:</span>
              <input
                type="number"
                min={0}
                max={20}
                value={maxPlays || 0}
                onChange={(e) =>
                  updateAttributes({ maxPlays: Number(e.target.value) || 0 })
                }
                className="w-12 rounded border border-slate-300 bg-white px-1 py-0.5 text-xs"
                title="0 = unlimited"
              />
            </label>
          )}
          <button
            type="button"
            onClick={deleteNode}
            className="rounded p-1 text-red-600 hover:bg-red-100"
            title="Remove media"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div style={{ width: width || "100%" }} className="mx-auto max-w-full">
        {(kind === "image" || kind === "svg") && (
          <img
            src={resolved}
            alt={caption || title || "Question visual"}
            className="max-h-80 w-full rounded-lg border border-slate-200 bg-white object-contain"
          />
        )}

        {kind === "video" && (
          <video
            src={resolved}
            controls
            preload="metadata"
            className="max-h-80 w-full rounded-lg bg-black"
          />
        )}

        {kind === "embed" && (
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-black">
            <iframe
              src={resolved}
              title={title || "Embedded video"}
              className="h-full w-full"
              allowFullScreen
            />
          </div>
        )}

        {kind === "audio" && (
          <audio src={resolved} controls preload="metadata" className="w-full" />
        )}

        {kind === "pdf" && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="truncate font-medium">
                {title || "PDF Attachment"}
              </span>
              <a
                href={resolved}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-indigo-600 hover:underline"
              >
                Open PDF
              </a>
            </div>
            <iframe
              src={resolved}
              title={title || "PDF preview"}
              className="h-64 w-full rounded border border-slate-200"
            />
          </div>
        )}
      </div>

      <input
        type="text"
        placeholder="Optional caption..."
        value={caption || ""}
        onChange={(e) => updateAttributes({ caption: e.target.value })}
        className="mt-2 w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
      />
    </NodeViewWrapper>
  );
}

export const MediaBlockNode = Node.create({
  name: "quizMedia",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-src") || el.getAttribute("src") || "",
        renderHTML: (attrs) => ({ "data-src": attrs.src || "" }),
      },
      kind: {
        default: "image",
        parseHTML: (el) =>
          el.getAttribute("data-kind") || el.getAttribute("data-media-kind") || "image",
        renderHTML: (attrs) => ({ "data-kind": attrs.kind || "image" }),
      },
      title: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-title") || el.getAttribute("title") || "",
        renderHTML: (attrs) => ({ "data-title": attrs.title || "" }),
      },
      width: {
        default: "100%",
        parseHTML: (el) => el.getAttribute("data-width") || "100%",
        renderHTML: (attrs) => ({ "data-width": attrs.width || "100%" }),
      },
      caption: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-caption") || "",
        renderHTML: (attrs) => ({ "data-caption": attrs.caption || "" }),
      },
      maxPlays: {
        default: 0,
        parseHTML: (el) => Number(el.getAttribute("data-max-plays") || 0),
        renderHTML: (attrs) => ({
          "data-max-plays": String(Number(attrs.maxPlays) || 0),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="quiz-media"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(
        {
          "data-type": "quiz-media",
        },
        HTMLAttributes
      ),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MediaBlockComponent);
  },
});

export default MediaBlockNode;
