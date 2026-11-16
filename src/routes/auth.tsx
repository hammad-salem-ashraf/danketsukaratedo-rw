import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Danketsu Karate-Do Club" },
      { name: "description", content: "Sign in or request an account for the Danketsu Karate-Do Club management system." },
      { property: "og:title", content: "Sign in — Danketsu Karate-Do Club" },
      { property: "og:description", content: "Access your club dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState("athlete");

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    navigate({ to: "/dashboard" });
  }

  async function signUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: String(f.get("full_name")), requested_role: role },
      },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    if (data.session) navigate({ to: "/dashboard" });
    else toast.success("Check your email to confirm your account, then sign in.");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="bg-ink hidden flex-col justify-between p-12 text-sidebar-foreground lg:flex">
        <div className="font-display text-2xl font-bold tracking-widest">団結 DANKETSU</div>
        <div>
          <h1 className="text-6xl font-bold uppercase leading-none">
            Karate-Do<br /><span className="text-sidebar-primary">Club</span> Management
          </h1>
          <p className="mt-6 max-w-md text-sidebar-foreground/70">
            Athletes, coaches, families, training and fees — in one dojo office.
          </p>
        </div>
        <p className="text-sm text-sidebar-foreground/50">Unity · Discipline · Respect</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="mb-6 text-3xl font-bold uppercase">Welcome to the dojo</h2>
          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Request account</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form onSubmit={signIn} className="mt-4 space-y-4">
                <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" required /></div>
                <div className="space-y-2"><Label>Password</Label><Input name="password" type="password" required /></div>
                <Button className="w-full" disabled={busy}>Sign in</Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={signUp} className="mt-4 space-y-4">
                <div className="space-y-2"><Label>Full name</Label><Input name="full_name" required /></div>
                <div className="space-y-2"><Label>Email</Label><Input name="email" type="email" required /></div>
                <div className="space-y-2"><Label>Password</Label><Input name="password" type="password" minLength={8} required /></div>
                <div className="space-y-2">
                  <Label>I am a</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="athlete">Athlete</SelectItem>
                      <SelectItem value="parent">Parent / Guardian</SelectItem>
                      <SelectItem value="coach">Coach / Instructor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" disabled={busy}>Request account</Button>
                <p className="text-xs text-muted-foreground">The club administrator approves new accounts. The very first account becomes the administrator.</p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
