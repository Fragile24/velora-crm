"use client";

import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { NotebookPenIcon, PlusIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/crm/confirm-delete-dialog";
import { CRM_FORM_SECTION_CLASS } from "@/components/crm/form-styles";
import { useTenant } from "@/lib/tenant-context";
import { createNote, deleteNote, listNotes, updateNote } from "../notes.api";
import { isNoteHtmlEmpty } from "../notes.html";
import type { NoteEntityType, NoteRecord } from "../notes.types";
import { NoteCard } from "./note-card";
import { RichTextEditor } from "./rich-text-editor";

export interface NotesSectionProps {
  entityType: NoteEntityType;
  entityId: string;
}

export function NotesSection({ entityType, entityId }: NotesSectionProps) {
  const headingId = useId();
  const { tenantSlug, can } = useTenant();
  const canRead = can("notes:read");
  const canCreate = can("notes:create");
  const canUpdate = can("notes:update");
  const canDelete = can("notes:delete");

  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoteRecord | null>(null);

  useEffect(() => {
    if (!canRead) return;

    let active = true;
    const controller = new AbortController();

    listNotes(entityType, entityId, tenantSlug, controller.signal)
      .then((response) => {
        if (!active) return;
        setNotes(response.items);
        setLoadError(null);
        setLoading(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) return;
        setLoadError(
          error instanceof Error ? error.message : "Failed to load notes",
        );
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [canRead, entityId, entityType, refreshTick, tenantSlug]);

  const editingNote = notes.find((note) => note.id === editingId) ?? null;

  const resetComposer = () => {
    setEditorOpen(false);
    setEditingId(null);
    setDraft("");
    setSaveError(null);
  };

  const startCreate = () => {
    setEditingId(null);
    setDraft("");
    setSaveError(null);
    setEditorOpen(true);
  };

  const startEdit = (note: NoteRecord) => {
    setEditingId(note.id);
    setDraft(note.bodyHtml);
    setSaveError(null);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    if (isNoteHtmlEmpty(draft)) {
      setSaveError("Write something before saving the note.");
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      if (editingNote) {
        const updated = await updateNote(editingNote.id, draft, tenantSlug);
        setNotes((current) =>
          current.map((note) => (note.id === updated.id ? updated : note)),
        );
        toast.success("Note updated");
      } else {
        const created = await createNote(
          { entityType, entityId, bodyHtml: draft },
          tenantSlug,
        );
        setNotes((current) => [created, ...current]);
        toast.success("Note added");
      }
      resetComposer();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save the note",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteNote(deleteTarget.id, tenantSlug);
    setNotes((current) =>
      current.filter((note) => note.id !== deleteTarget.id),
    );
    if (editingId === deleteTarget.id) {
      resetComposer();
    }
    setDeleteTarget(null);
    toast.success("Note deleted");
  };

  if (!canRead) {
    return null;
  }

  return (
    <section
      aria-labelledby={headingId}
      className={CRM_FORM_SECTION_CLASS}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id={headingId}
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900"
          >
            <NotebookPenIcon
              className="h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <span>Notes</span>
            {notes.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {notes.length}
              </span>
            ) : null}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Rich notes saved to this record and visible to everyone in the
            workspace.
          </p>
        </div>

        {canCreate && !editorOpen ? (
          <Button
            onClick={startCreate}
            className="no-print inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            <span>Add note</span>
          </Button>
        ) : null}
      </div>

      {editorOpen ? (
        <div className="no-print mb-4 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {editingNote ? "Edit note" : "New note"}
          </p>
          <RichTextEditor
            key={editingNote?.id ?? "new-note"}
            value={draft}
            onChange={setDraft}
            ariaLabel={editingNote ? "Edit note content" : "New note content"}
            placeholder="Add context, next steps, or anything the team should know…"
            disabled={saving}
          />
          {saveError ? (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {saveError}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Tip: select text to format it, or use Ctrl/Cmd + B, I, or U.
            </p>
            <div className="flex items-center gap-2">
              <Button
                onClick={resetComposer}
                disabled={saving}
                className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || isNoteHtmlEmpty(draft)}
                className="inline-flex h-9 items-center rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving…"
                  : editingNote
                    ? "Save changes"
                    : "Save note"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">Loading notes…</p>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setRefreshTick((tick) => tick + 1);
            }}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            Try again
          </button>
        </div>
      ) : notes.length === 0 && !editorOpen ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center">
          <p className="text-sm font-medium text-slate-700">No notes yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {canCreate
              ? "Add the first note to keep the team in the loop."
              : "Notes added by your team will appear here."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              canEdit={canUpdate}
              canDelete={canDelete}
              editing={note.id === editingId}
              onEdit={startEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </ul>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this note?"
        description="This permanently removes the note from this record."
        confirmLabel="Delete Note"
        onConfirm={handleDelete}
      />
    </section>
  );
}
