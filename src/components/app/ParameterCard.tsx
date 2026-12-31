import { useState } from "react";
import { ChevronDown, Stethoscope } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { asStatus } from "@/lib/report-types";
import { cn } from "@/lib/utils";

export interface ParamRow {
  id: string;
  name: string;
  value: string | null;
  unit: string | null;
  reference_range: string | null;
  range_source: string;
  status: string;
  what_it_measures: string | null;
  explanation: string | null;
  next_steps: string | null;
  see_doctor: boolean;
}

export function ParameterCard({ p }: { p: ParamRow }) {
  const [open, setOpen] = useState(false);
  const status = asStatus(p.status);
  return (
    <div className={cn("rounded-3xl border bg-card transition-shadow", open && "shadow-soft")}>
      <button className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <div className="min-w-0">
          <p className="truncate font-semibold">{p.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="text-lg font-semibold text-foreground">{p.value}</span> {p.unit}
            <span className="mx-2">·</span>Range {p.reference_range || "not printed"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusBadge status={status} />
          <ChevronDown className={cn("size-5 text-muted-foreground transition-transform", open && "rotate-180")} />
        </div>
      </button>
      {open && (
        <div className="space-y-4 border-t px-5 pb-5 pt-4 text-sm">
          {p.range_source === "general" && (
            <p className="rounded-xl bg-muted p-3 text-muted-foreground">Your report didn't print a range for this test, so a general adult range was used.</p>
          )}
          <Section title="What does this test measure?">{p.what_it_measures}</Section>
          <Section title="What does your result mean?">{p.explanation}</Section>
          <Section title="Suggested next steps">{p.next_steps}</Section>
          {p.see_doctor && (
            <p className="flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-primary">
              <Stethoscope className="mt-0.5 size-4 shrink-0" /> Consider discussing this result with a qualified healthcare professional.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted-foreground">{children || "—"}</p>
    </div>
  );
}
