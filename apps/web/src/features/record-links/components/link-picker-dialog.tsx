"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Input,
  InputClear,
  InputGroup,
} from "@ui-sdk/react/input";
import { Link2Icon, SearchIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { RecordLinkOption } from "../record-links.types";

export function LinkPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  options,
  linkedIds,
  loading,
  error,
  onLink,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  options: RecordLinkOption[];
  linkedIds: Set<string>;
  loading: boolean;
  error: string | null;
  onLink: (id: string) => Promise<void>;
}) {
  const { tr } = useI18n();
  const [search, setSearch] = useState("");
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setSearch("");
      setLinkingId(null);
      setActionError(null);
    }
    onOpenChange(next);
  };

  const handleLink = async (id: string) => {
    setLinkingId(id);
    setActionError(null);
    try {
      await onLink(id);
      handleOpenChange(false);
    } catch (linkError) {
      setActionError(
        linkError instanceof Error
          ? linkError.message
          : tr("Failed to link record", "Không thể liên kết bản ghi"),
      );
    } finally {
      setLinkingId(null);
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const visibleOptions = normalizedSearch
    ? options.filter((option) =>
        [option.label, option.description]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(normalizedSearch)),
      )
    : options;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogBackdrop className="fixed inset-0 bg-slate-900/45" />
      <DialogContent className="flex max-h-[85vh] w-full max-w-lg flex-col p-0">
        <div className="border-b border-slate-200 px-5 py-4">
          <DialogTitle className="text-base font-semibold text-slate-900">
            {title}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-slate-600">
            {description}
          </DialogDescription>
        </div>

        <div className="px-5 pt-4">
          <InputGroup className="flex h-9 items-center rounded-md border border-slate-300 bg-white px-2.5 focus-within:border-blue-600">
            <SearchIcon
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="text"
              value={search}
              onValueChange={setSearch}
              placeholder={tr("Search…", "Tìm kiếm…")}
              aria-label={tr("Search records", "Tìm bản ghi")}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-full w-full border-0 bg-transparent px-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            <InputClear
              aria-label={tr("Clear search", "Xóa tìm kiếm")}
              className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-700"
            >
              <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </InputClear>
          </InputGroup>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <p className="text-sm text-slate-500">
              {tr("Loading records…", "Đang tải bản ghi…")}
            </p>
          ) : error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : visibleOptions.length === 0 ? (
            <p className="text-sm text-slate-500">
              {tr("No records found.", "Không tìm thấy bản ghi nào.")}
            </p>
          ) : (
            <ul className="space-y-1">
              {visibleOptions.map((option) => {
                const isLinked = linkedIds.has(option.id);
                const isLinking = linkingId === option.id;
                return (
                  <li
                    key={option.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {option.label}
                      </p>
                      {option.description ? (
                        <p className="truncate text-xs text-slate-500">
                          {option.description}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      disabled={isLinked || linkingId !== null}
                      onClick={() => handleLink(option.id)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Link2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isLinked
                          ? tr("Linked", "Đã liên kết")
                          : isLinking
                            ? tr("Linking…", "Đang liên kết…")
                            : tr("Link", "Liên kết")}
                      </span>
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}

          {actionError ? (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {actionError}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <DialogClose className="inline-flex h-9 items-center rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            {tr("Close", "Đóng")}          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
