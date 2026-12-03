import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import katex from "katex";

function MathNodeComponent({ node, editor, getPos }) {
  const latex = node.attrs.latex || "";
  const display = Boolean(node.attrs.display);

  let html = "";
  try {
    html = katex.renderToString(latex || "\\text{?}", {
      displayMode: display,
      throwOnError: false,
      strict: false,
    });
  } catch {
    html = latex;
  }

  const handleClick = () => {
    const onEdit = editor?.storage?.quizMath?.onEdit;
    if (typeof onEdit === "function" && typeof getPos === "function") {
      onEdit(getPos(), latex, display);
    }
  };

  return (
    <NodeViewWrapper
      as="span"
      onClick={handleClick}
      title="Click to edit LaTeX formula"
      className={
        display
          ? "my-2 block cursor-pointer rounded-lg border border-dashed border-indigo-200 bg-indigo-50/40 px-3 py-2 text-center hover:border-indigo-400"
          : "mx-0.5 inline-block cursor-pointer rounded border border-transparent bg-indigo-50/60 px-1 py-0.5 align-middle hover:border-indigo-300"
      }
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export const MathNode = Node.create({
  name: "quizMath",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addStorage() {
    return {
      onEdit: null,
    };
  },

  addAttributes() {
    return {
      latex: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-latex") || "",
        renderHTML: (attrs) => ({ "data-latex": attrs.latex || "" }),
      },
      display: {
        default: false,
        parseHTML: (el) => el.getAttribute("data-display") === "true",
        renderHTML: (attrs) => ({
          "data-display": attrs.display ? "true" : "false",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-type="math"]' }, { tag: 'div[data-type="math"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(
        {
          "data-type": "math",
        },
        HTMLAttributes
      ),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathNodeComponent);
  },
});

export default MathNode;
