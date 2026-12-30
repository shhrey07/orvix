"use client";

/**
 * MoviGato & AniGato-style opening animations, branded for Orvix & AniOrvix.
 *
 * Orvix boot sequence (MoviGato-exact):
 *   0.00s — pure #060607 screen
 *   0.05s — cat eyes open (scaleY 0.04 → 1) over 0.5s
 *   0.50s — complete cat mark + ORVIX wordmark fade in over 0.5s
 *   0.85s — lockup zooms to 1.5x while whole screen fades out over 0.6s
 *   1.75s — removed, app revealed underneath
 *
 * AniOrvix boot sequence (AniGato-inspired sakura bloom):
 *   0.00s — pure #000000 screen + drifting sakura petals
 *   0.08s — pink-and-white AniOrvix wordmark with cherry blossoms blooms in + katakana アニオルヴィクス
 *   1.15s — lockup lifts/zooms out smoothly over 0.65s
 *   1.90s — removed, AniOrvix revealed underneath
 */

import { useEffect, useState } from "react";

export const ORVIX_INTRO_KEY = "orvixIntroShown";
export const ANIORVIX_INTRO_KEY = "aniorvixIntroShown";

const EYE_PATH = "M529 606C570 514 705 514 757 614Q752 621 745 614C690 552 605 555 536 607Q529 610 529 606Z";
const EAR_PATH = "M868 239C805 239 745 248 697 261C600 185 500 125 400 97Q385 93 378 105C345 175 335 250 334 330C334 400 345 470 353 515Q356 521 359 515C360 440 362 380 368 320C375 260 385 205 410 155C500 175 600 235 680 304Q684 307 690 306C745 294 805 288 868.500 288Z";
const WHISKER_TOP = "M105 530C190 524 270 540 341 566L336 584C270 560 190 542 106 537Z";
const WHISKER_BOTTOM = "M110 662C180 634 250 624 327 624V638C250 638 185 649 116 670Z";
const PAW_PATH = "M250 790C255 720 320 680 392 680C465 680 530 725 537 790C537 815 520 840 487 840C465 840 450 832 443 814C436 835 418 848 391 848C364 848 347 835 340 814C333 832 320 840 298 840C268 840 250 815 250 790Z";

export function CatMark({ className = "boot-mark", happy = false }: { className?: string; happy?: boolean }) {
  const half = (
    <>
      <path d={EAR_PATH} />
      <path d={WHISKER_TOP} />
      <path d={WHISKER_BOTTOM} />
      <path className="eye" d={EYE_PATH} style={happy ? { opacity: 0 } : undefined} />
      {happy && (
        <path
          d="M545 598 Q645 546 745 598"
          fill="none"
          stroke="currentColor"
          strokeWidth="30"
          strokeLinecap="round"
        />
      )}
      <path d={PAW_PATH} />
    </>
  );
  return (
    <svg className={className} viewBox="20 85 1696 775" fill="currentColor" aria-hidden="true">
      <path d="M38 789H1700Q1709 789 1709 800Q1709 811 1700 811H38Q28 811 28 800Q28 789 38 789Z" />
      {half}
      <g transform="matrix(-1 0 0 1 1736 0)">{half}</g>
    </svg>
  );
}

function OrvixWord() {
  return (
    <svg className="boot-word" viewBox="0 -6 590 112" fill="none" stroke="currentColor" strokeWidth="12" aria-hidden="true">
      {/* O */}
      <path transform="translate(8)" d="M47 3A47 47 0 1 0 47 97A47 47 0 1 0 47 3Z" />
      {/* R */}
      <path transform="translate(156)" d="M0 100V0H47A47 47 0 0 1 47 54H0M44 54L88 100" />
      {/* V */}
      <path transform="translate(298)" d="M0 0L42 97L84 0" />
      {/* I */}
      <path transform="translate(430)" d="M0 0V100" />
      {/* X */}
      <path transform="translate(498)" d="M0 0L84 100M84 0L0 100" />
    </svg>
  );
}

function SakuraBlossom({ cx, cy, scale = 1, rotate = 0 }: { cx: number; cy: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d="M0,-4 C6,-14 11,-22 0,-30 C-11,-22 -6,-14 0,-4 Z"
          fill="url(#sakuraPetal)"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="3.2" fill="#ffd6e6" />
    </g>
  );
}

