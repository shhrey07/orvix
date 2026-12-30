"use client";

/**
 * PetCat — the site's cute interactive cat.
 *  - Press/pet the cat  → synthesized "meow" + purr while held, happy eyes,
 *    floating hearts and a speech bubble. Pet count is remembered.
 *  - Press the ORVIX word → wiggles and goes to the home page.
 *  - Footer cat (`draggable`) → hover shows a hint; tap to pet, or tap & hold
 *    to pick the cat up and carry it anywhere on the screen. Real pointer travel
 *    is counted in steps and a happy trill plays every 10th step.
 * All audio is generated with the Web Audio API, so there are no asset files.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CatMark } from "./SplashScreen";
import { cn } from "@/lib/utils";

const PET_COUNT_KEY = "orvix:petCount";

let audioCtx: AudioContext | null = null;
let purrNodes: { osc: OscillatorNode; lfo: OscillatorNode; gain: GainNode; noise: AudioBufferSourceNode } | null = null;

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

// Shared white-noise buffer for the breathy part of the meow.
let noiseBuf: AudioBuffer | null = null;
function getNoise(ctx: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

// Three meow flavours: a short "mrrp", the classic "meow", and a drawn-out
// "meee-ow". Each gets a tiny random pitch/time variation so repeats feel alive.
type MeowVariant = "mrrp" | "meow" | "meeeow";
const MEOW_VARIANTS: Record<MeowVariant, { dur: number; f0: number; peak: number; end: number; rise: number; vol: number }> = {
  mrrp: { dur: 0.2, f0: 540, peak: 680, end: 500, rise: 0.3, vol: 0.2 },
  meow: { dur: 0.46, f0: 560, peak: 1040, end: 400, rise: 0.34, vol: 0.24 },
  meeeow: { dur: 0.74, f0: 600, peak: 1180, end: 350, rise: 0.42, vol: 0.22 },
};

/**
 * A cute, realistic meow built like a tiny voice:
 *   sawtooth glottal source (rich harmonics) → two sweeping formant bandpasses
 *   (the vocal tract) → breath noise → soft amplitude envelope → warm lowpass.
 * The pitch rises to a peak then falls with a growing vibrato "cry", which is
 * what makes it read as a cat rather than a beep.
 */
function playMeow() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const keys: MeowVariant[] = ["mrrp", "meow", "meeeow"];
  const v = MEOW_VARIANTS[keys[Math.floor(Math.random() * keys.length)]];
  const detune = 1 + (Math.random() * 0.12 - 0.06);
  const dur = v.dur * (1 + (Math.random() * 0.1 - 0.05));
  const f0 = v.f0 * detune;
  const peak = v.peak * detune;
  const end = v.end * detune;

  const master = ctx.createGain();
  master.gain.value = 0.8;
  // Warm the harsh edges off the sawtooth.
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3800;
  tone.Q.value = 0.6;
  tone.connect(master);
  master.connect(ctx.destination);

  // Amplitude envelope: soft attack, brief sustain, smooth decay.
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(v.vol, t + 0.035);
  env.gain.setValueAtTime(v.vol, t + dur * 0.55);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  env.connect(tone);

  // Glottal source with the classic rise → hold → fall pitch contour.
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(peak, t + dur * v.rise);
  osc.frequency.exponentialRampToValueAtTime(peak * 0.96, t + dur * (v.rise + 0.12));
  osc.frequency.exponentialRampToValueAtTime(end, t + dur);

  // Vibrato that swells toward the end for the "crying" wobble.
  const vib = ctx.createOscillator();
  vib.frequency.value = 26;
  const vibGain = ctx.createGain();
  vibGain.gain.setValueAtTime(0, t);
  vibGain.gain.linearRampToValueAtTime(peak * 0.014, t + dur * 0.5);
  vibGain.gain.linearRampToValueAtTime(peak * 0.045, t + dur);
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  // Two formants (vocal-tract resonances) that sweep as the mouth opens/closes.
  const mkFormant = (base: number, q: number, mix: number) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(base * 0.9, t);
    f.frequency.exponentialRampToValueAtTime(base * 1.18, t + dur * v.rise);
    f.frequency.exponentialRampToValueAtTime(base * 0.68, t + dur);
    const g = ctx.createGain();
    g.gain.value = mix;
    f.connect(g);
    g.connect(env);
    return f;
  };
  const f1 = mkFormant(760, 5, 0.95); // openness
  const f2 = mkFormant(2150, 7, 0.5); // brightness

  osc.connect(f1);
  osc.connect(f2);

  // Breathy noise layer, strongest at the onset.
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 2500;
  noiseFilter.Q.value = 1.1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.05, t + 0.03);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.5);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(env);

  osc.start(t);
  vib.start(t);
  noise.start(t);
  const stopAt = t + dur + 0.06;
  osc.stop(stopAt);
  vib.stop(stopAt);
  noise.stop(stopAt);
}

