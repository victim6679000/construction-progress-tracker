"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Mail, Lock, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import Button from "@/components/Button";
import { APP_NAME, COMPANY_LOCATION } from "@/lib/constants";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createSupabaseBrowserClient();

  const [mode, setMode] = useState<"sign_in" | "sign_up">("sign_in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "sign_in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const redirectTo = searchParams.get("redirectTo") || "/dashboard";
        router.push(redirectTo);
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        setMessage("Account created! Check your email to confirm, then sign in.");
        setMode("sign_in");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-navy-700 flex items-center justify-center shadow-fab mb-4">
            <Building2 className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900 text-center">{APP_NAME}</h1>
          <p className="text-sm text-navy-400 mt-1 text-center">{COMPANY_LOCATION}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "sign_up" && (
            <div className="relative">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="w-full h-14 px-4 rounded-2xl border border-navy-100 bg-white text-base focus:outline-none focus:ring-2 focus:ring-navy-400"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-300" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              autoComplete="email"
              className="w-full h-14 pl-12 pr-4 rounded-2xl border border-navy-100 bg-white text-base focus:outline-none focus:ring-2 focus:ring-navy-400"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-300" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete={mode === "sign_in" ? "current-password" : "new-password"}
              className="w-full h-14 pl-12 pr-4 rounded-2xl border border-navy-100 bg-white text-base focus:outline-none focus:ring-2 focus:ring-navy-400"
            />
          </div>

          {error && (
            <p className="text-sm text-danger-600 bg-danger-50 rounded-xl px-4 py-3">{error}</p>
          )}
          {message && (
            <p className="text-sm text-success-600 bg-success-50 rounded-xl px-4 py-3">{message}</p>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading}>
            {mode === "sign_in" ? "Sign In" : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-navy-400 mt-6">
          {mode === "sign_in" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setMode(mode === "sign_in" ? "sign_up" : "sign_in");
              setError(null);
              setMessage(null);
            }}
            className="text-navy-700 font-semibold"
          >
            {mode === "sign_in" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
