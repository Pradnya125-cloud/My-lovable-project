import type { ResultStatus } from "@/lib/classify";
import { STATUS_META } from "@/lib/report-types";
import { cn } from "@/lib/utils";

const styles: Record<ResultStatus, string> = {
  normal: "bg-status-normal-soft text-status-normal",
  borderline: "bg-status-borderline-soft text-status-borderline",
  attention: "bg-status-attention-soft text-status-attention",
};
const dots: Record<ResultStatus, string> = {
  normal: "bg-status-normal",
  borderline: "bg-status-borderline",
  attention: "bg-status-attention",
};

export function StatusDot({ status, className }: { status: ResultStatus; className?: string }) {
  return <span className={cn("inline-block size-2.5 rounded-full", dots[status], className)} />;
}

export function StatusBadge({ status }: { status: ResultStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", styles[status])}>
      <StatusDot status={status} className="size-2" />
      {STATUS_META[status].label}
    </span>
  );
}
