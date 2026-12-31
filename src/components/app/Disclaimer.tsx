import { ShieldAlert } from "lucide-react";
import { DISCLAIMER } from "@/lib/report-types";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-2xl border border-status-borderline/40 bg-status-borderline-soft p-4 text-sm text-foreground", className)}>
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-status-borderline" />
      <p>{DISCLAIMER}</p>
    </div>
  );
}
