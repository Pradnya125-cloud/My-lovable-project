import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, ArrowLeft, Droplets, Dumbbell, Loader2, MoonStar, RefreshCw, Salad } from "lucide-react";
import { toast } from "sonner";
import { reportDetailQuery } from "@/lib/queries";
import { analyzeReport } from "@/lib/analysis.functions";
import { asRecommendations, asStatus, RECOMMENDATION_GROUPS, STATUS_META, type RecommendationKey } from "@/lib/report-types";
import type { ResultStatus } from "@/lib/classify";
import { Button } from "@/components/ui/button";
import { ParameterCard } from "@/components/app/ParameterCard";
import { ChatPanel } from "@/components/app/ChatPanel";
import { Disclaimer } from "@/components/app/Disclaimer";
import { StatusDot } from "@/components/app/StatusBadge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/reports/$reportId")({
  head: () => ({
    meta: [
      { title: "Your results — AI Lab Report Explainer" },
      { name: "description", content: "Plain-language explanations of your lab results." },
      { property: "og:title", content: "Your results — AI Lab Report Explainer" },
      { property: "og:description", content: "Plain-language explanations of your lab results." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResultsPage,
});

const ICONS: Record<RecommendationKey, typeof Salad> = { food: Salad, hydration: Droplets, activity: Dumbbell, sleep: MoonStar };
type Filter = "all" | ResultStatus;

function ResultsPage() {
  const { reportId } = Route.useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    ...reportDetailQuery(reportId),
    refetchInterval: (q) => (q.state.data?.report?.status === "processing" ? 4000 : false),
  });
  const [filter, setFilter] = useState<Filter>("all");
  const analyze = useServerFn(analyzeReport);
  const retry = useMutation({
    mutationFn: () => analyze({ data: { reportId } }),
    onSuccess: (r) => {
      if (!r.ok) toast.error(r.error);
      void qc.invalidateQueries({ queryKey: ["report", reportId] });
      void qc.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: () => toast.error("Analysis didn't finish. Please try again."),
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-3xl bg-muted" />;
  if (!data?.report) {
    return (
      <div className="rounded-3xl border bg-card p-10 text-center">
        <h1 className="text-xl font-semibold">Report not found</h1>
        <Button asChild className="mt-4 rounded-full"><Link to="/dashboard">Back to dashboard</Link></Button>
      </div>
    );
  }
  const { report, parameters } = data;
  const counts = { normal: 0, borderline: 0, attention: 0 };
  for (const p of parameters) counts[asStatus(p.status)]++;
  const shown = filter === "all" ? parameters : parameters.filter((p) => asStatus(p.status) === filter);

  const tips: Record<RecommendationKey, string[]> = { food: [], hydration: [], activity: [], sleep: [] };
  for (const p of parameters) {
    if (asStatus(p.status) === "normal") continue;
    const r = asRecommendations(p.recommendations);
    for (const g of RECOMMENDATION_GROUPS) for (const t of r[g.key] ?? []) if (!tips[g.key].includes(t)) tips[g.key].push(t);
  }
  const hasTips = Object.values(tips).some((l) => l.length > 0);

  return (
    <div className="space-y-8">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Dashboard</Link>

      <section className="rounded-3xl border bg-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold">{report.report_name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Analyzed {format(new Date(report.created_at), "d MMMM yyyy")} · {parameters.length} parameters
              {report.is_sample && " · Demo data"}
            </p>
          </div>
        </div>

        {report.status === "analyzed" ? (
          <>
            {report.summary && <p className="mt-5 max-w-3xl text-foreground">{report.summary}</p>}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {(["normal", "borderline", "attention"] as const).map((s) => (
                <div key={s} className={cn("rounded-2xl p-4", s === "normal" ? "bg-status-normal-soft" : s === "borderline" ? "bg-status-borderline-soft" : "bg-status-attention-soft")}>
                  <p className="font-display text-3xl font-semibold">{counts[s]}</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-medium"><StatusDot status={s} />{STATUS_META[s].label}</p>
                </div>
              ))}
            </div>
          </>
        ) : report.status === "processing" || retry.isPending ? (
          <p className="mt-6 flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Understanding your results…</p>
        ) : (
          <div className="mt-6 rounded-2xl bg-status-attention-soft p-5">
            <p className="flex items-start gap-2 font-medium text-status-attention"><AlertTriangle className="mt-0.5 size-5 shrink-0" />{report.error_message ?? "This report hasn't been analyzed yet."}</p>
            {report.file_path && (
              <Button className="mt-4 rounded-full" onClick={() => retry.mutate()}><RefreshCw className="size-4" /> Try again</Button>
            )}
          </div>
        )}
      </section>

      <Disclaimer />

      {parameters.length > 0 && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="space-y-8">
            <section className="space-y-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter results">
                {(["all", "normal", "borderline", "attention"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={cn("flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium", filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary")}
                  >
                    {f !== "all" && <StatusDot status={f} />}
                    {f === "all" ? `All parameters (${parameters.length})` : `${STATUS_META[f].label} (${counts[f]})`}
                  </button>
                ))}
              </div>
              <div className="space-y-3">
                {shown.map((p) => <ParameterCard key={p.id} p={p} />)}
                {shown.length === 0 && <p className="rounded-3xl border bg-card p-6 text-center text-muted-foreground">No results in this group.</p>}
              </div>
            </section>

            <section className="rounded-3xl border bg-card p-6">
              <h2 className="text-xl font-semibold">Lifestyle suggestions</h2>
              {hasTips ? (
                <>
                  <p className="mt-1 text-sm text-muted-foreground">General wellness ideas for your borderline and flagged results. They are not a treatment.</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {RECOMMENDATION_GROUPS.filter((g) => tips[g.key].length > 0).map((g) => {
                      const Icon = ICONS[g.key];
                      return (
                        <div key={g.key} className="rounded-2xl bg-accent/60 p-5">
                          <p className="flex items-center gap-2 font-semibold text-accent-foreground"><Icon className="size-5" />{g.label}</p>
                          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">
                            {tips[g.key].map((t) => <li key={t}>{t}</li>)}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">Please consult a qualified healthcare professional about any flagged results before making major changes.</p>
                </>
              ) : (
                <p className="mt-2 text-muted-foreground">All your results are within range, so there are no specific suggestions. Keep up your healthy habits!</p>
              )}
            </section>
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ChatPanel reportId={reportId} />
          </div>
        </div>
      )}
    </div>
  );
}
