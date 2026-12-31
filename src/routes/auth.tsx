import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — AI Lab Report Explainer" },
      { name: "description", content: "Sign in or create an account to upload and understand your lab reports." },
      { property: "og:title", content: "Sign in — AI Lab Report Explainer" },
      { property: "og:description", content: "Sign in to understand your lab reports." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard" });
  }, [user, navigate]);

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    setBusy(false);
    if (error) toast.error(error.message);
  }

  async function signUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password: String(f.get("password")),
      options: { emailRedirectTo: window.location.origin + "/dashboard", data: { name: String(f.get("name")) } },
    });
    setBusy(false);
    if (error) return void toast.error(error.message);
    if (!data.session) setSent(email);
  }

  return (
    <div className="grid min-h-screen place-items-center bg-hero px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-3xl border bg-card p-7 shadow-soft">
          {sent ? (
            <div className="text-center">
              <h1 className="font-display text-2xl font-semibold">Check your email</h1>
              <p className="mt-3 text-muted-foreground">We sent a confirmation link to <strong className="text-foreground">{sent}</strong>. Click it to finish creating your account.</p>
            </div>
          ) : (
            <Tabs defaultValue="signin">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
              </TabsList>
              <TabsContent value="signin">
                <form onSubmit={signIn} className="mt-5 space-y-4">
                  <Field id="si-email" name="email" label="Email" type="email" />
                  <Field id="si-password" name="password" label="Password" type="password" />
                  <Button type="submit" className="w-full rounded-full" disabled={busy}>Sign in</Button>
                </form>
              </TabsContent>
              <TabsContent value="signup">
                <form onSubmit={signUp} className="mt-5 space-y-4">
                  <Field id="su-name" name="name" label="Your name" type="text" />
                  <Field id="su-email" name="email" label="Email" type="email" />
                  <Field id="su-password" name="password" label="Password (min. 8 characters)" type="password" minLength={8} />
                  <Button type="submit" className="w-full rounded-full" disabled={busy}>Create account</Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ id, label, ...props }: { id: string; label: string; name: string; type: string; minLength?: number }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required {...props} />
    </div>
  );
}
