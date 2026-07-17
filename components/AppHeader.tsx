"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LogOut, ChevronLeft } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  rightSlot?: React.ReactNode;
}

export default function AppHeader({ title, showBack, rightSlot }: AppHeaderProps) {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-navy-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {showBack ? (
            <button
              onClick={() => router.back()}
              className="h-10 w-10 -ml-2 flex items-center justify-center rounded-xl text-navy-600 hover:bg-navy-50 shrink-0"
              aria-label="Go back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
              <div className="h-9 w-9 rounded-xl bg-navy-700 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-white" />
              </div>
            </Link>
          )}
          <h1 className="text-lg font-bold text-navy-900 truncate">
            {title || "Construction Tracker"}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          <button
            onClick={handleLogout}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-navy-400 hover:text-danger-500 hover:bg-danger-50 transition-colors"
            aria-label="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
