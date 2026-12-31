import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteReport } from "@/lib/queries";

export interface ReportRow {
  id: string;
  report_name: string;
  status: string;
  total_parameters: number;
  created_at: string;
  is_sample: boolean;
  file_path: string | null;
}

const statusLabel: Record<string, string> = {
  pending: "Awaiting analysis",
  processing: "Analyzing…",
  analyzed: "Analyzed",
  failed: "Needs a clearer file",
};

export function ReportList({ reports }: { reports: ReportRow[] }) {
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: (r: ReportRow) => deleteReport(r.id, r.file_path),
    onSuccess: () => {
      toast.success("Report deleted permanently");
      void qc.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: () => toast.error("Couldn't delete the report. Please try again."),
  });

  return (
    <ul className="divide-y rounded-3xl border bg-card">
      {reports.map((r) => (
        <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 sm:flex">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><FileText className="size-5" /></span>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {r.report_name}
                {r.is_sample && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">Demo</span>}
              </p>
              <p className="text-sm text-muted-foreground">
                {format(new Date(r.created_at), "d MMM yyyy")} · {statusLabel[r.status] ?? r.status} · {r.total_parameters} parameters
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild size="sm" variant="outline" className="rounded-full">
              <Link to="/reports/$reportId" params={{ reportId: r.id }}>View</Link>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="icon" variant="ghost" aria-label={`Delete ${r.report_name}`}><Trash2 className="size-4" /></Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this report?</AlertDialogTitle>
                  <AlertDialogDescription>The PDF, its results and your chat about it will be permanently removed.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => del.mutate(r)}>Delete permanently</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </li>
      ))}
    </ul>
  );
}
