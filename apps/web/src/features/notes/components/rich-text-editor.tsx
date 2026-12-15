"use client";

import {
  BoldIcon,
  Heading2Icon,
  ItalicIcon,
  Link2Icon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  Redo2Icon,
  RemoveFormattingIcon,
  StrikethroughIcon,
  UnderlineIcon,
  Undo2Icon,
  Unlink2Icon,
} from "lucide-react";
import {
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  isNoteHtmlEmpty,
  normalizeLinkHref,
  sanitizeNoteHtml,
} from "../notes.html";

interface ActiveFormats {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikeThrough?: boolean;
  insertUnorderedList?: boolean;
  insertOrderedList?: boolean;
  h2?: boolean;
  h3?: boolean;
  blockquote?: boolean;
}

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  ariaLabel: string;
  placeholder?: string;
  disabled?: boolean;
  minHeightClassName?: string;
}

const TOOLBAR_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-40";

const TOOLBAR_BUTTON_ACTIVE_CLASS = "bg-blue-50 text-blue-700";

const EDITOR_SHELL_CLASS =
  "note-editor-shell overflow-hidden rounded-lg border border-slate-300 bg-white";

const EDITOR_CONTENT_CLASS =
  "note-rich-content w-full px-4 py-3 focus:outline-none";

function ToolbarButton({
  label,
  active,
  onClick,
  children,
  disabled,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      className={`${TOOLBAR_BUTTON_CLASS} ${
        active ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""
      }`}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-5 w-px bg-[var(--border-subtle)]"
    />
  );
}

