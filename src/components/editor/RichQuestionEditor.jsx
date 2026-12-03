import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Color from "@tiptap/extension-color";
import TextStyle from "@tiptap/extension-text-style";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import Table from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Placeholder from "@tiptap/extension-placeholder";
import { common, createLowlight } from "lowlight";
import katex from "katex";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  FileText,
  Film,
  Heading1,
  Heading2,
  Highlighter,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Music,
  Quote,
  Redo2,
  Sigma,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage, mediaAPI } from "@/services/api";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import MathNode from "@/components/editor/extensions/MathNode";
import MediaBlockNode from "@/components/editor/extensions/MediaBlockNode";

const lowlight = createLowlight(common);

const MATH_SNIPPETS = [
  { label: "a/b", latex: "\\frac{a}{b}" },
  { label: "√x", latex: "\\sqrt{x}" },
  { label: "x²", latex: "x^{2}" },
  { label: "Σ", latex: "\\sum_{i=1}^{n}" },
  { label: "∫", latex: "\\int_{0}^{\\infty}" },
  { label: "lim", latex: "\\lim_{x \\to 0}" },
  { label: "α β θ π", latex: "\\alpha + \\beta = \\theta \\cdot \\pi" },
  { label: "≤ ≥ ≠", latex: "a \\le b \\neq c \\ge 0" },
];

function inferKindFromFile(file) {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (name.endsWith(".svg") || type === "image/svg+xml") return "svg";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/") || /\.(mp4|webm|ogv)$/.test(name)) return "video";
  if (type.startsWith("audio/") || /\.(mp3|wav|ogg|oga|m4a)$/.test(name))
    return "audio";
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  return "image";
}

