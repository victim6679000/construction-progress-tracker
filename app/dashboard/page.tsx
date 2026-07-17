import { createSupabaseServerClient } from "@/lib/supabase-server";
import DashboardClient from "./DashboardClient";
import type { Project } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();

  const { data: projects, error } = await supabase
    .from("projects")
    .select("*")
    .order("updated_at", { ascending: false });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let fullName = user?.email || "";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();
    if (profile?.full_name) fullName = profile.full_name;
  }

  return (
    <DashboardClient
      initialProjects={(projects as Project[]) || []}
      fetchError={error?.message}
      userName={fullName}
    />
  );
}