/** A low, rolling purr (amplitude-modulated rumble + soft breath), for petting. */
function startPurr() {
  const ctx = getCtx();
  if (!ctx || purrNodes) return;
  const t = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.16, t + 0.15);
  // Gentle warmth so it never sounds like a raw buzz.
  const warm = ctx.createBiquadFilter();
  warm.type = "lowpass";
  warm.frequency.value = 320;
  warm.Q.value = 0.8;
  warm.connect(master);
  master.connect(ctx.destination);

  // Base rumble: low sawtooth.
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = 55;
  const oscGain = ctx.createGain();
  oscGain.gain.value = 0.5;

  // Purr "chug": ~25 Hz amplitude modulation (the signature cat purr rate).
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 25;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.45;
  lfo.connect(lfoGain);
  lfoGain.connect(oscGain.gain);

  // Soft breath layer under the rumble.
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "lowpass";
  noiseFilter.frequency.value = 240;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.12;

  osc.connect(oscGain);
  oscGain.connect(warm);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(warm);

  osc.start(t);
  lfo.start(t);
  noise.start(t);
  purrNodes = { osc, lfo, gain: master, noise };
}

function stopPurr() {
  if (!purrNodes || !audioCtx) return;
  const { osc, lfo, gain, noise } = purrNodes;
  purrNodes = null;
  const now = audioCtx.currentTime;
  try {
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.stop(now + 0.3);
    lfo.stop(now + 0.3);
    noise.stop(now + 0.3);
  } catch {
    /* already stopped */
  }
}

/**
 * A happy rising "trill/chirp" — the sound cats make when pleased. Played as a
 * reward every 10 steps while the user drags the cat around the screen.
 */
function playTrill() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  const base = 680 + Math.random() * 120;

  // Bright sine that climbs, wrapped in a fast trill vibrato ("brrrrip").
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.34);
  const vib = ctx.createOscillator();
  vib.frequency.value = 30;
  const vibGain = ctx.createGain();
  vibGain.gain.value = 55;
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  // Soft octave-up shimmer for sweetness.
  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(base * 2, t);
  osc2.frequency.exponentialRampToValueAtTime(base * 3.6, t + 0.34);
  const g2 = ctx.createGain();
  g2.gain.value = 0.28;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.2, t + 0.05);
  env.gain.setValueAtTime(0.2, t + 0.24);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);

  osc.connect(env);
  osc2.connect(g2);
  g2.connect(env);
  env.connect(master);

  osc.start(t);
  vib.start(t);
  osc2.start(t);
  const stop = t + 0.45;
  osc.stop(stop);
  vib.stop(stop);
  osc2.stop(stop);
}

type Heart = { id: number; x: number; rot: number; delay: number };

const MEOWS = ["Meow!", "Mrrp~", "Nyaa!", "Meooow~", "Purr~"];

/** Hold duration (ms) that switches a tap into "drag the cat" mode. */
const HOLD_TO_DRAG_MS = 350;
/** Pixels of pointer travel that count as one "step". */
const STEP_PX = 48;

