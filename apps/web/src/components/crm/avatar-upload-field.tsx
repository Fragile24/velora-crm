"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Trash2Icon, UploadIcon } from "lucide-react";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  CrmAvatar,
  type CrmAvatarKind,
} from "./crm-avatar";
import { CRM_FORM_LABEL_CLASS } from "./form-styles";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = 45_000;
const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be read as an image."));
    };
    image.src = url;
  });
}

function makeSquareAvatar(
  image: HTMLImageElement,
  sizeLimit: number,
  quality: number,
): string {
  const sourceSize = Math.min(image.naturalWidth, image.naturalHeight);
  if (!sourceSize) {
    throw new Error("This image has no readable pixels.");
  }

  const targetSize = Math.min(sizeLimit, sourceSize);
  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Image processing is not available in this browser.");
  }

  const sourceX = (image.naturalWidth - sourceSize) / 2;
  const sourceY = (image.naturalHeight - sourceSize) / 2;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    targetSize,
    targetSize,
  );

  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) return webp;
  return canvas.toDataURL("image/jpeg", quality);
}

function makeCompactAvatar(image: HTMLImageElement): string {
  const attempts: [number, number][] = [
    [256, 0.82],
    [192, 0.72],
    [128, 0.7],
  ];

  for (const [size, quality] of attempts) {
    const dataUrl = makeSquareAvatar(image, size, quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl;
  }

  throw new Error(
    "This image is too large after processing. Try a smaller or simpler image.",
  );
}

export function AvatarUploadField({
  value,
  name,
  kind = "person",
  onChange,
}: {
  value: string;
  name: string;
  kind?: CrmAvatarKind;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t("avatar.errorType"));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(t("avatar.errorSize"));
      return;
    }

    setProcessing(true);
    setError(null);
    try {
      const image = await loadImage(file);
      onChange(makeCompactAvatar(image));
    } catch {
      setError(t("avatar.errorProcess"));
    } finally {
      setProcessing(false);
    }
  };

  const removePhoto = () => {
    setError(null);
    onChange("");
  };

  return (
    <Field name="avatarUrl">
      <FieldLabel className={CRM_FORM_LABEL_CLASS}>
        {t("avatar.label")}
      </FieldLabel>
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
        <CrmAvatar
          src={value}
          name={name}
          kind={kind}
          shape={kind === "organization" ? "square" : "circle"}
          size="lg"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing}
              aria-describedby={hintId}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <UploadIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {processing
                  ? t("avatar.processing")
                  : value
                    ? t("avatar.change")
                    : t("avatar.upload")}
              </span>
            </button>

            {value ? (
              <button
                type="button"
                disabled={processing}
                onClick={removePhoto}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Trash2Icon className="h-4 w-4" aria-hidden="true" />
                <span>{t("avatar.remove")}</span>
              </button>
            ) : null}
          </div>

          <p id={hintId} className="text-xs text-slate-500">
            {t("avatar.hint")}
          </p>
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          tabIndex={-1}
          aria-label={t("avatar.ariaUpload")}
          aria-describedby={hintId}
          className="visually-hidden"
          onChange={handleFile}
        />
      </div>
    </Field>
  );
}
