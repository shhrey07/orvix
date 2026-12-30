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

// Pet count lives in memory only, so a page refresh starts a fresh count at 0.
// Both the nav and footer cats share the same live counter.
let sharedPetCount = 0;
const petListeners = new Set<(n: number) => void>();
function bumpSharedPets() {
  sharedPetCount += 1;
  petListeners.forEach((l) => l(sharedPetCount));
}
function subscribePets(listener: (n: number) => void) {
  petListeners.add(listener);
  listener(sharedPetCount);
  return () => {
    petListeners.delete(listener);
  };
}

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

// Three cute, kitten-style "mews": a short chirp, a bright "mew" and a longer
// drawn-out mewl. High pitch + soft timbre make them read as cute, not harsh.
type MeowVariant = "mrp" | "mew" | "mewl";
const MEOW_VARIANTS: Record<MeowVariant, { dur: number; f0: number; peak: number; end: number; rise: number; vol: number }> = {
  mrp: { dur: 0.19, f0: 940, peak: 1300, end: 1080, rise: 0.34, vol: 0.13 },
  mew: { dur: 0.31, f0: 850, peak: 1540, end: 960, rise: 0.4, vol: 0.145 },
  mewl: { dur: 0.5, f0: 790, peak: 1500, end: 880, rise: 0.46, vol: 0.135 },
};

/**
 * A cute kitten "mew": a soft triangle voice (with a gentle octave shimmer) that
 * glides up to a bright peak and settles with a tiny upward flick — the classic
 * endearing "mew?" shape. Two sweeping formant bandpasses give it a vowel-like
 * character, a whisper of breath adds air, and a soft lowpass keeps it sweet
 * instead of buzzy.
 */
