"use client";

import { useEffect, useRef, useState } from "react";

// The browser's install prompt event (Chromium). Not in the DOM lib types.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The iOS Safari "Share" glyph (a box with an up arrow) — the button people
// actually have to tap for Add to Home Screen, since iOS has no install API.
function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4" />
      <polyline points="8 8 12 4 16 8" />
      <path d="M6 12H5a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2h-1" />
    </svg>
  );
}

function ArrowGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function DownloadGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export default function InstallButton() {
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const manualRef = useRef<() => string>(() => "");
  const [label, setLabel] = useState("Install the app");
  const [hint, setHint] = useState("");
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || "";
    const nav = navigator as Navigator & { standalone?: boolean; maxTouchPoints?: number };
    // iPhone/iPad, including iPadOS which reports itself as a Mac with touch.
    const isiOS = /iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(ua) && (nav.maxTouchPoints ?? 0) > 1);
    const isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
    const isFirefox = /firefox|fxios/i.test(ua);
    const standalone =
      (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) ||
      nav.standalone === true;

    const manual = () => {
      if (isSafari) return "In Safari on Mac: open File → “Add to Dock” (macOS 14+).";
      if (isFirefox) return "Firefox can’t install web apps on desktop — open SPECTRE in Chrome, Edge or Safari to install, or just use it in the browser.";
      return "Click the install icon in your browser’s address bar, or the ⋮ menu → “Install SPECTRE”.";
    };
    manualRef.current = manual;

    const onBIP = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BeforeInstallPromptEvent;
      setHint("One tap — ready to install.");
    };
    const onInstalled = () => {
      setLabel("Installed ✓");
      setHint("SPECTRE was added to your apps. Opening it now…");
      window.setTimeout(() => { window.location.href = "/dashboard"; }, 1200);
    };
    if (!standalone) {
      window.addEventListener("beforeinstallprompt", onBIP);
      window.addEventListener("appinstalled", onInstalled);
    }

    // Deferred so the initial UI state isn't a synchronous setState in the effect.
    const raf = requestAnimationFrame(() => {
      if (standalone) {
        setInstalled(true);
        setLabel("Already installed ✓");
        setHint("You’re running the installed app.");
      } else if (isiOS) {
        setIsIOS(true);
      } else {
        setHint(manual());
      }
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("beforeinstallprompt", onBIP);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const onClick = async () => {
    if (deferred.current) {
      // Chromium / Android: real one-tap install prompt.
      deferred.current.prompt();
      try {
        const choice = await deferred.current.userChoice;
        if (choice.outcome === "accepted") setLabel("Installing…");
        else setHint("No problem — you can install any time from here.");
      } catch {
        /* user dismissed */
      }
      deferred.current = null;
    } else {
      setHint(manualRef.current());
    }
  };

  // iPhone/iPad: there is no one-tap install (Apple blocks the web install
  // prompt), so the fastest "press it and it works" is to open the web app —
  // it runs instantly in the browser, nothing to download. Add to Home Screen
  // is offered as the optional way to pin an app icon.
  if (isIOS && !installed) {
    return (
      <>
        <a className="dl-btn" href="/dashboard">
          <ArrowGlyph />
          <span>Open SPECTRE</span>
        </a>
        <p className="dl-hint">
          Opens instantly in your browser — nothing to download, the full app, your account.
          iPhone can’t one-tap install a web app, so to keep it as a home-screen icon:
        </p>
        <button type="button" className="dl-btn dl-btn-outline dl-ios-a2hs" onClick={() => setShowSteps((v) => !v)} aria-expanded={showSteps}>
          <ShareGlyph />
          <span>Add to Home Screen</span>
        </button>
        {showSteps && (
          <ol className="dl-ios-steps">
            <li>Tap the <ShareGlyph /> <b>Share</b> button in Safari’s toolbar (bottom of the screen).</li>
            <li>Scroll down and choose <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b> — SPECTRE lands on your home screen and opens full-screen, like an app.</li>
          </ol>
        )}
        <p className="dl-hint dl-ios-note">
          Not in Safari? Open <b>spectre-assets.com</b> in <b>Safari</b> — Add to Home Screen is in its Share menu.
        </p>
      </>
    );
  }

  return (
    <>
      <button type="button" className="dl-btn" onClick={onClick} disabled={installed}>
        <DownloadGlyph />
        <span>{label}</span>
      </button>
      <p className="dl-hint">{hint}</p>
    </>
  );
}
