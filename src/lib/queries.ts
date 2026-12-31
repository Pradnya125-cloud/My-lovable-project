import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const reportsQuery = () =>
  queryOptions({
    queryKey: ["reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reports")
        .select("id, report_name, status, total_parameters, created_at, is_sample, file_path, error_message")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const reportDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["report", id],
    queryFn: async () => {
      const [r, p] = await Promise.all([
        supabase.from("reports").select("*").eq("id", id).maybeSingle(),
        supabase.from("lab_parameters").select("*").eq("report_id", id).order("position"),
      ]);
      if (r.error) throw r.error;
      if (p.error) throw p.error;
      return { report: r.data, parameters: p.data };
    },
  });

export const chatQuery = (id: string) =>
  queryOptions({
    queryKey: ["chat", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("report_id", id)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

export async function deleteReport(id: string, filePath: string | null) {
  if (filePath) await supabase.storage.from("lab-reports").remove([filePath]);
  const { error } = await supabase.from("reports").delete().eq("id", id);
  if (error) throw error;
}
