import type { ReactNode } from "react";

export function DetailField({
  label,
  value,
  children,
  className = "",
}: {
  label: string;
  value?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const content =
    children ??
    (value === null || value === undefined || value === "" ? "—" : value);

  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-sm font-medium text-slate-700">{label}</dt>
      <dd className="mt-1.5 break-words text-base font-medium leading-6 text-slate-900">
        {content}
      </dd>
    </div>
  );
}
