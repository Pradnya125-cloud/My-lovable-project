import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { CheckCircle2, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { analyzeReport } from "@/lib/analysis.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Disclaimer } from "@/components/app/Disclaimer";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/upload")({
  head: () => ({
    meta: [
      { title: "Upload report — AI Lab Report Explainer" },
      { name: "description", content: "Upload a lab report PDF to get plain-language explanations." },
      { property: "og:title", content: "Upload report — AI Lab Report Explainer" },
      { property: "og:description", content: "Upload a lab report PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UploadPage,
});

const MAX = 10 * 1024 * 1024;
const STEPS = ["Uploading your report…", "Extracting lab parameters…", "Understanding your results…", "Preparing your health insights…"];

async function looksLikePdf(file: File) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...head) === "%PDF-";
}

function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const analyze = useServerFn(analyzeReport);
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [drag, setDrag] = useState(false);
  const [step, setStep] = useState(-1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step < 1 || step >= STEPS.length - 1) return;
    const t = setTimeout(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 9000);
    return () => clearTimeout(t);
  }, [step]);

  async function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return setError("Please choose a PDF file.");
    if (f.size > MAX) return setError("This file is larger than 10 MB. Please upload a smaller PDF.");
    if (f.size === 0 || !(await looksLikePdf(f))) return setError("This file looks damaged or isn't a real PDF. Please try another copy.");
    setFile(f);
    setName(f.name.replace(/\.pdf$/i, ""));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    void pick(e.dataTransfer.files[0]);
  }

  async function start() {
    if (!file || !user) return;
    setError(null);
    setStep(0);
    const path = `${user.id}/${crypto.randomUUID()}.pdf`;
    const up = await supabase.storage.from("lab-reports").upload(path, file, { contentType: "application/pdf" });
    if (up.error) {
      setStep(-1);
      return setError("Upload failed. Please check your connection and try again.");
    }
    const { data: report, error: insErr } = await supabase
      .from("reports")
      .insert({ user_id: user.id, report_name: name.trim() || file.name, file_path: path })
      .select("id")
      .single();
    if (insErr || !report) {
      setStep(-1);
      return setError("We couldn't save your report. Please try again.");
    }
    void qc.invalidateQueries({ queryKey: ["reports"] });
    setStep(1);
    try {
      const res = await analyze({ data: { reportId: report.id } });
      if (!res.ok) toast.error(res.error);
    } catch {
      toast.error("Analysis didn't finish. You can try again from the report page.");
    }
    void qc.invalidateQueries({ queryKey: ["reports"] });
    void navigate({ to: "/reports/$reportId", params: { reportId: report.id } });
  }

  const busy = step >= 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Upload a lab report</h1>
        <p className="mt-2 text-muted-foreground">PDF only, up to 10 MB. Your file is stored privately and only you can see it.</p>
      </div>

      {busy ? (
        <div className="rounded-3xl border bg-card p-8 shadow-soft">
          <Progress value={((step + 1) / STEPS.length) * 100} />
          <ul className="mt-6 space-y-3">
            {STEPS.map((s, i) => (
              <li key={s} className={cn("flex items-center gap-3", i > step && "text-muted-foreground")}>
                {i < step ? <CheckCircle2 className="size-5 text-status-normal" /> : i === step ? <Loader2 className="size-5 animate-spin text-primary" /> : <span className="size-5 rounded-full border-2" />}
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">This usually takes under a minute. Please keep this page open.</p>
        </div>
      ) : (
        <>
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={cn("rounded-3xl border-2 border-dashed bg-card p-10 text-center transition-colors", drag ? "border-primary bg-primary-soft" : "border-border")}
          >
            <UploadCloud className="mx-auto size-12 text-primary" />
            <p className="mt-4 text-lg font-semibold">Drag & drop your PDF here</p>
            <p className="text-sm text-muted-foreground">or</p>
            <Button variant="outline" className="mt-3 rounded-full" onClick={() => inputRef.current?.click()}>Browse Files</Button>
            <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" data-testid="file-input" onChange={(e) => void pick(e.target.files?.[0])} />
          </div>

          {error && <p role="alert" className="rounded-2xl bg-status-attention-soft p-4 text-sm font-medium text-status-attention">{error}</p>}

          {file && (
            <div className="space-y-4 rounded-3xl border bg-card p-5">
              <div className="flex items-center gap-3">
                <FileText className="size-8 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <Button size="icon" variant="ghost" aria-label="Remove file" onClick={() => setFile(null)}><X className="size-4" /></Button>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="report-name">Report name</Label>
                <Input id="report-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} />
              </div>
              <Button size="lg" className="w-full rounded-full" onClick={() => void start()}>Analyze my report</Button>
            </div>
          )}
        </>
      )}
      <Disclaimer />
    </div>
  );
}
