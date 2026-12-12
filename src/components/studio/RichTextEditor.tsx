"use client";

import React, { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Typography from "@tiptap/extension-typography";
import {
  AlignCenter,
  AlignLeft,
  Bold,
  Heading2,
  Highlighter,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
} from "lucide-react";
import { uploadMediaFile } from "@/lib/firebase/storage";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  fontFamily?: string;
  isDark?: boolean;
  userId?: string;
  focusMode?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Begin writing in English or हिन्दी...",
  fontFamily,
  isDark = false,
  userId = "anon",
  focusMode = false,
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Placeholder.configure({ placeholder }),
      CharacterCount,
      ImageExtension.configure({ HTMLAttributes: { class: "rounded-xl my-4 max-h-96 object-cover" } }),
      LinkExtension.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight.configure({ multicolor: false }),
      Typography,
    ],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: `literary-prose min-h-[280px] sm:min-h-[360px] focus:outline-none ${
          isDark ? "text-[#FAF7F2]" : "text-ink"
        }`,
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (value !== current) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  const handleInsertImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const url = await uploadMediaFile({
      file,
      folder: `posts/${userId}/images`,
    });
    editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    e.target.value = "";
  };

  if (!editor) {
    return (
      <div className="min-h-[300px] animate-pulse rounded-xl bg-paper-muted/60" />
    );
  }

  const btnBase = (active: boolean) =>
    `rounded-lg p-1.5 transition ${
      active
        ? "bg-accent text-white"
        : isDark
          ? "text-stone-300 hover:bg-white/10 hover:text-white"
          : "text-ink-muted hover:bg-paper-muted hover:text-ink"
    }`;

  return (
    <div className="w-full">
      <div
        role="toolbar"
        aria-label="Formatting toolbar"
        className={`mb-4 flex flex-wrap items-center gap-1 rounded-xl border px-2.5 py-1.5 transition ${
          focusMode ? "opacity-75 hover:opacity-100" : ""
        } ${
          isDark
            ? "border-white/15 bg-black/25"
            : "border-border-warm bg-paper/80"
        }`}
      >
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnBase(editor.isActive("bold"))}
          aria-label="Bold"
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnBase(editor.isActive("italic"))}
          aria-label="Italic"
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={btnBase(editor.isActive("heading", { level: 2 }))}
          aria-label="Section heading"
          title="Section heading"
        >
          <Heading2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnBase(editor.isActive("blockquote"))}
          aria-label="Blockquote"
          title="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          className={btnBase(editor.isActive("highlight"))}
          aria-label="Highlight"
          title="Highlight"
        >
          <Highlighter className="h-4 w-4" />
        </button>

        <span className="mx-1 h-4 w-px bg-border-warm/60" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnBase(editor.isActive("bulletList"))}
          aria-label="Bullet list"
          title="Bullet list"
        >
          <List className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnBase(editor.isActive("orderedList"))}
          aria-label="Numbered list"
          title="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          className={btnBase(editor.isActive({ textAlign: "left" }))}
          aria-label="Align left"
          title="Align left"
        >
          <AlignLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          className={btnBase(editor.isActive({ textAlign: "center" }))}
          aria-label="Align center"
          title="Align center"
        >
          <AlignCenter className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={btnBase(false)}
          aria-label="Insert section ornament"
          title="Insert section ornament"
        >
          <Minus className="h-4 w-4" />
        </button>

        <label
          className={`cursor-pointer ${btnBase(false)}`}
          title="Insert inline image"
        >
          <ImagePlus className="h-4 w-4" />
          <input
            type="file"
            accept="image/*"
            onChange={handleInsertImage}
            className="sr-only"
          />
        </label>
      </div>

      <div style={{ fontFamily }} className="text-base sm:text-lg">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