function AniOrvixSakuraLockup() {
  return (
    <div className="aniorvix-ident">
      <svg
        className="aniorvix-svg"
        viewBox="0 0 820 260"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="aniGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#ffeaf2" />
            <stop offset="100%" stopColor="#ffb3d1" />
          </linearGradient>
          <linearGradient id="sakuraPetal" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff0f6" />
            <stop offset="60%" stopColor="#ffb8d4" />
            <stop offset="100%" stopColor="#ff85b3" />
          </linearGradient>
          <filter id="sakuraGlow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Main brush-style AniOrvix wordmark */}
        <text
          x="410"
          y="152"
          textAnchor="middle"
          fill="url(#aniGrad)"
          filter="url(#sakuraGlow)"
          style={{
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontSize: "124px",
            fontWeight: 700,
            letterSpacing: "-0.02em",
          }}
        >
          AniOrvix
        </text>

        {/* Sakura cherry blossoms woven around the 'A' & trailing petals */}
        <g className="sakura-cluster">
          <SakuraBlossom cx={175} cy={92} scale={0.78} rotate={14} />
          <SakuraBlossom cx={142} cy={136} scale={0.56} rotate={-22} />
          <SakuraBlossom cx={198} cy={132} scale={0.44} rotate={36} />
          <SakuraBlossom cx={126} cy={104} scale={0.38} rotate={-40} />
          {/* Drifting petals */}
          <path d="M90 112 C98 104 108 108 102 118 C96 122 88 118 90 112Z" fill="#ffb8d4" opacity="0.9" />
          <path d="M68 72 C76 64 84 68 80 77 C74 82 66 78 68 72Z" fill="#ffd6e6" opacity="0.85" />
          <path d="M168 186 C176 178 186 184 180 192 C174 196 166 192 168 186Z" fill="#ff9ec4" opacity="0.9" />
          <path d="M690 78 C698 70 708 74 702 84 C696 88 688 84 690 78Z" fill="#ffc4dc" opacity="0.9" />
          <path d="M724 128 C732 120 742 124 736 134 C730 138 722 134 724 128Z" fill="#ffd6e6" opacity="0.85" />
        </g>

        {/* Katakana subtitle: アニオルヴィクス */}
        <text
          x="410"
          y="214"
          textAnchor="middle"
          fill="#ffbfd7"
          style={{
            fontFamily: "Inter, 'Hiragino Sans', 'Yu Gothic', sans-serif",
            fontSize: "26px",
            fontWeight: 600,
            letterSpacing: "0.28em",
          }}
        >
          アニオルヴィクス
        </text>
      </svg>
    </div>
  );
}

function useBoot(storageKey: string, duration = 1750, goneAt = 850) {
  const [visible, setVisible] = useState(true);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || sessionStorage.getItem(storageKey)) {
      const t = setTimeout(() => setVisible(false), reduced ? 120 : 0);
      if (reduced) sessionStorage.setItem(storageKey, "true");
      return () => clearTimeout(t);
    }
    const t1 = setTimeout(() => setGone(true), goneAt);
    const t2 = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem(storageKey, "true");
    }, duration);
    const failsafe = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem(storageKey, "true");
    }, duration + 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(failsafe);
    };
  }, [storageKey, duration, goneAt]);

  return { visible, gone };
}

export function SplashScreen() {
  // ~4s total: lockup holds so "Created by Shhrey" is readable, then a slow fade.
  const { visible, gone } = useBoot(ORVIX_INTRO_KEY, 4000, 2950);
  if (!visible) return null;

  return (
    <div className={`boot ${gone ? "gone" : ""}`} aria-hidden="true">
      <div className="boot-lockup">
        <CatMark />
        <OrvixWord />
        <span className="boot-credit">Created by Shhrey</span>
      </div>
    </div>
  );
}

export function AniOrvixSplash() {
  const { visible, gone } = useBoot(ANIORVIX_INTRO_KEY, 1950, 1150);
  if (!visible) return null;

  return (
    <div className={`boot boot-anime ${gone ? "gone" : ""}`} aria-hidden="true">
      <div className="boot-petals">
        {Array.from({ length: 16 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37 + 11) % 96}%`,
              top: `${(i * 23 + 7) % 92}%`,
              animationDelay: `${(i % 5) * 0.28}s`,
            }}
          />
        ))}
      </div>
      <div className="boot-lockup aniorvix-lockup">
        <AniOrvixSakuraLockup />
        <span className="boot-credit">AniOrvix · Created by Shhrey</span>
      </div>
    </div>
  );
}

export function useIntroState() {
  const shown = typeof window !== "undefined" && sessionStorage.getItem(ORVIX_INTRO_KEY) === "true";
  return { shown, markShown: () => sessionStorage.setItem(ORVIX_INTRO_KEY, "true"), reset: () => sessionStorage.removeItem(ORVIX_INTRO_KEY) };
}

export function useAniOrvixIntroState() {
  const shown = typeof window !== "undefined" && sessionStorage.getItem(ANIORVIX_INTRO_KEY) === "true";
  return { shown, markShown: () => sessionStorage.setItem(ANIORVIX_INTRO_KEY, "true"), reset: () => sessionStorage.removeItem(ANIORVIX_INTRO_KEY) };
}
