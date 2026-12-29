"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      className="relative w-10 h-10 inline-flex items-center justify-center rounded-full text-[#c6d6ee] hover:text-white hover:bg-white/[0.06] transition-all"
      aria-label="Toggle theme"
      title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
    >
      <Sun size={19} className="theme-icon-sun absolute" />
      <Moon size={18} className="theme-icon-moon absolute" />
    </button>
  );
}
