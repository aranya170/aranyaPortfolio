import React, { useCallback, useEffect, useRef, useState } from "react";
import "../styles/EasterEggs.css";

// The egg hunt is a guided trail through the page, top to bottom. Each find reveals the
// next clue, the current target gently pulses (CSS keyed off <html data-egg-step>), and
// the footer always shows the clue. Parts of the site report finds with foundEgg(id, msg).
export const EGG_TRAIL = [
  {
    id: "logo",
    where: "top left",
    clue: 'Click the "A." logo in the top-left corner three times.',
  },
  {
    id: "duck",
    where: "robot cell",
    clue: "In the robot cell up top, click the camera hanging from the gantry (the blinking one) three times.",
  },
  {
    id: "photo",
    where: "About",
    clue: "Scroll to About and click my photo three times.",
  },
  {
    id: "quit",
    where: "Timeline",
    clue: "The timeline is a git log. Get out of it: press q, or tap (END) at the bottom.",
  },
  {
    id: "python",
    where: "Tech Stack",
    clue: "Last one: in Tech Stack, click the Python tile three times.",
  },
];
const TOTAL = EGG_TRAIL.length;
const STORAGE_KEY = "portfolio_egg_progress";
const INTRO_KEY = "portfolio_egg_intro_seen";
const EGG_EVENT = "portfolio:egg";
const PROGRESS_EVENT = "portfolio:egg-progress";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // Private mode: the hunt still works, it just isn't remembered
    }
  },
};

export const readProgress = () => {
  const n = parseInt(storage.get(STORAGE_KEY) || "0", 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), TOTAL) : 0;
};

const writeProgress = (n) => {
  storage.set(STORAGE_KEY, String(n));
  document.documentElement.dataset.eggStep = EGG_TRAIL[n]?.id || "done";
  window.dispatchEvent(new Event(PROGRESS_EVENT));
};

export function foundEgg(id, message) {
  window.dispatchEvent(new CustomEvent(EGG_EVENT, { detail: { id, message } }));
}

// Live progress for the footer
export function useEggProgress() {
  const [progress, setProgress] = useState(readProgress);
  useEffect(() => {
    const onProgress = () => setProgress(readProgress());
    window.addEventListener(PROGRESS_EVENT, onProgress);
    return () => window.removeEventListener(PROGRESS_EVENT, onProgress);
  }, []);
  return progress;
}

const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export default function EasterEggs() {
  const [toast, setToast] = useState(null);
  const hideTimer = useRef(null);

  const show = useCallback((text, sub, duration = 7000) => {
    clearTimeout(hideTimer.current);
    setToast({ text, sub, key: Date.now() });
    hideTimer.current = setTimeout(() => setToast(null), duration);
  }, []);

  // Mark the current target so CSS (and the 3D scene) can make it pulse
  useEffect(() => {
    document.documentElement.dataset.eggStep = EGG_TRAIL[readProgress()]?.id || "done";
  }, []);

  // First visit: introduce the hunt and hand out clue 1
  useEffect(() => {
    if (storage.get(INTRO_KEY) || readProgress() > 0) return undefined;
    const timer = setTimeout(() => {
      storage.set(INTRO_KEY, "1");
      show(`Psst: there are ${TOTAL} easter eggs here, in order. ${EGG_TRAIL[0].clue}`, `Egg hunt · 0/${TOTAL}`, 9000);
    }, 4500);
    return () => clearTimeout(timer);
  }, [show]);

  // Finds: only the current step counts, so the trail stays in order
  useEffect(() => {
    const onEgg = (e) => {
      const { id, message } = e.detail || {};
      const step = EGG_TRAIL.findIndex((s) => s.id === id);
      if (step === -1) return;
      const progress = readProgress();

      if (step < progress) {
        show(message, `Already found · ${progress}/${TOTAL}`, 4000);
        return;
      }
      if (step > progress) {
        show("Nice instinct, but that one comes later.", `Current clue: ${EGG_TRAIL[progress].clue}`, 7000);
        return;
      }

      const next = progress + 1;
      writeProgress(next);
      if (next === TOTAL) {
        window.dispatchEvent(new Event("portfolio:konami")); // the robot arm does a victory dance
        show(`${message} That's all ${TOTAL}! You're officially on the QA team. (The robot arm up top is celebrating.)`, `Egg hunt complete · ${TOTAL}/${TOTAL} 🏆`, 10000);
      } else {
        show(message, `Egg ${next}/${TOTAL} · Next: ${EGG_TRAIL[next].clue}`, 9000);
      }
    };
    window.addEventListener(EGG_EVENT, onEgg);
    return () => window.removeEventListener(EGG_EVENT, onEgg);
  }, [show]);

  // Bonus secrets for keyboard people (not part of the counted trail)
  useEffect(() => {
    let konamiStep = 0;
    let typed = "";
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konamiStep = key === KONAMI[konamiStep] ? konamiStep + 1 : key === KONAMI[0] ? 1 : 0;
      if (konamiStep === KONAMI.length) {
        konamiStep = 0;
        window.dispatchEvent(new Event("portfolio:konami"));
        show("+30 lives. The robot arm is thrilled. Unfortunately, this is a portfolio.", "Bonus secret", 5000);
      }
      if (key.length === 1) {
        typed = (typed + key).slice(-4);
        if (typed === "sudo") {
          typed = "";
          show("aranya is not in the sudoers file. This incident will be reported.", "Bonus secret", 5000);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  // A note for anyone who opens DevTools
  useEffect(() => {
    if (window.__portfolioGreeted) return;
    window.__portfolioGreeted = true;
    // eslint-disable-next-line no-console
    console.log(
      "%cHey, you opened DevTools. 👋%c\nWe should probably talk: aranya.akd@gmail.com\n(Psst: try the Konami code.)",
      "font: 600 15px system-ui; color: #34d399",
      "font: 13px system-ui; color: #8a9a94"
    );
  }, []);

  if (!toast) return null;
  return (
    <div className="egg-toast" key={toast.key} role="status" aria-live="polite">
      <span className="egg-toast-dot" aria-hidden="true" />
      <div>
        <p className="egg-toast-text">{toast.text}</p>
        {toast.sub && <p className="egg-toast-sub">{toast.sub}</p>}
      </div>
      <button type="button" className="egg-toast-close" onClick={() => setToast(null)} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}

// Footer line: progress plus the current clue, always visible
export function EggCounter() {
  const progress = useEggProgress();
  const done = progress >= TOTAL;

  return (
    <div className="egg-counter">
      <p className="egg-counter-status">
        🥚 Easter egg hunt: {progress}/{TOTAL}
        {done ? " · complete 🏆" : ""}
      </p>
      {!done && <p className="egg-counter-hint">Clue {progress + 1}: {EGG_TRAIL[progress].clue}</p>}
      {done && (
        <button type="button" className="egg-counter-button" onClick={() => writeProgress(0)}>
          play again
        </button>
      )}
    </div>
  );
}
