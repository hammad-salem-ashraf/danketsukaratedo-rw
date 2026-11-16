import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "coach" | "athlete" | "parent";

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    const user = u.user;
    if (!user) return null;
    const [{ data: profile }, { data: roles }, { data: coach }, { data: athlete }, { data: parent }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
        supabase.from("coaches").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("athletes").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("parents").select("id").eq("user_id", user.id).maybeSingle(),
      ]);
    const roleList = (roles ?? []).map((r) => r.role as Role);
    const order: Role[] = ["admin", "coach", "athlete", "parent"];
    const role = order.find((r) => roleList.includes(r)) ?? null;
    return {
      user,
      profile,
      role,
      coachId: coach?.id ?? null,
      athleteId: athlete?.id ?? null,
      parentId: parent?.id ?? null,
    };
  },
});

export function useMe() {
  return useQuery(meQuery);
}

export const fmtMoney = (n: number | string | null | undefined) =>
  `RWF ${Number(n ?? 0).toLocaleString()}`;