function playMeow() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const keys: MeowVariant[] = ["mrp", "mew", "mew", "mewl"];
  const v = MEOW_VARIANTS[keys[Math.floor(Math.random() * keys.length)]];
  const detune = 1 + (Math.random() * 0.1 - 0.05);
  const dur = v.dur * (1 + (Math.random() * 0.08 - 0.04));
  const f0 = v.f0 * detune;
  const peak = v.peak * detune;
  const end = v.end * detune;

  const master = ctx.createGain();
  master.gain.value = 0.85;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5400; // bright but never harsh
  tone.Q.value = 0.4;
  tone.connect(master);
  master.connect(ctx.destination);

  // Amplitude envelope: quick, soft attack; smooth, gentle decay.
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(v.vol, t + 0.025);
  env.gain.setValueAtTime(v.vol, t + dur * 0.5);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  env.connect(tone);

  // Soft triangle voice with the "mew" glide: up to the peak, then a small
  // lift at the very end for that questioning, endearing finish.
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(peak, t + dur * v.rise);
  osc.frequency.exponentialRampToValueAtTime(end, t + dur * 0.86);
  osc.frequency.exponentialRampToValueAtTime(end * 1.07, t + dur);

  // Gentle octave-up shimmer for sweetness.
  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(f0 * 2, t);
  osc2.frequency.exponentialRampToValueAtTime(peak * 2, t + dur * v.rise);
  osc2.frequency.exponentialRampToValueAtTime(end * 2, t + dur);
  const g2 = ctx.createGain();
  g2.gain.value = 0.16;

  // Light vibrato that opens up toward the end.
  const vib = ctx.createOscillator();
  vib.frequency.value = 18;
  const vibGain = ctx.createGain();
  vibGain.gain.setValueAtTime(peak * 0.006, t);
  vibGain.gain.linearRampToValueAtTime(peak * 0.02, t + dur);
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  // Formants: a bright "ee" core (F1) and airy top (F2).
  const mkFormant = (from: number, mid: number, to: number, q: number, mix: number) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.linearRampToValueAtTime(mid, t + dur * v.rise);
    f.frequency.linearRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.value = mix;
    f.connect(g);
    g.connect(env);
    return f;
  };
  const f1 = mkFormant(1050, 1380, 980, 3.2, 0.85);
  const f2 = mkFormant(2700, 3300, 2500, 5, 0.4);
  // A little dry voice so the cute pitch stays clear.
  const dry = ctx.createGain();
  dry.gain.value = 0.3;
  osc.connect(dry);
  dry.connect(env);

  osc.connect(f1);
  osc.connect(f2);
  osc2.connect(g2);
  g2.connect(env);

  // Whispers of breath at the start for airiness.
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(ctx);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "highpass";
  noiseFilter.frequency.value = 2000;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.018, t + 0.04);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.6);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(env);

  osc.start(t);
  osc2.start(t);
  vib.start(t);
  noise.start(t);
  const stopAt = t + dur + 0.06;
  osc.stop(stopAt);
  osc2.stop(stopAt);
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
  const [paws, setPaws] = useState<{ id: number; x: number; y: number; rot: number }[]>([]);
  // Homecoming animation: the cat flies to a cute house, slips inside, then the
  // house vanishes with a "reached home" bubble.
  const [homeStage, setHomeStage] = useState<"idle" | "appear" | "inside" | "gone">("idle");
  const [housePos, setHousePos] = useState<{ x: number; y: number } | null>(null);
  const goingHome = homeStage !== "idle";

  const catRef = useRef<HTMLSpanElement>(null);
  const placeholderRef = useRef<HTMLSpanElement>(null);
  const homeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petting = useRef(false);
  const heartId = useRef(0);
  const pawId = useRef(0);
  const happyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef(false);
  const grabOffset = useRef({ dx: 0, dy: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const downPos = useRef({ x: 0, y: 0 });
  const latestPos = useRef({ x: 0, y: 0 });
  const moveAccum = useRef(0);
  const stepsRef = useRef(0);
  const pawSide = useRef(0);

  useEffect(() => {
    const unsubscribe = subscribePets(setPets);
    return () => {
      unsubscribe();
      if (holdTimer.current) clearTimeout(holdTimer.current);
      if (happyTimer.current) clearTimeout(happyTimer.current);
      if (homeTimer.current) clearTimeout(homeTimer.current);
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

  // Drop a cute paw print where the cat just walked; fades out on its own.
  const spawnPaw = useCallback((x: number, y: number) => {
    const side = (pawSide.current = 1 - pawSide.current); // alternate left/right
    const id = ++pawId.current;
    const paw = { id, x: x + (side ? 10 : -10), y: y + (side ? 6 : -6), rot: Math.random() * 40 - 20 };
    setPaws((prev) => [...prev.slice(-14), paw]);
    setTimeout(() => setPaws((prev) => prev.filter((p) => p.id !== id)), 1400);
  }, []);

  const flashHappy = useCallback((ms = 700) => {
    setHappy(true);
    if (happyTimer.current) clearTimeout(happyTimer.current);
    happyTimer.current = setTimeout(() => setHappy(false), ms);
  }, []);

  const bumpPets = useCallback(() => {
    bumpSharedPets();
  }, []);

  // Keep the floating cat fully on-screen so it can always be grabbed again.
  const clampPos = useCallback((x: number, y: number, w?: number, h?: number) => {
    const cw = w ?? catBox?.w ?? 40;
    const ch = h ?? catBox?.h ?? 20;
    return {
      x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - cw)),
      y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - ch)),
    };
  }, [catBox]);

  const enterDragMode = useCallback(() => {
    const el = catRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // Grab the cat centred under the pointer's *current* position, so it feels
    // picked up wherever the cursor/finger actually is (not where it started).
    const { x, y } = latestPos.current;
    setCatBox({ w: rect.width, h: rect.height });
    grabOffset.current = { dx: rect.width / 2, dy: rect.height / 2 };
    lastPos.current = { x, y };
    moveAccum.current = 0;
    stepsRef.current = 0;
    pawSide.current = 0;
    setDragSteps(0);
    setFloatingPos(clampPos(x - rect.width / 2, y - rect.height / 2, rect.width, rect.height));
    dragRef.current = true;
    setIsFloating(true);
    setDragging(true);
    setHovered(false);
    setSquish(false);
    flashHappy(1200);
    showBubble("Up we go~");
  }, [clampPos, flashHappy, showBubble]);

  // Send the roaming cat home: a cute house appears where it belongs, the cat
  // flies in, slips inside, then the house pops away — "reached home".
  const sendHome = useCallback(() => {
    if (!isFloating || homeStage !== "idle") return;
    const ph = placeholderRef.current;
    const rect = ph?.getBoundingClientRect();
    const target = rect ? { x: rect.left, y: rect.top } : { ...floatingPos };
    if (homeTimer.current) clearTimeout(homeTimer.current);

    setHousePos(target);
    setHomeStage("appear");
    setHovered(false);
    spawnHearts(3);
    playTrill();
    showBubble("Going home~ 🏠");
    // Fly the cat over to the house.
    setFloatingPos(target);

    // Cat reaches the house and slips inside.
    homeTimer.current = setTimeout(() => {
      setHomeStage("inside");
      // House pops away and the cat is back in its footer spot.
      homeTimer.current = setTimeout(() => {
        setIsFloating(false);
        setHomeStage("gone");
        setDragSteps(0);
        flashHappy(1400);
        showBubble("Reached home! 🏠");
        spawnHearts(5);
        homeTimer.current = setTimeout(() => {
          setHomeStage("idle");
          setHousePos(null);
        }, 900);
      }, 620);
    }, 900);
  }, [flashHappy, floatingPos, homeStage, isFloating, showBubble, spawnHearts]);

  // --- Pointer handlers ---
  const onCatDown = useCallback((e: React.PointerEvent<HTMLSpanElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture optional */
    }
    downPos.current = { x: e.clientX, y: e.clientY };
    latestPos.current = { x: e.clientX, y: e.clientY };
    setSquish(true);

    if (draggable) {
      // Tap & hold → pick the cat up and carry it anywhere.
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        enterDragMode();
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
    latestPos.current = { x, y };
    if (!dragRef.current) {
      // Before pickup: on touch/pen, moving means "scroll the page", so cancel
      // the hold. A mouse never scroll-drags, so let the hold finish even if the
      // cursor wiggles — that wiggle used to kill the drag before it started.
      if (holdTimer.current && e.pointerType !== "mouse") {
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

    // Count steps from real pointer travel; leave a paw print per step and play
    // a happy trill every 10th step.
    const dist = Math.hypot(x - lastPos.current.x, y - lastPos.current.y);
    lastPos.current = { x, y };
    moveAccum.current += dist;
    while (moveAccum.current >= STEP_PX) {
      moveAccum.current -= STEP_PX;
      stepsRef.current += 1;
      setDragSteps(stepsRef.current);
      spawnPaw(lastPos.current.x, lastPos.current.y);
      if (stepsRef.current % 10 === 0) {
        playTrill();
        spawnHearts(3);
        flashHappy(900);
        showBubble(`${stepsRef.current} steps! ✨`);
      }
    }
  }, [clampPos, flashHappy, showBubble, spawnHearts, spawnPaw]);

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
          <span
            ref={placeholderRef}
            aria-hidden="true"
            className="inline-block"
            style={{ width: catBox.w, height: catBox.h }}
          />
        )}
        {/* Cute house that appears for the homecoming, hides the cat, then pops away. */}
        {housePos && homeStage !== "idle" && (
          <span
            className={cn(
              "pet-house",
              homeStage === "inside" && "pet-house-in",
              homeStage === "gone" && "pet-house-out"
            )}
            style={{ left: housePos.x, top: housePos.y }}
            aria-hidden="true"
          >
            <span className="pet-house-emoji">🏠</span>
            <span className="pet-house-spark">✨</span>
          </span>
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
                  cursor: dragging ? "grabbing" : goingHome ? "default" : "grab",
                  opacity: homeStage === "inside" ? 0 : 1,
                  transform:
                    homeStage === "inside"
                      ? "scale(0.12) translateY(10px)"
                      : homeStage === "appear"
                        ? "scale(1.06)"
                        : undefined,
                  transition: goingHome
                    ? "left 0.9s cubic-bezier(0.34, 1.4, 0.5, 1), top 0.9s cubic-bezier(0.34, 1.4, 0.5, 1), opacity 0.35s ease, transform 0.45s cubic-bezier(0.34, 1.3, 0.6, 1)"
                    : undefined,
                }
              : { touchAction: "manipulation", cursor: "pointer" }
          }
          className={cn(
            "pet-cat inline-flex items-center justify-center text-white outline-none",
            squish && "pet-squish",
            dragging && "pet-dragging",
            goingHome && "pet-flying"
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
          {/* Send the roaming cat back home (footer cat only) */}
          {draggable && isFloating && !dragging && !goingHome && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                sendHome();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className={cn("pet-home-btn", floatingPos.y < 64 ? "pet-home-btn-below" : "")}
            >
              🏠 Send home
            </button>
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

      {/* Paw-print trail left behind while the cat is carried around */}
      {paws.map((p) => (
        <span
          key={p.id}
          aria-hidden="true"
          className="pet-paw"
          style={{ left: p.x, top: p.y, ["--prot" as string]: `${p.rot}deg` }}
        >
          🐾
        </span>
      ))}
    </div>
  );
}
