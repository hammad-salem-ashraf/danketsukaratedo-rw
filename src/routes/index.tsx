import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Danketsu Karate-Do Club — Management System" },
      { name: "description", content: "Sign in to manage athletes, coaches, training and payments at Danketsu Karate-Do Club." },
      { property: "og:title", content: "Danketsu Karate-Do Club — Management System" },
      { property: "og:description", content: "Club management for athletes, coaches, parents and administrators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    throw redirect({ to: data.session ? "/dashboard" : "/auth" });
  },
});
