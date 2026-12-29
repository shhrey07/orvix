"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw, Home } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Orvix runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8f8f98] mb-3">
        Something went wrong
      </p>
      <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight mb-3">
        Couldn&apos;t load this page
      </h1>
      <p className="text-sm text-[#8f8f98] max-w-md mb-8">
        Try refreshing the page or jumping back to the home catalog.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button onClick={reset} className="btn primary">
          <RotateCcw size={16} /> Try again
        </button>
        <Link href="/" className="btn">
          <Home size={16} /> Back home
        </Link>
      </div>
    </div>
  );
}
