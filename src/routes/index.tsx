import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, FileUp, HeartPulse, MessageCircleQuestion, Palette, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/Logo";
import { StatusDot } from "@/components/app/StatusBadge";
import { DISCLAIMER } from "@/lib/report-types";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Lab Report Explainer — Understand Your Health Reports" },
      { name: "description", content: "Upload your lab report PDF and get simple explanations, color-coded results and practical lifestyle tips." },
      { property: "og:title", content: "AI Lab Report Explainer" },
      { property: "og:description", content: "Understand your health reports with confidence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Sparkles, title: "Easy-to-understand explanations", text: "Every test explained in everyday words: what it measures and what your number means." },
  { icon: Palette, title: "Color-coded health insights", text: "See at a glance which results are normal, borderline or worth a conversation with your doctor." },
  { icon: HeartPulse, title: "Personalized lifestyle suggestions", text: "Practical tips on food, hydration, activity and sleep for results that need care." },
];

const steps = [
  { icon: FileUp, title: "Upload your report", text: "Drop in the PDF you got from your lab." },
  { icon: Bot, title: "AI analyzes your results", text: "Each value is compared to your lab's own reference range." },
  { icon: MessageCircleQuestion, title: "Understand your insights", text: "Read clear explanations and ask follow-up questions." },
];

function Landing() {
  const { user } = useAuth();
  const startTo = user ? "/upload" : "/auth";
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <Logo />
        <Button asChild variant={user ? "default" : "outline"} className="rounded-full">
          <Link to={user ? "/dashboard" : "/auth"}>{user ? "Dashboard" : "Sign in"}</Link>
        </Button>
      </header>

      <section className="bg-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" /> Patient-friendly lab results
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-6xl">
              Understand Your Health Reports with Confidence.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Upload your lab report and our AI turns medical terms and numbers into simple language, highlights what needs attention, and answers your questions.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full shadow-soft">
                <Link to={startTo}>
                  Upload Your Lab Report <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full">
                <a href="#how-it-works">How It Works</a>
              </Button>
            </div>
          </div>
          <PreviewCard />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-5 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-3xl border bg-card p-7">
              <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <f.icon className="size-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-10 bg-secondary/50">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="font-display text-3xl font-semibold md:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-card p-7 shadow-soft">
                <span className="text-sm font-bold text-primary">Step {i + 1}</span>
                <s.icon className="mt-4 size-7 text-primary" />
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
          <Button asChild size="lg" className="mt-10 rounded-full">
            <Link to={startTo}>Get started — it's free</Link>
          </Button>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 py-10 text-sm text-muted-foreground">
        <p className="rounded-2xl border bg-card p-5"><strong className="text-foreground">Medical disclaimer: </strong>{DISCLAIMER}</p>
        <p className="mt-6">© {new Date().getFullYear()} AI Lab Report Explainer · IIT Patna Generative AI Capstone Sprint 2026</p>
      </footer>
    </div>
  );
}

function PreviewCard() {
  const rows = [
    { name: "Hemoglobin", value: "14.1 g/dL", status: "normal" as const },
    { name: "HbA1c", value: "5.9 %", status: "borderline" as const },
    { name: "LDL Cholesterol", value: "162 mg/dL", status: "attention" as const },
  ];
  return (
    <div className="rounded-3xl border bg-card p-6 shadow-soft">
      <p className="text-sm font-semibold text-muted-foreground">Example results</p>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        {[["12", "Normal", "normal"], ["3", "Borderline", "borderline"], ["2", "Attention", "attention"]].map(([n, l, s]) => (
          <div key={l} className="rounded-2xl bg-muted p-3">
            <p className="font-display text-3xl font-semibold">{n}</p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><StatusDot status={s as "normal"} />{l}</p>
          </div>
        ))}
      </div>
      <ul className="mt-5 space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm">
            <span className="flex items-center gap-2 font-medium"><StatusDot status={r.status} />{r.name}</span>
            <span className="text-muted-foreground">{r.value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">Illustrative numbers only, not real patient results.</p>
    </div>
  );
}