function ToolbarBtn({ active, disabled, onClick, title, children }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={title}
      className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded px-1.5 text-xs font-medium transition ${
        active
          ? "bg-indigo-100 text-indigo-700"
          : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

export default function RichQuestionEditor({
  value = "",
  onChange,
  onPlainTextChange,
  placeholder = "Write your formatted question, formulas, tables, or drop media here...",
  compact = false,
}) {
  const lastEmittedRef = useRef(value);
  const fileInputRef = useRef(null);
  const editorRef = useRef(null);

  const [uploading, setUploading] = useState(false);

  // Math Modal state
  const [mathOpen, setMathOpen] = useState(false);
  const [mathLatex, setMathLatex] = useState("");
  const [mathDisplay, setMathDisplay] = useState(false);
  const [mathEditPos, setMathEditPos] = useState(null);

  // Media Modal state
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaKind, setMediaKind] = useState("image");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaCaption, setMediaCaption] = useState("");
  const [mediaWidth, setMediaWidth] = useState("100%");
  const [mediaMaxPlays, setMediaMaxPlays] = useState(0);

  const insertMediaIntoEditor = useCallback((editorInst, attrs) => {
    if (!editorInst) return;
    editorInst.chain().focus().insertContent({ type: "quizMedia", attrs }).run();
  }, []);

  const uploadAndInsert = useCallback(
    async (editorInst, file, captionOverride = "") => {
      if (!file) return;
      setUploading(true);
      try {
        const res = await mediaAPI.upload(file);
        const asset = res.data;
        insertMediaIntoEditor(editorInst, {
          src: asset.url,
          kind: asset.media_kind || inferKindFromFile(file),
          title: asset.original_name || file.name,
          width: "100%",
          caption: captionOverride,
          maxPlays: 0,
        });
        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        toast.error(getErrorMessage(err, `Failed to upload ${file.name}`));
      } finally {
        setUploading(false);
      }
    },
    [insertMediaIntoEditor]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      CodeBlockLowlight.configure({ lowlight }),
      Underline,
      Subscript,
      Superscript,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableCell,
      TableHeader,
      Placeholder.configure({ placeholder }),
      MathNode,
      MediaBlockNode,
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: compact
          ? "min-h-[72px] px-3 py-2 text-sm text-slate-900"
          : "min-h-[135px] px-3.5 py-2.5 text-sm text-slate-900",
      },
      handleDrop(_view, event) {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0 || !editorRef.current) return false;
        event.preventDefault();
        for (const f of Array.from(files)) {
          uploadAndInsert(editorRef.current, f);
        }
        return true;
      },
      handlePaste(_view, event) {
        const files = event.clipboardData?.files;
        if (!files || files.length === 0 || !editorRef.current) return false;
        event.preventDefault();
        for (const f of Array.from(files)) {
          uploadAndInsert(editorRef.current, f);
        }
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const nextHtml = ed.isEmpty ? "" : ed.getHTML();
      const plain = ed.getText({ blockSeparator: " " }).trim();
      lastEmittedRef.current = nextHtml;
      onChange?.(nextHtml);
      onPlainTextChange?.(plain);
    },
  });

  // Register click-to-edit callback on MathNode storage and store editor ref
  useEffect(() => {
    editorRef.current = editor || null;
    if (!editor) return;
    editor.storage.quizMath.onEdit = (pos, latex, display) => {
      setMathEditPos(pos);
      setMathLatex(latex);
      setMathDisplay(Boolean(display));
      setMathOpen(true);
    };
  }, [editor]);

  // Sync external value resets (e.g. Load Sample Quiz) without moving cursor on typing
  useEffect(() => {
    if (!editor) return;
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value || "";
      editor.commands.setContent(value || "", false);
    }
  }, [editor, value]);

  const openNewMathModal = () => {
    setMathEditPos(null);
    setMathLatex("");
    setMathDisplay(false);
    setMathOpen(true);
  };

  const handleSaveMath = () => {
    if (!editor || !mathLatex.trim()) {
      toast.error("Please enter a LaTeX expression");
      return;
    }
    const attrs = { latex: mathLatex.trim(), display: mathDisplay };
    if (mathEditPos !== null) {
      editor
        .chain()
        .focus()
        .setNodeSelection(mathEditPos)
        .insertContent({ type: "quizMath", attrs })
        .run();
    } else {
      editor.chain().focus().insertContent({ type: "quizMath", attrs }).run();
    }
    setMathOpen(false);
  };

  const openMediaModal = (defaultKind) => {
    setMediaKind(defaultKind);
    setMediaUrl("");
    setMediaTitle("");
    setMediaCaption("");
    setMediaWidth("100%");
    setMediaMaxPlays(0);
    setMediaOpen(true);
  };

  const handleQuickFilePick = (defaultKind) => {
    setMediaKind(defaultKind);
    if (fileInputRef.current) {
      const acceptMap = {
        image: "image/png,image/jpeg,image/webp,image/gif,.svg",
        svg: ".svg,image/svg+xml",
        video: "video/mp4,video/webm,video/ogg",
        audio: "audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a",
        pdf: ".pdf,application/pdf",
      };
      fileInputRef.current.accept = acceptMap[defaultKind] || "*/*";
      fileInputRef.current.click();
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editor) return;
    uploadAndInsert(editor, file);
  };

  const handleInsertMediaUrl = () => {
    if (!editor || !mediaUrl.trim()) {
      toast.error("Enter a media URL or upload a file");
      return;
    }
    insertMediaIntoEditor(editor, {
      src: mediaUrl.trim(),
      kind: mediaKind,
      title: mediaTitle.trim() || mediaKind.toUpperCase(),
      width: mediaWidth,
      caption: mediaCaption.trim(),
      maxPlays: Number(mediaMaxPlays) || 0,
    });
    setMediaOpen(false);
  };

  const mathPreviewHtml = (() => {
    try {
      return katex.renderToString(mathLatex || "\\text{Preview}", {
        displayMode: mathDisplay,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return mathLatex;
    }
  })();

  if (!editor) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        {!compact && (
          <>
            <ToolbarBtn
              active={editor.isActive("heading", { level: 1 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              title="Heading 1"
            >
              <Heading1 className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              title="Heading 2"
            >
              <Heading2 className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <div className="mx-0.5 h-4 w-px bg-slate-300" />
          </>
        )}

        <ToolbarBtn
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          title="Strikethrough"
        >
          <Strikethrough className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("subscript")}
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          title="Subscript"
        >
          <SubscriptIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive("superscript")}
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          title="Superscript"
        >
          <SuperscriptIcon className="h-3.5 w-3.5" />
        </ToolbarBtn>

        <input
          type="color"
          value={editor.getAttributes("textStyle").color || "#0f172a"}
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
          className="h-6 w-6 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
          title="Text Color"
        />
        <ToolbarBtn
          active={editor.isActive("highlight")}
          onClick={() =>
            editor.chain().focus().toggleHighlight({ color: "#fef08a" }).run()
          }
          title="Highlight"
        >
          <Highlighter className="h-3.5 w-3.5" />
        </ToolbarBtn>

        {!compact && (
          <>
            <div className="mx-0.5 h-4 w-px bg-slate-300" />
            <ToolbarBtn
              active={editor.isActive({ textAlign: "left" })}
              onClick={() => editor.chain().focus().setTextAlign("left").run()}
              title="Align Left"
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: "center" })}
              onClick={() => editor.chain().focus().setTextAlign("center").run()}
              title="Align Center"
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive({ textAlign: "right" })}
              onClick={() => editor.chain().focus().setTextAlign("right").run()}
              title="Align Right"
            >
              <AlignRight className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <div className="mx-0.5 h-4 w-px bg-slate-300" />
            <ToolbarBtn
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="Bullet List"
            >
              <List className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="Numbered List"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              title="Blockquote"
            >
              <Quote className="h-3.5 w-3.5" />
            </ToolbarBtn>
          </>
        )}

        <ToolbarBtn
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          title="Code Block"
        >
          <Code2 className="h-3.5 w-3.5" />
        </ToolbarBtn>

        {!compact && (
          <ToolbarBtn
            onClick={() =>
              editor
                .chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
            title="Insert 3x3 Table"
          >
            <TableIcon className="h-3.5 w-3.5" />
          </ToolbarBtn>
        )}

        <div className="mx-0.5 h-4 w-px bg-slate-300" />

        {/* LaTeX + Universal Media Controls */}
        <ToolbarBtn onClick={openNewMathModal} title="Insert LaTeX Math Formula">
          <Sigma className="h-3.5 w-3.5 text-indigo-600" />
          <span className="ml-1 hidden sm:inline">Math</span>
        </ToolbarBtn>

        <ToolbarBtn
          disabled={uploading}
          onClick={() => handleQuickFilePick("image")}
          title="Upload Image or SVG"
        >
          <ImageIcon className="h-3.5 w-3.5 text-emerald-600" />
        </ToolbarBtn>

        {!compact && (
          <>
            <ToolbarBtn
              disabled={uploading}
              onClick={() => handleQuickFilePick("audio")}
              title="Upload Audio Clip"
            >
              <Music className="h-3.5 w-3.5 text-amber-600" />
            </ToolbarBtn>
            <ToolbarBtn
              disabled={uploading}
              onClick={() => openMediaModal("video")}
              title="Upload or Embed Video"
            >
              <Film className="h-3.5 w-3.5 text-rose-600" />
            </ToolbarBtn>
            <ToolbarBtn
              disabled={uploading}
              onClick={() => handleQuickFilePick("pdf")}
              title="Upload PDF Document"
            >
              <FileText className="h-3.5 w-3.5 text-sky-600" />
            </ToolbarBtn>
            <ToolbarBtn
              disabled={uploading}
              onClick={() => openMediaModal("image")}
              title="Insert Media via URL / Options"
            >
              <Upload className="h-3.5 w-3.5" />
            </ToolbarBtn>
          </>
        )}

        <div className="ml-auto flex items-center gap-0.5">
          {uploading && (
            <span className="mr-2 text-[11px] font-medium text-indigo-600">
              Uploading...
            </span>
          )}
          <ToolbarBtn
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </ToolbarBtn>
        </div>
      </div>

      {/* Editor Surface */}
      <EditorContent editor={editor} />

      {/* LaTeX Modal */}
      <Modal
        open={mathOpen}
        onClose={() => setMathOpen(false)}
        title={mathEditPos !== null ? "Edit LaTeX Formula" : "Insert LaTeX Formula"}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {MATH_SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() =>
                  setMathLatex((prev) => (prev ? `${prev} ${s.latex}` : s.latex))
                }
                className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {s.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            placeholder="e.g. \int_{0}^{\infty} e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}"
            value={mathLatex}
            onChange={(e) => setMathLatex(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={mathDisplay}
              onChange={(e) => setMathDisplay(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            Display mode (centered block equation)
          </label>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Live KaTeX Preview
            </p>
            <div dangerouslySetInnerHTML={{ __html: mathPreviewHtml }} />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMathOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveMath}>
              Insert Equation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Universal Media Modal */}
      <Modal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        title="Insert Media (Upload or Embed URL)"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-dashed border-indigo-300 bg-indigo-50/50 p-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Upload from computer
              </p>
              <p className="text-xs text-slate-500">
                Supports PNG, JPG, GIF, WEBP, SVG, MP4, WebM, MP3, WAV, OGG, PDF
              </p>
            </div>
            <label className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
              {uploading ? "Uploading..." : "Choose File"}
              <input
                type="file"
                className="hidden"
                accept="image/*,.svg,video/*,audio/*,.pdf"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  await uploadAndInsert(editor, file, mediaCaption.trim());
                  setMediaOpen(false);
                }}
              />
            </label>
          </div>

          <div className="relative text-center text-xs uppercase text-slate-400">
            <span className="bg-white px-2">or embed via external / YouTube URL</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Media Type
              </label>
              <select
                value={mediaKind}
                onChange={(e) => setMediaKind(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="image">Image</option>
                <option value="svg">SVG Vector</option>
                <option value="video">Video File (MP4/WebM)</option>
                <option value="embed">YouTube / Vimeo Embed</option>
                <option value="audio">Audio Clip</option>
                <option value="pdf">PDF Document</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Display Width
              </label>
              <select
                value={mediaWidth}
                onChange={(e) => setMediaWidth(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="25%">25%</option>
                <option value="50%">50%</option>
                <option value="75%">75%</option>
                <option value="100%">100%</option>
              </select>
            </div>
          </div>

          <Input
            label="Media URL"
            placeholder="https://... or /media/..."
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Title (optional)"
              placeholder="e.g. Circuit Diagram"
              value={mediaTitle}
              onChange={(e) => setMediaTitle(e.target.value)}
            />
            <Input
              label="Caption (optional)"
              placeholder="Shown below media"
              value={mediaCaption}
              onChange={(e) => setMediaCaption(e.target.value)}
            />
          </div>

          {mediaKind === "audio" && (
            <Input
              label="Max Playback Count (0 = unlimited)"
              type="number"
              min={0}
              max={20}
              value={mediaMaxPlays}
              onChange={(e) => setMediaMaxPlays(e.target.value)}
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setMediaOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleInsertMediaUrl}>
              Insert URL Media
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
