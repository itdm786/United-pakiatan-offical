"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { isTypeSoundEnabled, setTypeSoundEnabled } from "@/lib/typeSound";

export interface HeroWord {
  word: string;
  image: string;
}

interface HeroMotionProps {
  heading: string;
  words: HeroWord[];
  eyebrow: string;
  description: string;
  button?: React.ReactNode;
}

/** Urdu slogans: each rotating group noun + the static tail "power give". */
const URDU_TAIL = "طاقت دو.";
const URDU_WORDS: Record<string, string> = {
  "People.": "عوام کو",
  "Workers.": "مزدوروں کو",
  "Nation.": "قوم کو",
  "Youth.": "نوجوانوں کو",
  "Farmers.": "کسانوں کو",
};

/** Short mechanical "tk" produced locally with the Web Audio API (no audio file). */
function typeClick(ctx: AudioContext | null) {
  if (!ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(1180 + Math.random() * 220, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.028, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

export function HeroMotion({ heading, words, eyebrow, description, button }: HeroMotionProps) {
  const { isUrdu } = useLanguage();
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(words[0]?.word ?? "");
  const [deleting, setDeleting] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [reduced, setReduced] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(soundOn);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  // Keep the visitor's mute choice consistent across the whole site.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!isTypeSoundEnabled()) setSoundOn(false);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Localised rotating words; the image stays tied to the English key.
  const items = useMemo(
    () =>
      words.map((word) => ({
        key: word.word,
        image: word.image,
        text: isUrdu ? (URDU_WORDS[word.word] ?? word.word) : word.word,
      })),
    [words, isUrdu]
  );

  // Browsers only allow sound after a user gesture.
  useEffect(() => {
    const unlock = () => {
      try {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioRef.current && Ctor) audioRef.current = new Ctor();
        void audioRef.current?.resume();
        setUnlocked(true);
      } catch {
        setUnlocked(false);
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    // Read after mount so server and client markup agree.
    const frame = requestAnimationFrame(() => setReduced(mq.matches));
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      mq.removeEventListener("change", onChange);
      void audioRef.current?.close();
    };
  }, []);

  // Restart the typing when the language changes so Urdu words appear cleanly.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const frame = requestAnimationFrame(() => {
      setIndex(0);
      setTyped("");
      setDeleting(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [isUrdu]);

  const playClick = useCallback(() => {
    if (soundRef.current && unlocked) typeClick(audioRef.current);
  }, [unlocked]);

  useEffect(() => {
    if (reduced || items.length < 2) return;
    const target = items[index]?.text ?? "";
    const done = !deleting && typed === target;
    const empty = deleting && typed === "";

    let delay: number;
    let next: () => void;

    if (done) {
      delay = 2100;
      next = () => setDeleting(true);
    } else if (empty) {
      delay = 260;
      next = () => {
        const nextIndex = (index + 1) % items.length;
        setIndex(nextIndex);
        setDeleting(false);
      };
    } else if (deleting) {
      delay = 45;
      next = () => setTyped((value) => value.slice(0, -1));
    } else {
      delay = isUrdu ? 85 : 105;
      next = () => {
        setTyped(target.slice(0, typed.length + 1));
        playClick();
      };
    }

    const timer = setTimeout(next, delay);
    return () => clearTimeout(timer);
  }, [typed, deleting, index, items, reduced, playClick, isUrdu]);

  // Reduced motion: keep the exact wording and a single background.
  const shownItems = reduced || items.length < 2 ? items.slice(0, 1) : items;
  const shownTyped = reduced ? items[0]?.text ?? "" : typed;
  const activeIndex = reduced ? 0 : index;

  return (
    <>
      {/* Backgrounds cross-fade with the word being typed */}
      <div className="absolute inset-0" data-testid="hero-backgrounds">
        {shownItems.map((item, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={item.key}
            src={item.image}
            alt=""
            aria-hidden="true"
            loading={i === 0 ? "eager" : "lazy"}
            className={`hero-bg absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-[900ms] ${
              i === activeIndex ? "opacity-100" : "opacity-0"
            }`}
            data-word={item.key}
            data-active={i === activeIndex ? "true" : "false"}
          />
        ))}
      </div>

      {/* Layered cinematic black scrim with a restrained red horizon glow */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(102deg, color-mix(in srgb, var(--c-ink-deep) 88%, transparent) 0%, color-mix(in srgb, var(--c-ink) 68%, transparent) 48%, color-mix(in srgb, var(--c-brand) 26%, transparent) 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, color-mix(in srgb, var(--c-ink-deep) 82%, transparent) 0%, color-mix(in srgb, var(--c-ink-deep) 8%, transparent) 45%, color-mix(in srgb, var(--c-ink-deep) 42%, transparent) 100%)",
        }}
      />
      <div className="hidden lg:block absolute inset-y-0 left-12 w-px bg-white/10 pointer-events-none" />
      <div className="hidden lg:block absolute inset-y-0 right-12 w-px bg-white/10 pointer-events-none" />

      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-36 pb-20 lg:pt-28 lg:pb-24">
        <div className="max-w-3xl hero-animate-in">
          <div className="eyebrow-rule-light mb-6">{eyebrow}</div>
          {/* The headline is rendered per language, so the DOM walker must not touch it. */}
          <h1
            data-no-translate
            className="font-display text-5xl sm:text-7xl lg:text-[5.75rem] font-semibold leading-[0.98] tracking-[-0.015em] text-white"
          >
            {isUrdu ? (
              // RTL: the rotating group noun is read first, then "power give".
              <>
                <span
                  data-testid="hero-word"
                  data-word={items[activeIndex]?.key ?? ""}
                  className="hero-accent-word text-[var(--c-accent2-light)] font-normal block sm:inline"
                >
                  {shownTyped}
                  <span className="hero-caret" aria-hidden="true" />
                </span>
                <span className="font-normal"> {URDU_TAIL}</span>
              </>
            ) : (
              <>
                {heading}{" "}
                <span
                  data-testid="hero-word"
                  data-word={items[activeIndex]?.key ?? ""}
                  className="hero-accent-word italic text-[var(--c-accent2-light)] font-normal block sm:inline"
                >
                  {shownTyped}
                  <span className="hero-caret" aria-hidden="true" />
                </span>
              </>
            )}
          </h1>
          <p className="mt-7 text-base sm:text-lg lg:text-xl text-white/85 leading-relaxed max-w-xl font-normal">
            {description}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            {button}
            <button
              type="button"
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setTypeSoundEnabled(next);
              }}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Turn typing sound off" : "Turn typing sound on"}
              title={soundOn ? "Typing sound on" : "Typing sound off"}
              data-testid="hero-sound-toggle"
              className="inline-flex items-center justify-center w-11 h-11 border border-white/30 text-white/85 hover:text-white hover:border-white/60 transition-colors"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-white/15">
        <div className="h-[2px] w-40 bg-[var(--c-brand)] -mt-px" />
      </div>
    </>
  );
}
