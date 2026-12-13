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

// Small vector icon for the "Add to Home Screen" row (square with a +).
function PlusSquare() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  );
}

// The Safari "page menu" button (three lines) — on current iOS this is where
// Share / Add to Home Screen live.
function MenuGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

// A generic rounded-square glyph for the other share-sheet rows.
function RowSquare() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" />
    </svg>
  );
}

/*
 * A looping, all-vector walkthrough of the iOS Add-to-Home-Screen gesture:
 * the Share button pulses, the share sheet rises, its list scrolls down to the
 * highlighted "Add to Home Screen" row. Crisp at any pixel density (SVG + CSS).
 */
function A2HSVisual() {
  return (
    <div className="a2hs-demo" role="img" aria-label="Walkthrough: tap Share in Safari, scroll down, then tap Add to Home Screen">
      <div className="a2hs-phone">
        <div className="a2hs-notch" aria-hidden="true" />
        <div className="a2hs-screen">
          <div className="a2hs-page"><span /><span /><span /><span /><span /><span /></div>
          <div className="a2hs-sheet">
            <div className="a2hs-grab" />
            <div className="a2hs-sheethead"><b>SPECTRE</b><small>spectre-assets.com</small></div>
            <div className="a2hs-apps"><i /><i /><i /><i /></div>
            <div className="a2hs-listclip">
              <div className="a2hs-list">
                <div className="a2hs-row"><RowSquare />Copy</div>
                <div className="a2hs-row"><RowSquare />Add to Reading List</div>
                <div className="a2hs-row"><RowSquare />Add Bookmark</div>
                <div className="a2hs-row a2hs-target"><PlusSquare />Add to Home Screen</div>
                <div className="a2hs-row"><RowSquare />Find on Page</div>
                <div className="a2hs-row"><RowSquare />Markup</div>
              </div>
            </div>
          </div>
          <div className="a2hs-toolbar">
            <span className="a2hs-tb">&#8249;</span>
            <span className="a2hs-tb">&#8250;</span>
            <span className="a2hs-sharebtn"><MenuGlyph /><span className="a2hs-ring" /></span>
            <span className="a2hs-tb a2hs-tb-addr">spectre-assets.com</span>
            <span className="a2hs-tb">&#8862;</span>
          </div>
        </div>
      </div>
      <div className="a2hs-captions" aria-hidden="true">
        <span className="a2hs-cap a2hs-cap1">Tap the <b>menu</b></span>
        <span className="a2hs-cap a2hs-cap2">Scroll down</span>
        <span className="a2hs-cap a2hs-cap3"><b>Add to Home Screen</b></span>
      </div>
    </div>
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
      if (isSafari) return "In Safari on Mac: File → “Add to Dock”.";
      if (isFirefox) return "Open SPECTRE in Chrome, Edge or Safari to install — or just use it right here.";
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
        <button type="button" className="dl-btn dl-btn-outline dl-ios-a2hs" onClick={() => setShowSteps((v) => !v)} aria-expanded={showSteps}>
          <ShareGlyph />
          <span>Add to Home Screen</span>
        </button>
        {showSteps && (
          <>
            <A2HSVisual />
            <ol className="dl-ios-steps">
              <li>Tap the <MenuGlyph /> <b>menu</b> button in Safari’s bar (on some iPhones it’s the <ShareGlyph /> <b>Share</b> button).</li>
              <li>Scroll down and choose <b>Add to Home Screen</b>.</li>
              <li>Tap <b>Add</b>.</li>
            </ol>
          </>
        )}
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
