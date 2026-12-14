"use client";

import { ComingSoonView } from "@/components/crm/coming-soon-view";
import { useTenant } from "@/lib/tenant-context";

export default function ComingSoonPage() {
  const { releaseStatus } = useTenant();
  return <ComingSoonView status={releaseStatus} previewMode={true} />;
}