export function PetCatLogo({
  isAnime = false,
  compact = false,
  draggable = false,
  onNavigate,
}: {
  isAnime?: boolean;
  compact?: boolean;
  /** Footer cat only: tap & hold lets you carry the cat anywhere on screen. */
  draggable?: boolean;
  onNavigate?: () => void;
}) {
  const [happy, setHappy] = useState(false);
  const [squish, setSquish] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [bubble, setBubble] = useState<{ id: number; text: string } | null>(null);
  const [pets, setPets] = useState(0);
  const [wiggling, setWiggling] = useState(false);
  const [hovered, setHovered] = useState(false);
  // Drag state (footer cat): the cat becomes a fixed-position free-roamer.
  const [isFloating, setIsFloating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragSteps, setDragSteps] = useState(0);
  const [floatingPos, setFloatingPos] = useState({ x: 0, y: 0 });
  const [catBox, setCatBox] = useState<{ w: number; h: number } | null>(null);

  const catRef = useRef<HTMLSpanElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petting = useRef(false);
  const heartId = useRef(0);
  const happyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef(false);
  const grabOffset = useRef({ dx: 0, dy: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const downPos = useRef({ x: 0, y: 0 });
  const moveAccum = useRef(0);
  const stepsRef = useRef(0);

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
    setTimeout(() => setBubble((b) => (b && b.id === id ? null : b)), 1200);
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

  // Keep the floating cat fully on-screen so it can always be grabbed again.
  const clampPos = useCallback((x: number, y: number) => {
    const w = catBox?.w ?? 40;
    const h = catBox?.h ?? 20;
    return {
      x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - w)),
      y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - h)),
    };
  }, [catBox]);

  const enterDragMode = useCallback((x: number, y: number) => {
    const el = catRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCatBox({ w: rect.width, h: rect.height });
    grabOffset.current = { dx: x - rect.left, dy: y - rect.top };
    lastPos.current = { x, y };
    moveAccum.current = 0;
    stepsRef.current = 0;
    setDragSteps(0);
    setFloatingPos({ x: rect.left, y: rect.top });
    dragRef.current = true;
    setIsFloating(true);
    setDragging(true);
    setHovered(false);
    setSquish(false);
    flashHappy(1200);
    showBubble("Up we go~");
  }, [flashHappy, showBubble]);

  // --- Pointer handlers ---
  const onCatDown = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture optional */
    }
    downPos.current = { x: e.clientX, y: e.clientY };
    setSquish(true);
    const px = e.clientX;
    const py = e.clientY;

    if (draggable) {
      // Tap & hold → pick the cat up and carry it anywhere.
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        enterDragMode(px, py);
      }, HOLD_TO_DRAG_MS);
    } else {
      // Nav cat: hold → purr.
      petting.current = false;
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        petting.current = true;
        startPurr();
        flashHappy(4000);
        spawnHearts(2);
        showBubble("Purrr~");
      }, 320);
    }
  }, [draggable, enterDragMode, flashHappy, showBubble, spawnHearts]);

  const onCatMove = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    const x = e.clientX;
    const y = e.clientY;
    if (!dragRef.current) {
      // Moved too soon → this is a tap/scroll, cancel the hold-to-drag timer.
      if (holdTimer.current) {
        const dist = Math.hypot(x - downPos.current.x, y - downPos.current.y);
        if (dist > 12) {
          clearTimeout(holdTimer.current);
          holdTimer.current = null;
        }
      }
      return;
    }
    e.preventDefault();
    const next = clampPos(x - grabOffset.current.dx, y - grabOffset.current.dy);
    setFloatingPos(next);

    // Count steps from real pointer travel; reward every 10th step.
    const dist = Math.hypot(x - lastPos.current.x, y - lastPos.current.y);
    lastPos.current = { x, y };
    moveAccum.current += dist;
    while (moveAccum.current >= STEP_PX) {
      moveAccum.current -= STEP_PX;
      stepsRef.current += 1;
      setDragSteps(stepsRef.current);
      if (stepsRef.current % 10 === 0) {
        playTrill();
        spawnHearts(3);
        flashHappy(900);
        showBubble(`${stepsRef.current} steps! ✨`);
      }
    }
  }, [clampPos, flashHappy, showBubble, spawnHearts]);

  const onCatUp = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* optional */
    }
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    setSquish(false);

    if (dragRef.current) {
      // Drop the cat where it is; it keeps roaming from there.
      dragRef.current = false;
      setDragging(false);
      const total = stepsRef.current;
      bumpPets();
      if (total >= 10) showBubble(`${total} steps, good job! 🐾`);
      else if (total > 0) showBubble(`${total} steps`);
      return;
    }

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
  }, [bumpPets, flashHappy, pets, showBubble, spawnHearts]);

  const onCatLeave = useCallback(() => {
    setHovered(false);
    if (dragRef.current) return; // pointer capture keeps the drag alive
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
      {/* Pettable cat (footer copy is also draggable) */}
      <span className="relative inline-flex items-center justify-center align-middle">
        {/* Reserve the cat's footprint while it roams elsewhere on screen. */}
        {isFloating && catBox && (
          <span aria-hidden="true" className="inline-block" style={{ width: catBox.w, height: catBox.h }} />
        )}
        <span
          ref={catRef}
          role="button"
          tabIndex={0}
          aria-label={draggable ? "Pet the Orvix cat, or tap and hold to move it" : "Pet the Orvix cat"}
          title={draggable ? "Click to pet · Tap & hold to move" : "Pet me!"}
          onPointerDown={onCatDown}
          onPointerMove={onCatMove}
          onPointerUp={onCatUp}
          onPointerCancel={onCatUp}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={onCatLeave}
          onContextMenu={(e) => e.preventDefault()}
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
          style={
            isFloating
              ? {
                  position: "fixed",
                  left: floatingPos.x,
                  top: floatingPos.y,
                  zIndex: 70,
                  touchAction: dragging ? "none" : "manipulation",
                  cursor: dragging ? "grabbing" : "grab",
                }
              : { touchAction: "manipulation", cursor: "pointer" }
          }
          className={cn(
            "pet-cat inline-flex items-center justify-center text-white outline-none",
            squish && "pet-squish",
            dragging && "pet-dragging"
          )}
        >
          <CatMark
            happy={happy || dragging}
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
          {/* Hover hint (footer cat only) */}
          {draggable && hovered && !dragging && (
            <span className="pet-hint" role="tooltip">
              Click to pet · Tap & hold to move the cat anywhere on the screen
            </span>
          )}
          {/* Live step counter while dragging */}
          {dragging && (
            <span className="pet-steps" aria-hidden="true">
              {dragSteps} {dragSteps === 1 ? "step" : "steps"} 🐾
            </span>
          )}
        </span>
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
      {pets >= 5 && !isFloating && (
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