function readActiveFormats(editor: HTMLElement): ActiveFormats {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return {};
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.commonAncestorContainer)) return {};

  try {
    const block = String(
      document.queryCommandValue("formatBlock") ?? "",
    ).toLowerCase();
    return {
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
      insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      insertOrderedList: document.queryCommandState("insertOrderedList"),
      h2: block.includes("h2"),
      h3: block.includes("h3"),
      blockquote: block.includes("blockquote"),
    };
  } catch {
    return {};
  }
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function RichTextEditor({
  value,
  onChange,
  ariaLabel,
  placeholder,
  disabled = false,
  minHeightClassName = "min-h-36",
}: RichTextEditorProps) {
  const { tr } = useI18n();
  const resolvedPlaceholder = placeholder ?? tr("Write a note…", "Viết ghi chú…");
  const linkInputId = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [isEmpty, setIsEmpty] = useState(() => isNoteHtmlEmpty(value));
  const [active, setActive] = useState<ActiveFormats>({});
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (document.activeElement === editor) return;
    const clean = sanitizeNoteHtml(value);
    if (editor.innerHTML !== clean) {
      editor.innerHTML = clean;
    }
    setIsEmpty(isNoteHtmlEmpty(clean));
  }, [value]);

  useEffect(() => {
    const handleSelectionChange = () => {
      const editor = editorRef.current;
      if (!editor) return;
      setActive(readActiveFormats(editor));
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, []);

  const syncFromEditor = () => {
    const editor = editorRef.current;
    if (!editor) return;
    setIsEmpty(isNoteHtmlEmpty(editor.innerHTML));
    onChange(editor.innerHTML);
  };

  const saveSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const range = savedRangeRef.current;
    const selection = window.getSelection();
    if (!range || !selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const execute = (command: string, argument?: string) => {
    const editor = editorRef.current;
    if (!editor || disabled) return;
    editor.focus();
    try {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(command, false, argument);
    } finally {
      syncFromEditor();
      setActive(readActiveFormats(editor));
    }
  };

  const toggleHeading = (tag: "h2" | "h3") => {
    const isActive = tag === "h2" ? active.h2 : active.h3;
    execute("formatBlock", isActive ? "p" : tag);
  };

  const toggleBlockquote = () => {
    execute("formatBlock", active.blockquote ? "p" : "blockquote");
  };

  const openLinkPanel = () => {
    saveSelection();
    const container = savedRangeRef.current?.commonAncestorContainer;
    const element =
      container instanceof Element ? container : container?.parentElement;
    const anchor = element?.closest("a");
    setLinkValue(anchor?.getAttribute("href") ?? "");
    setLinkError(null);
    setLinkOpen(true);
  };

  const closeLinkPanel = () => {
    setLinkOpen(false);
    setLinkError(null);
  };

  const applyLink = () => {
    const href = normalizeLinkHref(linkValue);
    if (!href) {
      setLinkError(
        tr(
          "Enter a valid http(s), mailto or tel link.",
          "Nhập liên kết http(s), mailto hoặc tel hợp lệ.",
        ),
      );
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    restoreSelection();
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    const anchorElement =
      anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement;
    const existingAnchor = anchorElement?.closest("a");

    if (selection && selection.rangeCount > 0 && selection.isCollapsed && existingAnchor) {
      existingAnchor.setAttribute("href", href);
      existingAnchor.setAttribute("target", "_blank");
      existingAnchor.setAttribute("rel", "noopener noreferrer");
    } else if (selection && selection.rangeCount > 0 && !selection.isCollapsed) {
      document.execCommand("createLink", false, href);
      const nextNode = selection.anchorNode;
      const nextElement =
        nextNode instanceof Element ? nextNode : nextNode?.parentElement;
      const anchor = nextElement?.closest("a");
      if (anchor) {
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer");
      }
    } else {
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${escapeHtmlAttribute(href)}" target="_blank" rel="noopener noreferrer">${escapeHtmlAttribute(href)}</a>`,
      );
    }
    setLinkOpen(false);
    setLinkError(null);
    syncFromEditor();
  };

  const clearFormatting = () => {
    const editor = editorRef.current;
    if (!editor || disabled) return;
    editor.focus();
    try {
      document.execCommand("removeFormat");
      document.execCommand("unlink");
      document.execCommand("formatBlock", false, "p");
    } finally {
      syncFromEditor();
      setActive(readActiveFormats(editor));
    }
  };

  const removeLink = () => {
    execute("unlink");
    closeLinkPanel();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    const safeHtml = html
      ? sanitizeNoteHtml(html)
      : escapeHtmlAttribute(text).replace(/\r?\n/g, "<br>");
    if (!safeHtml) return;
    document.execCommand("insertHTML", false, safeHtml);
    syncFromEditor();
  };

  const handleLinkKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyLink();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeLinkPanel();
    }
  };

  return (
    <div className={EDITOR_SHELL_CLASS}>
      <div
        role="toolbar"
        aria-label={tr("Text formatting", "Định dạng văn bản")}
        aria-disabled={disabled}
        className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 px-2 py-1.5"
      >
        <ToolbarButton
          label={tr("Bold", "In đậm")}
          active={active.bold}
          disabled={disabled}
          onClick={() => execute("bold")}
        >
          <BoldIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Italic", "In nghiêng")}
          active={active.italic}
          disabled={disabled}
          onClick={() => execute("italic")}
        >
          <ItalicIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Underline", "Gạch chân")}
          active={active.underline}
          disabled={disabled}
          onClick={() => execute("underline")}
        >
          <UnderlineIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Strikethrough", "Gạch ngang")}
          active={active.strikeThrough}
          disabled={disabled}
          onClick={() => execute("strikeThrough")}
        >
          <StrikethroughIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          label={tr("Heading", "Tiêu đề")}
          active={active.h2}
          disabled={disabled}
          onClick={() => toggleHeading("h2")}
        >
          <Heading2Icon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Bulleted list", "Danh sách dấu đầu dòng")}
          active={active.insertUnorderedList}
          disabled={disabled}
          onClick={() => execute("insertUnorderedList")}
        >
          <ListIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Numbered list", "Danh sách đánh số")}
          active={active.insertOrderedList}
          disabled={disabled}
          onClick={() => execute("insertOrderedList")}
        >
          <ListOrderedIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Quote", "Trích dẫn")}
          active={active.blockquote}
          disabled={disabled}
          onClick={toggleBlockquote}
        >
          <QuoteIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          label={tr("Insert link", "Chèn liên kết")}
          active={linkOpen}
          disabled={disabled}
          onClick={() => (linkOpen ? closeLinkPanel() : openLinkPanel())}
        >
          <Link2Icon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Remove link", "Gỡ liên kết")}
          disabled={disabled}
          onClick={removeLink}
        >
          <Unlink2Icon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Clear formatting", "Xóa định dạng")}
          disabled={disabled}
          onClick={clearFormatting}
        >
          <RemoveFormattingIcon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          label={tr("Undo", "Hoàn tác")}
          disabled={disabled}
          onClick={() => execute("undo")}
        >
          <Undo2Icon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
        <ToolbarButton
          label={tr("Redo", "Làm lại")}
          disabled={disabled}
          onClick={() => execute("redo")}
        >
          <Redo2Icon className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>
      </div>

      {linkOpen ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <label
            htmlFor={linkInputId}
            className="text-xs font-medium text-slate-600"
          >
            {tr("Link URL", "URL liên kết")}
          </label>
          <input
            id={linkInputId}
            type="url"
            inputMode="url"
            value={linkValue}
            autoFocus
            placeholder="https://example.com"
            onChange={(event) => {
              setLinkValue(event.target.value);
              setLinkError(null);
            }}
            onKeyDown={handleLinkKeyDown}
            className="h-8 min-w-48 flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
          />
          <button
            type="button"
            onClick={applyLink}
            className="inline-flex h-8 items-center rounded-md bg-blue-700 px-3 text-xs font-medium text-white hover:bg-blue-800"
          >
            {tr("Apply", "Áp dụng")}
          </button>
          <button
            type="button"
            onClick={closeLinkPanel}
            className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {tr("Cancel", "Hủy")}
          </button>
          {linkError ? (
            <p role="alert" className="w-full text-xs text-red-600">
              {linkError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="relative">
        {isEmpty ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-3 text-sm text-slate-400"
          >
            {resolvedPlaceholder}
          </p>
        ) : null}
        <div
          ref={editorRef}
          role="textbox"
          aria-label={ariaLabel}
          aria-multiline="true"
          aria-placeholder={resolvedPlaceholder}
          contentEditable={!disabled}
          suppressContentEditableWarning
          spellCheck
          className={`${EDITOR_CONTENT_CLASS} ${minHeightClassName} ${
            disabled ? "opacity-60" : ""
          }`}
          onFocus={() => {
            try {
              document.execCommand("defaultParagraphSeparator", false, "p");
            } catch {
              // Not supported in every browser; native behavior is fine.
            }
          }}
          onInput={syncFromEditor}
          onPaste={handlePaste}
          onKeyUp={() => {
            const editor = editorRef.current;
            if (editor) setActive(readActiveFormats(editor));
          }}
          onMouseUp={() => {
            const editor = editorRef.current;
            if (editor) setActive(readActiveFormats(editor));
          }}
        />
      </div>
    </div>
  );
}
