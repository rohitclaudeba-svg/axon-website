"use client";

import { useEffect, useRef, useState } from "react";

/** Strips the inline styles, scripts and embedded images that come along when pasting from Word, Docs or a web page. */
function cleanPastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, meta, link, title").forEach((node) => node.remove());
  // Google Docs wraps everything it copies in a non-bold <b>.
  doc.querySelectorAll<HTMLElement>("b").forEach((node) => {
    if (node.style.fontWeight === "normal") node.replaceWith(...Array.from(node.childNodes));
  });
  doc.querySelectorAll("img").forEach((node) => {
    if (!/^https?:/i.test(node.getAttribute("src") ?? "")) node.remove();
  });
  doc.querySelectorAll("*").forEach((node) => {
    for (const { name } of Array.from(node.attributes)) {
      if (!["href", "src", "alt"].includes(name)) node.removeAttribute(name);
    }
  });
  return doc.body.innerHTML;
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function ToolbarButton({ label, onClick, title }: { label: string; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200"
    >
      {label}
    </button>
  );
}

export function RichTextEditor({
  value,
  onChange,
  uploadImage,
}: {
  value: string;
  onChange: (html: string) => void;
  /** Uploads an image and resolves to its URL. Enables the article tools: subheadings, numbered lists and images. */
  uploadImage?: (file: File) => Promise<string>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  // Choosing a file moves focus out of the editor, so the cursor position is kept here.
  const savedRange = useRef<Range | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== (value || "")) {
      ref.current.innerHTML = value || "";
    }
  }, [value]);

  const exec = (command: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    onChange(ref.current?.innerHTML ?? "");
  };

  const onLink = () => {
    const url = window.prompt("Link URL")?.trim();
    if (!url) return;
    // "www.example.com" without a scheme would be treated as a page on our own site.
    exec("createLink", /^www\./i.test(url) ? `https://${url}` : url);
  };

  const saveCursor = () => {
    const selection = window.getSelection();
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    savedRange.current = range && ref.current?.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
  };

  const insertImage = async (file: File) => {
    if (!uploadImage) return;
    setImageError("");
    setUploading(true);
    try {
      const url = await uploadImage(file);
      const alt = window.prompt("Describe this image (for screen readers and search engines)") ?? "";

      ref.current?.focus();
      const selection = window.getSelection();
      if (selection && ref.current) {
        const range = savedRange.current ?? document.createRange();
        if (!savedRange.current) {
          range.selectNodeContents(ref.current);
          range.collapse(false);
        }
        selection.removeAllRanges();
        selection.addRange(range);
      }
      exec("insertHTML", `<img src="${escapeAttribute(url)}" alt="${escapeAttribute(alt.trim())}">`);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const onImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) insertImage(file);
  };

  const onPaste = (e: React.ClipboardEvent) => {
    if (!uploadImage) return;
    const html = e.clipboardData.getData("text/html");
    const image = Array.from(e.clipboardData.files).find((file) => file.type.startsWith("image/"));
    if (html) {
      e.preventDefault();
      exec("insertHTML", cleanPastedHtml(html));
    } else if (image) {
      e.preventDefault();
      saveCursor();
      insertImage(image);
    }
  };

  // Makes the browser start and split text in <p> rather than bare text and <div>.
  const onFocus = () => {
    if (!uploadImage) return;
    document.execCommand("defaultParagraphSeparator", false, "p");
    if (ref.current && ref.current.innerHTML === "") document.execCommand("formatBlock", false, "P");
  };

  return (
    <div className="rounded-lg border border-slate-300">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
        <ToolbarButton label="B" title="Bold" onClick={() => exec("bold")} />
        <ToolbarButton label="I" title="Italic" onClick={() => exec("italic")} />
        <ToolbarButton label="H2" title="Heading" onClick={() => exec("formatBlock", "H2")} />
        {uploadImage && <ToolbarButton label="H3" title="Subheading" onClick={() => exec("formatBlock", "H3")} />}
        <ToolbarButton label="¶" title="Paragraph" onClick={() => exec("formatBlock", "P")} />
        <ToolbarButton label="• List" title="Bullet list" onClick={() => exec("insertUnorderedList")} />
        {uploadImage && (
          <ToolbarButton label="1. List" title="Numbered list" onClick={() => exec("insertOrderedList")} />
        )}
        <ToolbarButton label="Link" title="Insert link" onClick={onLink} />
        {uploadImage && (
          <>
            <ToolbarButton
              label={uploading ? "Uploading…" : "Image"}
              title="Insert image"
              onClick={() => {
                if (uploading) return;
                saveCursor();
                imageInputRef.current?.click();
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={onImageSelected}
              className="hidden"
              aria-label="Insert image"
            />
          </>
        )}
      </div>
      {imageError && <p className="px-3 pt-2 text-xs text-red-600">{imageError}</p>}
      <div
        ref={ref}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Content"
        onFocus={onFocus}
        onPaste={onPaste}
        onInput={() => onChange(ref.current?.innerHTML ?? "")}
        className={`${uploadImage ? "max-h-[70vh] min-h-[320px] overflow-y-auto" : "min-h-[140px]"} px-3 py-2 text-sm leading-relaxed focus:outline-none [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_a]:text-blue-600 [&_a]:underline [&_h3]:mt-2 [&_h3]:text-sm [&_h3]:font-bold [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-5 ${
          uploadImage ? "[&_p]:mb-2" : ""
        }`}
        suppressContentEditableWarning
      />
    </div>
  );
}
