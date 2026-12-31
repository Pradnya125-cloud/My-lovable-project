import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

const Body = z.object({ reportId: z.string().uuid(), question: z.string().trim().min(1).max(1000) });

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) return new Response("Unauthorized", { status: 401 });
        const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const claims = await supabase.auth.getClaims(token);
        const userId = claims.data?.claims.sub;
        if (!userId) return new Response("Unauthorized", { status: 401 });

        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Bad request", { status: 400 });
        const { reportId, question } = parsed.data;

        const { data: report } = await supabase.from("reports").select("id, report_name, summary").eq("id", reportId).single();
        if (!report) return new Response("Not found", { status: 404 });
        const [{ data: params }, { data: history }] = await Promise.all([
          supabase.from("lab_parameters").select("name, value, unit, reference_range, range_source, status").eq("report_id", reportId).order("position"),
          supabase.from("chat_messages").select("role, content").eq("report_id", reportId).order("created_at", { ascending: false }).limit(10),
        ]);

        await supabase.from("chat_messages").insert({ report_id: reportId, user_id: userId, role: "user", content: question });

        const { streamResponse } = await import("@lovable.dev/ai-gateway");
        const { MODEL, SAFETY_RULES } = await import("@/lib/analysis.server");
        const resultsText = (params ?? [])
          .map((p) => `- ${p.name}: ${p.value} ${p.unit ?? ""} (range ${p.reference_range ?? "not printed"}${p.range_source === "general" ? ", general range" : ""}) → ${p.status}`)
          .join("\n");
        const instructions = `You answer questions about ONE patient's lab report. Answer only from these results; quote the actual value and range when relevant. If the answer is not in the report, say clearly that it isn't included. You may explain general concepts (e.g. HDL vs LDL). Keep answers short (under 180 words), friendly, and use simple words. Write plain text only: no markdown, tables, headings or asterisks; use short paragraphs or lines starting with "• ".
${SAFETY_RULES}

Report: ${report.report_name}
Summary: ${report.summary ?? ""}
Results:
${resultsText}`;

        const past = (history ?? []).reverse().map((m) =>
          m.role === "assistant"
            ? { role: "assistant" as const, content: m.content }
            : { role: "user" as const, content: m.content },
        );

        let stream;
        try {
          stream = await streamResponse({
            model: MODEL,
            instructions,
            input: [...past, { role: "user", content: question }],
          });
        } catch (e) {
          console.error("chat failed", e);
          return new Response("The assistant is unavailable right now. Please try again.", { status: 502 });
        }

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            let full = "";
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  full += event.delta;
                  controller.enqueue(encoder.encode(event.delta));
                }
              }
            } catch (e) {
              console.error("chat stream failed", e);
              const msg = "\n\n(Sorry, the answer was interrupted. Please ask again.)";
              full += msg;
              controller.enqueue(encoder.encode(msg));
            }
            if (full) await supabase.from("chat_messages").insert({ report_id: reportId, user_id: userId, role: "assistant", content: full });
            controller.close();
          },
        });
        return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      },
    },
  },
});
