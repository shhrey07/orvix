"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, X, Clapperboard } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  return (
    <AnimatePresence>
      {deferred && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          className="fixed bottom-5 left-5 right-5 sm:left-auto sm:right-6 sm:max-w-sm z-50 glass rounded-2xl p-4 flex items-center gap-3 shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6bb8ff] to-[#1f5eff] flex items-center justify-center shrink-0">
            <Clapperboard size={18} className="text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Install Orvix</p>
            <p className="text-xs text-[#9fb2cf] truncate">Add to home screen for a native feel</p>
          </div>
          <button onClick={install} className="px-3.5 py-2 rounded-full bg-gradient-to-r from-[#4e9fff] to-[#2f6fff] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
            <Download size={13} /> Install
          </button>
          <button onClick={() => setDismissed(true)} aria-label="Dismiss install prompt" className="p-1 text-[#8fa5c4] hover:text-white">
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
