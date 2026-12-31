import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { reportsQuery } from "@/lib/queries";
import { ReportList } from "@/components/app/ReportList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile & history — AI Lab Report Explainer" },
      { name: "description", content: "Your profile and report history." },
      { property: "og:title", content: "Profile & history — AI Lab Report Explainer" },
      { property: "og:description", content: "Your profile and report history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: reports = [] } = useQuery(reportsQuery());
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("name, email, created_at").eq("id", user!.id).maybeSingle();
      return data;
    },
  });
  const [name, setName] = useState("");
  useEffect(() => setName(profile?.name ?? ""), [profile?.name]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").upsert({ id: user!.id, name: name.trim(), email: user!.email ?? null });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      void qc.invalidateQueries({ queryKey: ["profile", user?.id] });
    },
    onError: () => toast.error("Couldn't save your profile."),
  });

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-semibold">Profile & report history</h1>
      <section className="grid gap-6 rounded-3xl border bg-card p-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user?.email ?? ""} disabled />
          </div>
        </div>
        <div className="flex gap-2">
          <Button className="rounded-full" onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>
          <Button variant="outline" className="rounded-full" onClick={() => void supabase.auth.signOut()}><LogOut className="size-4" /> Sign out</Button>
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">All reports ({reports.length})</h2>
        {reports.length ? <ReportList reports={reports} /> : <p className="text-muted-foreground">You haven't uploaded any reports yet.</p>}
        <p className="text-sm text-muted-foreground">Deleting a report permanently removes the PDF, all extracted results and the chat history for it.</p>
      </section>
    </div>
  );
}
