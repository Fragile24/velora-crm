"use client";

import { Building2Icon, UserRoundIcon } from "lucide-react";
import { useState } from "react";

export type CrmAvatarSize = "xs" | "sm" | "md" | "lg";
export type CrmAvatarShape = "circle" | "square";
export type CrmAvatarKind = "person" | "organization";

const SIZE_CLASSES: Record<CrmAvatarSize, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-16 w-16 text-lg",
};

const SHAPE_CLASSES: Record<CrmAvatarShape, string> = {
  circle: "rounded-full",
  square: "rounded-lg",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function AvatarFallback({
  name,
  kind,
  shape,
  size,
  className,
}: {
  name: string;
  kind: CrmAvatarKind;
  shape: CrmAvatarShape;
  size: CrmAvatarSize;
  className: string;
}) {
  const initials = kind === "person" ? getInitials(name) : "";
  const Icon = kind === "organization" ? Building2Icon : UserRoundIcon;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border border-slate-200 bg-slate-100 font-semibold text-slate-600 ${SIZE_CLASSES[size]} ${SHAPE_CLASSES[shape]} ${className}`}
    >
      {initials || (
        <Icon
          className={size === "xs" ? "h-3.5 w-3.5" : "h-1/2 w-1/2"}
          aria-hidden="true"
        />
      )}
    </span>
  );
}

function AvatarImage({
  src,
  name,
  kind,
  shape,
  size,
  className,
}: {
  src: string;
  name: string;
  kind: CrmAvatarKind;
  shape: CrmAvatarShape;
  size: CrmAvatarSize;
  className: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <AvatarFallback
        name={name}
        kind={kind}
        shape={shape}
        size={size}
        className={className}
      />
    );
  }

  return (
    // Avatars come from arbitrary tenant-provided hosts, so next/image
    // remote patterns cannot be configured ahead of time.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 border border-slate-200 object-cover ${SIZE_CLASSES[size]} ${SHAPE_CLASSES[shape]} ${className}`}
    />
  );
}

export function CrmAvatar({
  src,
  name,
  kind = "person",
  shape = "circle",
  size = "sm",
  className = "",
}: {
  src?: string | null;
  name: string;
  kind?: CrmAvatarKind;
  shape?: CrmAvatarShape;
  size?: CrmAvatarSize;
  className?: string;
}) {
  const trimmedSrc = src?.trim();
  const isRenderableSource =
    trimmedSrc !== undefined &&
    /^(?:https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(
      trimmedSrc,
    );

  if (trimmedSrc && isRenderableSource) {
    return (
      <AvatarImage
        key={trimmedSrc}
        src={trimmedSrc}
        name={name}
        kind={kind}
        shape={shape}
        size={size}
        className={className}
      />
    );
  }

  return (
    <AvatarFallback
      name={name}
      kind={kind}
      shape={shape}
      size={size}
      className={className}
    />
  );
}
