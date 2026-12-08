"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import { sanitizeNoteHtml } from "../notes.html";
import type { NoteRecord } from "../notes.types";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "?";
}

function formatTimestamp(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function wasEdited(note: NoteRecord): boolean {
  return (
    new Date(note.updatedAt).getTime() -
      new Date(note.createdAt).getTime() >
    1000
  );
}

export function NoteCard({
  note,
  canEdit,
  canDelete,
  editing = false,
  onEdit,
  onDelete,
}: {
  note: NoteRecord;
  canEdit: boolean;
  canDelete: boolean;
  editing?: boolean;
  onEdit: (note: NoteRecord) => void;
  onDelete: (note: NoteRecord) => void;
}) {
  const authorName = note.author?.name ?? "Removed member";
  const html = sanitizeNoteHtml(note.bodyHtml);

  return (
    <li
      className={`rounded-lg border p-4 transition-colors ${
        editing
          ? "border-blue-300 bg-blue-50/50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600"
        >
          {getInitials(authorName)}
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {authorName}
              </p>
              <p className="text-xs text-slate-500">
                <time dateTime={note.createdAt}>
                  {formatTimestamp(note.createdAt)}
                </time>
                {wasEdited(note) ? " · Edited" : ""}
              </p>
            </div>

            {canEdit || canDelete ? (
              <div className="no-print flex items-center gap-1">
                {canEdit ? (
                  <button
                    type="button"
                    aria-label={`Edit note by ${authorName}`}
                    title="Edit note"
                    onClick={() => onEdit(note)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <PencilIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    aria-label={`Delete note by ${authorName}`}
                    title="Delete note"
                    onClick={() => onDelete(note)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {html ? (
            <div
              className="note-rich-content"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <p className="text-sm italic text-slate-400">This note is empty.</p>
          )}
        </div>
      </div>
    </li>
  );
}
