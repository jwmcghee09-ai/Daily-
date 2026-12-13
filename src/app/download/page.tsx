import Link from "next/link";
import DownloadButtons from "./download-buttons";
import InstallButton from "./install-button";

export const metadata = {
  title: "Get the SPECTRE app",
  description:
    "Install SPECTRE from your browser in one click — no app store, no security warnings. Works on "
    + "Mac, Windows, iPhone and Android. Native desktop installers also available.",
};

const CSS = `
.dl-page{--bg:#ffffff;--card:#ffffff;--border:#e6e7ea;--text:#17181c;--muted:#5f636b;--primary:#f52e14;
  min-height:100vh;background:var(--bg);color:var(--text);font-family:var(--font-geist-sans),"DM Sans",sans-serif;
  display:flex;flex-direction:column;align-items:center;padding:30px 20px 80px;position:relative;overflow-x:clip}
.dl-page::before{content:"";position:absolute;inset:0 0 auto;height:420px;pointer-events:none;
  background:radial-gradient(ellipse 60% 55% at 50% 0%,rgba(245,46,20,.06),transparent 70%)}
.dl-top{width:100%;max-width:960px;display:flex;position:relative;z-index:2;margin-bottom:28px}
.dl-topback{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:500;color:var(--muted);text-decoration:none;transition:color .15s}
.dl-topback:hover{color:var(--text)}
.dl-topback svg{width:16px;height:16px;flex:none}
.dl-inner{position:relative;width:100%;max-width:680px;text-align:center}
.dl-icon{width:96px;height:96px;border-radius:22px;display:block;margin:30px auto 26px;box-shadow:0 20px 50px -24px rgba(20,20,30,.38)}
.dl-kicker{font-family:var(--font-geist-mono),monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.dl-title{font-family:var(--font-space-grotesk),"Space Grotesk",sans-serif;font-size:clamp(36px,6.2vw,58px);font-weight:700;line-height:1.05;margin:14px 0 16px;letter-spacing:-.015em}
.dl-title span{color:var(--primary)}
.dl-sub{font-size:16px;line-height:1.7;color:var(--muted);max-width:520px;margin:0 auto 34px}
.dl-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:0 26px;height:56px;border-radius:11px;font-size:16px;font-weight:600;
  text-decoration:none;border:1px solid transparent;background:var(--text);color:#fff;cursor:pointer;transition:opacity .15s,transform .15s;box-shadow:0 16px 36px -18px rgba(20,20,30,.5)}
.dl-btn:hover{opacity:.92;transform:translateY(-1px)}
.dl-btn svg{width:20px;height:20px;flex:none}
.dl-hint{margin-top:16px;font-size:13.5px;line-height:1.6;color:var(--muted)}
.dl-hint b{color:var(--text);font-weight:600}
.dl-hint code{font-family:var(--font-geist-mono),monospace;background:#f4f5f7;border:1px solid var(--border);border-radius:5px;padding:1px 6px;font-size:12px}
.dl-note{margin-top:40px;padding-top:26px;border-top:1px solid var(--border);display:grid;gap:12px;text-align:left}
.dl-note-row{display:flex;gap:12px;font-size:13.5px;line-height:1.6;color:var(--muted)}
.dl-note-row b{color:var(--text);font-weight:600}
.dl-note-row svg{width:17px;height:17px;flex:none;color:var(--primary);margin-top:2px}
.dl-back{margin-top:34px;font-family:var(--font-geist-mono),monospace;font-size:12px;color:var(--muted);text-decoration:none;display:inline-block}
.dl-back:hover{color:var(--primary)}
.dl-cta{display:flex;flex-direction:column;align-items:center}
.dl-alts{margin-top:15px;display:flex;align-items:center;gap:10px;font-size:13px;color:var(--muted);flex-wrap:wrap;justify-content:center}
.dl-alts a{color:var(--muted);text-decoration:none;border-bottom:1px solid var(--border);padding-bottom:1px}
.dl-alts a:hover{color:var(--text)}
.dl-firstrun{margin-top:18px;font-size:13px;line-height:1.65;color:var(--muted);max-width:470px}
.dl-firstrun b{color:var(--text);font-weight:600}
.dl-webapp{margin-top:24px;font-size:13px;color:var(--muted)}
.dl-webapp summary{cursor:pointer;color:var(--muted);list-style:none;font-family:var(--font-geist-mono),monospace;font-size:12px;letter-spacing:.03em}
.dl-webapp summary::-webkit-details-marker{display:none}
.dl-webapp summary:hover{color:var(--text)}
.dl-webapp-body{margin-top:18px}
.dl-btn-outline{background:transparent;color:var(--text);border-color:var(--border);box-shadow:none}
.dl-btn-outline:hover{border-color:var(--text);transform:translateY(-1px)}
.dl-reassure{margin-top:14px;font-size:13.5px;line-height:1.6;color:var(--muted);max-width:440px;margin-left:auto;margin-right:auto}
.dl-reassure b{color:var(--text);font-weight:600}
.dl-native{margin-top:30px;font-size:13px;color:var(--muted)}
.dl-native summary{cursor:pointer;color:var(--muted);list-style:none;font-size:13px;font-weight:500;transition:color .15s}
.dl-native summary::-webkit-details-marker{display:none}
.dl-native summary:hover{color:var(--text)}
.dl-native-body{margin-top:22px}
.dl-ios-steps{margin:16px auto 0;max-width:430px;text-align:left;display:grid;gap:13px;padding:18px 20px;border:1px solid var(--border);border-radius:12px;background:#fafafb;counter-reset:step;list-style:none}
.dl-ios-steps li{position:relative;padding-left:36px;font-size:14px;line-height:1.55;color:var(--muted)}
.dl-ios-steps li b{color:var(--text);font-weight:600}
.dl-ios-steps li::before{counter-increment:step;content:counter(step);position:absolute;left:0;top:-1px;width:23px;height:23px;border-radius:50%;background:var(--text);color:#fff;font-size:12px;font-weight:600;display:grid;place-items:center}
.dl-ios-steps svg{width:15px;height:15px;vertical-align:-3px;color:var(--text)}
.dl-ios-note{opacity:.9}
.dl-ios-a2hs{margin-top:14px;height:50px;font-size:15px}
@media (max-width:520px){.dl-btn{width:100%}}
`;

