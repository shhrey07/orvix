"use client";

/**
 * PetCat — the site's cute interactive cat.
 *  - Press/pet the cat  → synthesized "meow" + purr while held, happy eyes,
 *    floating hearts and a speech bubble. Pet count is remembered.
 *  - Press the ORVIX word → wiggles and goes to the home page.
 * All audio is generated with the Web Audio API, so there are no asset files.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CatMark } from "./SplashScreen";
import { cn } from "@/lib/utils";

const PET_COUNT_KEY = "orvix:petCount";

let audioCtx: AudioContext | null = null;
let purrNodes: { osc: OscillatorNode; lfo: OscillatorNode; gain: GainNode } | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** A short, cute two-part "meow" synthesized on the fly. */
function playMeow() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  const syllable = (start: number, from: number, peak: number, end: number, dur: number, vol: number) => {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const vibrato = ctx.createOscillator();
    const vibGain = ctx.createGain();

    osc.type = "triangle";
    osc2.type = "sine";
    osc2.detune.value = 8;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(peak, start + dur * 0.3);
    osc.frequency.exponentialRampToValueAtTime(end, start + dur);
    osc2.frequency.setValueAtTime(from * 2, start);
    osc2.frequency.exponentialRampToValueAtTime(peak * 2, start + dur * 0.3);
    osc2.frequency.exponentialRampToValueAtTime(end * 2, start + dur);

    filter.type = "bandpass";
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(from * 2.2, start);
    filter.frequency.exponentialRampToValueAtTime(peak * 2.6, start + dur * 0.35);
    filter.frequency.exponentialRampToValueAtTime(end * 2, start + dur);

    vibrato.frequency.value = 24;
    vibGain.gain.value = 26;
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.045);
    gain.gain.setValueAtTime(vol, start + dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(start);
    osc2.start(start);
    vibrato.start(start);
    osc.stop(start + dur + 0.05);
    osc2.stop(start + dur + 0.05);
    vibrato.stop(start + dur + 0.05);
  };

  // "mi-OW": rising first syllable, then the classic falling meow.
  syllable(t, 480, 760, 620, 0.16, 0.16);
  syllable(t + 0.14, 700, 980, 380, 0.38, 0.22);
}

/** Low rumbling purr loop, started while the user pets (holds) the cat. */
function startPurr() {
  const ctx = getCtx();
  if (!ctx || purrNodes) return;
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = 58;
  lfo.frequency.value = 26;
  lfoGain.gain.value = 0.05;
  gain.gain.value = 0.05;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  lfo.start();
  purrNodes = { osc, lfo, gain };
}

function stopPurr() {
  if (!purrNodes || !audioCtx) return;
  const { osc, lfo, gain } = purrNodes;
  purrNodes = null;
  try {
    gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
    osc.stop(audioCtx.currentTime + 0.4);
    lfo.stop(audioCtx.currentTime + 0.4);
  } catch {
    /* already stopped */
  }
}

type Heart = { id: number; x: number; rot: number; delay: number };

const MEOWS = ["Meow!", "Mrrp~", "Nyaa!", "Meooow~", "Purr~"];

