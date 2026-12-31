import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { FileUp, FlaskConical, Hourglass, Layers, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReportList } from "@/components/app/ReportList";
import { reportsQuery } from "@/lib/queries";
import { createSampleReport } from "@/lib/analysis.functions";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — AI Lab Report Explainer" },
      { name: "description", content: "Your lab reports at a glance." },
      { property: "og:title", content: "Dashboard — AI Lab Report Explainer" },
      { property: "og:description", content: "Your lab reports at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { data: reports = [], isLoading } = useQuery(reportsQuery());
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const sampleFn = useServerFn(createSampleReport);
  const sample = useMutation({
    mutationFn: () => sampleFn(),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ["reports"] });
      void navigate({ to: "/reports/$reportId", params: { reportId: r.id } });
    },
    onError: () => toast.error("Couldn't create the sample report."),
  });

  const name = (user?.user_metadata["name"] as string | undefined) ?? user?.email?.split("@")[0] ?? "there";
  const analyzed = reports.filter((r) => r.status === "analyzed").length;
  const pending = reports.filter((r) => r.status === "pending" || r.status === "processing" || r.status === "failed").length;
  const filtered = reports.filter(
    (r) => r.report_name.toLowerCase().includes(q.toLowerCase()) && (status === "all" || r.status === status),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Welcome back</p>
          <h1 className="font-display text-3xl font-semibold md:text-4xl">Hello, {name}</h1>
        </div>
        <Button asChild size="lg" className="rounded-full shadow-soft">
          <Link to="/upload"><FileUp className="size-4" /> Upload New Report</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={Layers} label="Total reports" value={reports.length} />
        <Stat icon={FlaskConical} label="Reports analyzed" value={analyzed} />
        <Stat icon={Hourglass} label="Awaiting analysis" value={pending} />
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Your reports</h2>
          <div className="flex w-full gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports" className="pl-9" aria-label="Search reports" />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-40" aria-label="Filter by status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="analyzed">Analyzed</SelectItem>
                <SelectItem value="processing">Analyzing</SelectItem>
                <SelectItem value="pending">Awaiting</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {isLoading ? (
          <div className="h-32 animate-pulse rounded-3xl bg-muted" />
        ) : reports.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-card p-10 text-center">
            <h3 className="text-lg font-semibold">No reports yet</h3>
            <p className="mt-2 text-muted-foreground">Upload your first lab report, or explore a demo with sample data.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button asChild className="rounded-full"><Link to="/upload">Upload a report</Link></Button>
              <Button variant="outline" className="rounded-full" onClick={() => sample.mutate()} disabled={sample.isPending}>
                {sample.isPending ? "Creating…" : "Try the sample report"}
              </Button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <p className="rounded-3xl border bg-card p-8 text-center text-muted-foreground">No reports match your search.</p>
        ) : (
          <ReportList reports={filtered} />
        )}
        {reports.length > 0 && !reports.some((r) => r.is_sample) && (
          <button className="text-sm font-medium text-primary hover:underline" onClick={() => sample.mutate()} disabled={sample.isPending}>
            + Add a sample report (demo data)
          </button>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Layers; label: string; value: number }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border bg-card p-5">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary"><Icon className="size-5" /></span>
      <div>
        <p className="font-display text-3xl font-semibold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
