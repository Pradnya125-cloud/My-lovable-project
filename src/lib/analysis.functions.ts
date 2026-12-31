import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";

export const analyzeReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ reportId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: report, error } = await supabase
      .from("reports")
      .select("id, report_name, file_path")
      .eq("id", data.reportId)
      .single();
    if (error || !report?.file_path) throw new Error("Report not found");

    await supabase.from("reports").update({ status: "processing", error_message: null }).eq("id", report.id);

    const fail = async (message: string) => {
      await supabase.from("reports").update({ status: "failed", error_message: message }).eq("id", report.id);
      return { ok: false as const, error: message };
    };

    const file = await supabase.storage.from("lab-reports").download(report.file_path);
    if (file.error || !file.data) return fail("We couldn't open the uploaded file. Please upload it again.");

    const { extractFromPdf } = await import("./analysis.server");
    let result;
    try {
      result = await extractFromPdf(new Uint8Array(await file.data.arrayBuffer()), `${report.report_name}.pdf`);
    } catch (e) {
      console.error("analysis failed", e);
      return fail("Our AI couldn't finish reading this report. Please try again in a moment.");
    }
    if (!result.readable || result.parameters.length === 0) {
      return fail(result.problem || "We couldn't find lab results in this file. Please upload a clearer copy of your report.");
    }

    await supabase.from("lab_parameters").delete().eq("report_id", report.id);
    const rows = result.parameters.map((p, i) => ({
      report_id: report.id,
      user_id: userId,
      name: p.parameter_name,
      value: p.measured_value,
      unit: p.unit,
      reference_range: p.reference_range,
      range_source: p.range_source,
      status: p.status,
      what_it_measures: p.what_it_measures,
      explanation: p.result_explanation,
      next_steps: p.next_steps,
      recommendations: p.recommendations as unknown as { [k: string]: Json },
      see_doctor: p.see_doctor,
      position: i,
    }));
    const ins = await supabase.from("lab_parameters").insert(rows);
    if (ins.error) return fail("We couldn't save your results. Please try again.");

    await supabase
      .from("reports")
      .update({ status: "analyzed", total_parameters: rows.length, summary: result.summary })
      .eq("id", report.id);
    return { ok: true as const, error: null };
  });

const SAMPLE = [
  ["Hemoglobin", "14.1", "g/dL", "13.5 - 17.5", "normal", "The protein in red blood cells that carries oxygen around your body.", "Your hemoglobin of 14.1 g/dL is inside the lab's range of 13.5–17.5, which suggests your blood is carrying oxygen well.", "No action needed. Keep up your usual routine."],
  ["WBC (White Blood Cells)", "7.2", "x10^3/µL", "4.0 - 11.0", "normal", "Cells that help your body fight infections.", "Your count of 7.2 is comfortably within the range of 4.0–11.0.", "No action needed."],
  ["Platelets", "245", "x10^3/µL", "150 - 410", "normal", "Small cells that help your blood clot when you get a cut.", "Your platelet count of 245 is within the normal range of 150–410.", "No action needed."],
  ["Fasting Blood Glucose", "104", "mg/dL", "70 - 99", "borderline", "The amount of sugar in your blood after not eating for 8+ hours.", "Your result of 104 mg/dL is slightly above the lab's upper limit of 99. Mildly raised values are common and worth keeping an eye on.", "Mention this to your doctor at your next visit; they may suggest a repeat test."],
  ["HbA1c", "5.9", "%", "4.0 - 5.6", "borderline", "Your average blood sugar over the past 2–3 months.", "Your HbA1c of 5.9% is a little above the lab's range of 4.0–5.6%. Together with your fasting glucose, this is worth discussing with a doctor.", "Book a check-up to talk about these sugar results."],
  ["Total Cholesterol", "238", "mg/dL", "< 200", "attention", "The total amount of cholesterol, a fatty substance, in your blood.", "Your total cholesterol of 238 mg/dL is clearly above the lab's limit of 200.", "Please review this with a doctor, who can look at it alongside your other risk factors."],
  ["LDL Cholesterol", "162", "mg/dL", "< 130", "attention", "Often called 'bad' cholesterol; high levels can build up in blood vessels.", "Your LDL of 162 mg/dL is well above the lab's limit of 130.", "Discuss this result with your doctor."],
  ["HDL Cholesterol", "46", "mg/dL", "> 40", "normal", "Often called 'good' cholesterol; it helps remove other cholesterol.", "Your HDL of 46 mg/dL meets the lab's target of above 40.", "No action needed."],
  ["Triglycerides", "158", "mg/dL", "< 150", "borderline", "A type of fat in your blood that comes from food and stored energy.", "Your triglycerides of 158 mg/dL are just above the lab's limit of 150.", "Worth mentioning to your doctor and re-checking later."],
] as const;

const SAMPLE_TIPS = {
  sugar: { food: ["Choose whole grains over white bread and rice.", "Cut back on sugary drinks and sweets."], hydration: ["Drink water instead of juice or soda."], activity: ["Aim for a 30-minute brisk walk most days."], sleep: ["Try to sleep 7–8 hours a night."] },
  fat: { food: ["Eat more vegetables, oats, beans and nuts.", "Limit fried food and fatty red meat."], hydration: ["Keep water as your main drink."], activity: ["Include regular aerobic exercise such as walking or cycling."], sleep: ["Keep a regular sleep schedule and limit alcohol."] },
};

export const createSampleReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: report, error } = await supabase
      .from("reports")
      .insert({
        user_id: userId,
        report_name: "Sample report (demo data)",
        status: "analyzed",
        is_sample: true,
        total_parameters: SAMPLE.length,
        summary:
          "This demo report shows mostly normal blood counts, slightly raised blood sugar results, and cholesterol levels that are worth reviewing with a doctor.",
      })
      .select("id")
      .single();
    if (error || !report) throw new Error("Could not create sample report");
    const rows = SAMPLE.map(([name, value, unit, range, status, what, expl, next], i) => ({
      report_id: report.id,
      user_id: userId,
      name, value, unit, reference_range: range, status,
      what_it_measures: what, explanation: expl, next_steps: next,
      recommendations: (status === "normal" ? {} : /Glucose|HbA1c/.test(name) ? SAMPLE_TIPS.sugar : SAMPLE_TIPS.fat) as { [k: string]: Json },
      see_doctor: status !== "normal",
      position: i,
    }));
    await supabase.from("lab_parameters").insert(rows);
    return { id: report.id };
  });
