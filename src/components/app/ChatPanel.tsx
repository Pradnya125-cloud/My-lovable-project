import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { chatQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Disclaimer } from "./Disclaimer";
import { cn } from "@/lib/utils";

const SUGGESTED = [
  "What does my HbA1c result mean?",
  "Which results should I discuss with my doctor?",
  "What is the difference between HDL and LDL?",
  "Can you explain my abnormal results?",
  "What lifestyle habits support healthy cholesterol levels?",
];

export function ChatPanel({ reportId }: { reportId: string }) {
  const qc = useQueryClient();
  const { data: history = [] } = useQuery(chatQuery(reportId));
  const [pending, setPending] = useState<{ q: string; a: string } | null>(null);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [history.length, pending?.a]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || pending) return;
    setText("");
    setPending({ q, a: "" });
    const { data } = await supabase.auth.getSession();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ reportId, question: q }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setPending({ q, a: acc });
      }
    } catch {
      setPending({ q, a: "Sorry, I couldn't answer right now. Please try again." });
    }
    await qc.invalidateQueries({ queryKey: ["chat", reportId] });
    setPending(null);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  const messages = [
    ...history.map((m) => ({ id: m.id, role: m.role, content: m.content })),
    ...(pending ? [{ id: "pq", role: "user", content: pending.q }, { id: "pa", role: "assistant", content: pending.a || "Thinking…" }] : []),
  ];

  return (
    <section className="rounded-3xl border bg-card p-5 md:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><Bot className="size-5" /></span>
        <div>
          <h2 className="text-xl font-semibold">Ask About My Results</h2>
          <p className="text-sm text-muted-foreground">Answers are based on this report only.</p>
        </div>
      </div>

      <div className="mt-5 max-h-[28rem] space-y-3 overflow-y-auto">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map((s) => (
              <button key={s} onClick={() => void ask(s)} className="rounded-full border bg-background px-3.5 py-2 text-left text-sm hover:border-primary hover:text-primary">
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm", m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
            {m.content}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-4 flex gap-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(text); } }}
          placeholder="Ask a question about your results…"
          aria-label="Your question"
          rows={1}
          maxLength={1000}
          className="min-h-11 resize-none"
        />
        <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full" disabled={!text.trim() || !!pending} aria-label="Send question">
          <Send className="size-4" />
        </Button>
      </form>
      <Disclaimer className="mt-4" />
    </section>
  );
}
