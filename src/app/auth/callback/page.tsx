"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = params.get("next") || "/library";
    const code = params.get("code");
    const sb = createClient();
    (async () => {
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        if (error) { setError(error.message); return; }
      } else {
        const { data } = await sb.auth.getSession();
        if (!data.session) { setError("No active session found."); return; }
      }
      router.replace(next);
      router.refresh();
    })();
  }, [params, router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-[#c6d7ee]">
      {error ? (
        <div className="text-center">
          <p className="text-[#ff9ca8] mb-4">{error}</p>
          <a href="/login" className="btn-secondary">Back to sign in</a>
        </div>
      ) : (
        <><Loader2 size={28} className="animate-spin text-[#7fc0ff]" /><p>Signing you in...</p></>
      )}
    </div>
  );
}

export default function AuthCallback() {
  return <Suspense fallback={<div className="min-h-screen" />}><Callback /></Suspense>;
}
