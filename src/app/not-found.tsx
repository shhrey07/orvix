import Link from "next/link";
import { Clapperboard, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-shell min-h-[70vh] flex flex-col items-center justify-center text-center pt-24">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6bb8ff] to-[#1f5eff] flex items-center justify-center mb-6 shadow-xl">
        <Clapperboard size={28} className="text-white" />
      </div>
      <p className="section-kicker mb-3">404 · Lost in the cut</p>
      <h1 className="font-display text-4xl md:text-6xl font-bold text-white tracking-tight">We couldn&apos;t find that title</h1>
      <p className="mt-4 text-[#9fb2cf] max-w-md">It may have been removed or the link might be off. Let&apos;s get you back to something good.</p>
      <Link href="/" className="btn-primary mt-8"><ArrowLeft size={17} /> Back to Orvix</Link>
    </div>
  );
}
