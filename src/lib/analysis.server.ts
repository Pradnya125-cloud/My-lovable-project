import { streamResponse, type ResponsesInputItem } from "@lovable.dev/ai-gateway";
import { classifyValue } from "./classify";

export const MODEL = "openai/gpt-6-astra" as const;

export const SAFETY_RULES = `Safety rules (always follow):
- You give educational information only. Never diagnose a disease.
- Never prescribe medicine or suggest starting, stopping or changing medication.
- No false reassurance. Recommend seeing a qualified doctor for any borderline or flagged result.
- A lab reference range is not a medical decision threshold; say so when relevant.
- Use only the data provided. If information is missing or unreadable, say so and ask for a clearer report instead of guessing.
- Use simple, friendly, plain language a non-medical person understands.`;

const recList = { type: "array", items: { type: "string" } };

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["readable", "problem", "summary", "parameters"],
  properties: {
    readable: { type: "boolean" },
    problem: { type: "string" },
    summary: { type: "string" },
    parameters: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "parameter_name", "measured_value", "unit", "reference_range", "range_source",
          "status", "what_it_measures", "result_explanation", "next_steps", "recommendations", "see_doctor",
        ],
        properties: {
          parameter_name: { type: "string" },
          measured_value: { type: "string" },
          unit: { type: "string" },
          reference_range: { type: "string" },
          range_source: { type: "string", enum: ["report", "general"] },
          status: { type: "string", enum: ["normal", "borderline", "attention"] },
          what_it_measures: { type: "string" },
          result_explanation: { type: "string" },
          next_steps: { type: "string" },
          recommendations: {
            type: "object",
            additionalProperties: false,
            required: ["food", "hydration", "activity", "sleep"],
            properties: { food: recList, hydration: recList, activity: recList, sleep: recList },
          },
          see_doctor: { type: "boolean" },
        },
      },
    },
  },
} as const;

export interface ExtractedParameter {
  parameter_name: string;
  measured_value: string;
  unit: string;
  reference_range: string;
  range_source: "report" | "general";
  status: "normal" | "borderline" | "attention";
  what_it_measures: string;
  result_explanation: string;
  next_steps: string;
  recommendations: { food: string[]; hydration: string[]; activity: string[]; sleep: string[] };
  see_doctor: boolean;
}

export interface Extraction {
  readable: boolean;
  problem: string;
  summary: string;
  parameters: ExtractedParameter[];
}

const INSTRUCTIONS = `You read medical laboratory reports and explain them to patients.
Extract EVERY lab parameter in the attached PDF: name, measured value, unit, and the reference range exactly as printed in the report.
If the report prints no range for a parameter, use a widely accepted general adult range and set range_source to "general"; otherwise "report".
Status: "normal" inside the range; "borderline" slightly outside (up to 10% beyond a limit); "attention" clearly outside.
For each parameter write: what the test measures (1-2 sentences), what this result means (2-3 sentences, mention the value and range), suggested next steps (1-2 sentences).
Recommendations: only for borderline or attention results give 1-3 short, practical, evidence-informed tips per category (food, hydration, activity, sleep); otherwise use empty arrays. Never promise lifestyle changes will fix a condition.
see_doctor = true for every borderline or attention result.
summary: 2-3 sentence plain-language overview of the whole report.
If the document is not a lab report or cannot be read, set readable=false, explain why in "problem" and return no parameters.
${SAFETY_RULES}`;

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function extractFromPdf(pdf: Uint8Array, filename: string): Promise<Extraction> {
  const input: ResponsesInputItem[] = [
    {
      role: "user",
      content: [
        { type: "input_file", filename, file_data: `data:application/pdf;base64,${toBase64(pdf)}` },
        { type: "input_text", text: "Analyze this lab report and return the JSON." },
      ],
    },
  ];
  const stream = await streamResponse({
    model: MODEL,
    instructions: INSTRUCTIONS,
    input,
    text: { format: { type: "json_schema", name: "lab_report", schema: SCHEMA, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  const parsed = JSON.parse(text) as Extraction;
  // The lab's own printed range decides the colour whenever we can read it.
  parsed.parameters = parsed.parameters.map((p) => {
    const rule = classifyValue(p.measured_value, p.reference_range);
    return rule ? { ...p, status: rule, see_doctor: p.see_doctor || rule !== "normal" } : p;
  });
  return parsed;
}
