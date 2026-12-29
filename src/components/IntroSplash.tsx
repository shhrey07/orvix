"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SplashScreen, AniOrvixSplash, ORVIX_INTRO_KEY, ANIORVIX_INTRO_KEY } from "@/components/SplashScreen";

export function IntroSplash() {
  const pathname = usePathname();
  const isAnime = pathname.startsWith("/anime") || pathname.startsWith("/manga");

  // Each identity plays its boot animation once per session.
  useEffect(() => {
    if (isAnime) {
      sessionStorage.removeItem(ORVIX_INTRO_KEY);
    } else {
      sessionStorage.removeItem(ANIORVIX_INTRO_KEY);
    }
  }, [isAnime]);

  return isAnime ? <AniOrvixSplash /> : <SplashScreen />;
}