function Dot() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
}

export default function DownloadPage() {
  return (
    <main className="dl-page">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="dl-top">
        <Link className="dl-topback" href="/dashboard">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Back to dashboard
        </Link>
      </div>
      <div className="dl-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/spectre-app-icon.png" alt="SPECTRE app icon" className="dl-icon" width={96} height={96} />
        <div className="dl-kicker">The SPECTRE app</div>
        <h1 className="dl-title">Get <span>SPECTRE</span>.</h1>
        <p className="dl-sub">
          The easiest way: install straight from your browser — no app store. Your whole
          portfolio-intelligence workspace in its own window, on your dock, taskbar or home screen —
          same account, same everything.
        </p>

        <div className="dl-cta">
          <InstallButton />
          <p className="dl-reassure">
            Installs from your browser — <b>no app store, no security warnings</b>. Works on macOS,
            Windows, iPhone and Android.
          </p>
        </div>

        <details className="dl-native">
          <summary>Prefer a native desktop app? Download for Mac or Windows</summary>
          <div className="dl-native-body">
            <DownloadButtons nativeOnly />
          </div>
        </details>

        <div className="dl-note">
          <div className="dl-note-row"><Dot /><span><b>It runs like a real app.</b> Its own window, your dock/taskbar icon, full-screen — no browser tabs or address bar.</span></div>
          <div className="dl-note-row"><Dot /><span><b>Nothing to re-import.</b> Sign in once and your holdings, risk, research and AI analyst are all there.</span></div>
          <div className="dl-note-row"><Dot /><span><b>Works everywhere.</b> macOS, Windows, iPhone and Android — installed from your browser, no app store, no setup.</span></div>
        </div>

        <Link className="dl-back" href="/dashboard">Prefer the browser? Open SPECTRE in your browser &rsaquo;</Link>
      </div>
    </main>
  );
}