export function PetCatLogo({
  isAnime = false,
  compact = false,
  onNavigate,
}: {
  isAnime?: boolean;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const [happy, setHappy] = useState(false);
  const [squish, setSquish] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [bubble, setBubble] = useState<{ id: number; text: string } | null>(null);
  const [pets, setPets] = useState(0);
  const [wiggling, setWiggling] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petting = useRef(false);
  const heartId = useRef(0);
  const happyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(PET_COUNT_KEY) || "0");
      if (saved > 0) setPets(saved);
    } catch {
      /* private mode */
    }
    return () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
      if (happyTimer.current) clearTimeout(happyTimer.current);
      stopPurr();
    };
  }, []);

  const spawnHearts = useCallback((n: number) => {
    const batch: Heart[] = Array.from({ length: n }, () => ({
      id: ++heartId.current,
      x: Math.random() * 36 - 18,
      rot: Math.random() * 30 - 15,
      delay: Math.random() * 0.18,
    }));
    setHearts((prev) => [...prev.slice(-8), ...batch]);
    const ids = new Set(batch.map((h) => h.id));
    setTimeout(() => setHearts((prev) => prev.filter((h) => !ids.has(h.id))), 1100);
  }, []);

  const showBubble = useCallback((text: string) => {
    const id = Date.now();
    setBubble({ id, text });
    setTimeout(() => setBubble((b) => (b && b.id === id ? null : b)), 1000);
  }, []);

  const flashHappy = useCallback((ms = 700) => {
    setHappy(true);
    if (happyTimer.current) clearTimeout(happyTimer.current);
    happyTimer.current = setTimeout(() => setHappy(false), ms);
  }, []);

  const bumpPets = useCallback(() => {
    setPets((p) => {
      const next = p + 1;
      try {
        localStorage.setItem(PET_COUNT_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // --- Cat press / pet interactions ---
  const onCatDown = useCallback(() => {
    petting.current = false;
    setSquish(true);
    holdTimer.current = setTimeout(() => {
      // Held long enough → purring pet mode.
      petting.current = true;
      startPurr();
      flashHappy(4000);
      spawnHearts(2);
      showBubble("Purrr~");
    }, 320);
  }, [flashHappy, spawnHearts, showBubble]);

  const onCatUp = useCallback(() => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    setSquish(false);
    if (petting.current) {
      petting.current = false;
      stopPurr();
      bumpPets();
      spawnHearts(2);
    } else {
      // Quick press → meow!
      playMeow();
      flashHappy(650);
      spawnHearts(3);
      bumpPets();
      showBubble(pets >= 9 ? "Purrfection!" : MEOWS[pets % MEOWS.length]);
    }
  }, [bumpPets, flashHappy, pets, spawnHearts, showBubble]);

  const onCatLeave = useCallback(() => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (petting.current) {
      petting.current = false;
      stopPurr();
    }
    setSquish(false);
  }, []);

  return (
    <div className={cn("relative inline-flex items-center whitespace-nowrap select-none", compact ? "gap-2.5" : "gap-2.5")}>
      {/* Pettable cat */}
      <span
        role="button"
        tabIndex={0}
        aria-label="Pet the Orvix cat"
        title="Pet me!"
        onPointerDown={onCatDown}
        onPointerUp={onCatUp}
        onPointerLeave={onCatLeave}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            playMeow();
            flashHappy(650);
            spawnHearts(3);
            bumpPets();
            showBubble("Meow!");
          }
        }}
        className={cn(
          "relative pet-cat inline-flex items-center justify-center text-white outline-none",
          squish && "pet-squish"
        )}
      >
        <CatMark
          happy={happy}
          className={cn("h-auto shrink-0 text-white transition-transform duration-300", compact ? "w-9 md:w-10" : "w-10 md:w-11")}
        />
        {/* Floating hearts */}
        {hearts.map((h) => (
          <span
            key={h.id}
            aria-hidden="true"
            className="pet-heart"
            style={{
              left: `calc(50% + ${h.x}px)`,
              animationDelay: `${h.delay}s`,
              ["--rot" as string]: `${h.rot}deg`,
            }}
          >
            ♥
          </span>
        ))}
        {/* Speech bubble */}
        {bubble && (
          <span key={bubble.id} aria-hidden="true" className="pet-bubble">
            {bubble.text}
          </span>
        )}
      </span>

      {/* ORVIX / ANIORVIX word → home */}
      <Link
        href="/"
        onClick={() => {
          setWiggling(true);
          setTimeout(() => setWiggling(false), 500);
          onNavigate?.();
        }}
        aria-label="Orvix home"
        className={cn(
          "cursor-pointer text-white font-semibold uppercase tracking-[0.26em] text-[14px] md:text-[15px] inline-block",
          wiggling && "pet-word-wiggle"
        )}
      >
        {isAnime ? (
          <>
            <span className="text-[#ffb8d4]">ANI</span>ORVIX
          </>
        ) : (
          "ORVIX"
        )}
      </Link>

      {/* Pet counter easter egg */}
      {pets >= 5 && (
        <span
          className="absolute -bottom-4 left-0 text-[9px] font-bold tracking-widest uppercase text-[#ff85b3]/70"
          aria-hidden="true"
        >
          pets ×{pets}
        </span>
      )}
    </div>
  );
}
