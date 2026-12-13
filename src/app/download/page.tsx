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
.dl-ios-a2hs{margin-top:14px;height:50px;font-size:15px}
/* Animated, all-vector walkthrough of the iOS Add-to-Home-Screen gesture. */
.a2hs-demo{margin:18px auto 2px;display:flex;flex-direction:column;align-items:center;gap:12px}
.a2hs-phone{position:relative;width:228px;height:446px;border-radius:34px;background:#0d0d10;border:2px solid #d7d7dd;box-shadow:0 22px 50px -24px rgba(20,20,30,.5);overflow:hidden}
.a2hs-notch{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:82px;height:19px;background:#0d0d10;border-radius:0 0 13px 13px;z-index:6}
.a2hs-screen{position:absolute;inset:6px;border-radius:28px;background:#fff;overflow:hidden}
.a2hs-addr{position:absolute;top:0;left:0;right:0;height:38px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;color:#55555f;background:#ececf0;border-bottom:1px solid #dcdce2;z-index:2}
.a2hs-lock{width:8px;height:8px;border:1.5px solid #9a9aa2;border-radius:2px}
.a2hs-page{position:absolute;top:8px;left:0;right:0;bottom:42px;padding:16px;display:flex;flex-direction:column;gap:10px}
.a2hs-page span{height:10px;border-radius:5px;background:#ededf1}
.a2hs-page span:nth-child(1){width:66%;height:18px;background:#e0e0e6}
.a2hs-page span:nth-child(5){width:55%}
.a2hs-page span:nth-child(6){width:82%}
.a2hs-toolbar{position:absolute;left:0;right:0;bottom:0;height:42px;display:flex;align-items:center;justify-content:space-around;background:#ececf0;border-top:1px solid #dcdce2;color:#6a6a72;font-size:17px;z-index:4}
.a2hs-tb{opacity:.6}
.a2hs-tb-addr{opacity:1;font-size:9px;background:#fff;border:1px solid #dcdce2;border-radius:11px;padding:4px 9px;color:#55555f;max-width:98px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.a2hs-sharebtn{position:relative;display:inline-flex;align-items:center;justify-content:center;color:#d92712}
.a2hs-sharebtn svg{width:19px;height:19px}
.a2hs-ring{position:absolute;inset:-7px;border:2px solid #d92712;border-radius:50%;opacity:0;animation:a2hs-ring 9s ease-out infinite}
.a2hs-sheet{position:absolute;left:0;right:0;bottom:0;height:74%;background:#f3f3f7;border-radius:18px 18px 0 0;box-shadow:0 -14px 32px -18px rgba(0,0,0,.4);z-index:5;display:flex;flex-direction:column;padding:8px 12px 0;transform:translateY(102%);animation:a2hs-sheet 9s cubic-bezier(.22,1,.36,1) infinite}
.a2hs-grab{width:36px;height:4px;border-radius:2px;background:#c5c5cd;margin:0 auto 8px}
.a2hs-sheethead{display:flex;flex-direction:column;padding:0 2px 8px;border-bottom:1px solid #e3e3e9}
.a2hs-sheethead b{font-size:12px;color:#17171b}
.a2hs-sheethead small{font-size:9px;color:#8a8a92;margin-top:1px}
.a2hs-apps{display:flex;gap:10px;padding:10px 2px;border-bottom:1px solid #e3e3e9}
.a2hs-apps i{width:30px;height:30px;border-radius:8px;background:linear-gradient(160deg,#dcdce4,#c9c9d2)}
.a2hs-listclip{flex:1;overflow:hidden;position:relative}
.a2hs-list{position:absolute;left:0;right:0;top:0;transform:translateY(-100px);animation:a2hs-scroll 9s cubic-bezier(.5,0,.2,1) infinite}
.a2hs-row{display:flex;align-items:center;gap:11px;padding:11px 6px;font-size:12.5px;color:#17171b;border-bottom:1px solid #ededf1}
.a2hs-row svg{width:17px;height:17px;color:#6a6a72;flex:none}
.a2hs-target{color:#d92712;font-weight:600;border-radius:8px;background:transparent;animation:a2hs-target 9s ease-in-out infinite}
.a2hs-target svg{color:#d92712}
.a2hs-captions{position:relative;height:20px;width:100%;text-align:center}
.a2hs-cap{position:absolute;left:0;right:0;font-size:13px;color:#55555f;opacity:0}
.a2hs-cap b{color:var(--text,#17171b)}
.a2hs-cap1{animation:a2hs-cap1 9s infinite}
.a2hs-cap2{animation:a2hs-cap2 9s infinite}
.a2hs-cap3{animation:a2hs-cap3 9s infinite}
@keyframes a2hs-sheet{0%,24%{transform:translateY(102%)}32%,96%{transform:translateY(0)}100%{transform:translateY(102%)}}
@keyframes a2hs-ring{0%{opacity:.85;transform:scale(.5)}8%{opacity:0;transform:scale(1.8)}10%{opacity:.85;transform:scale(.5)}18%{opacity:0;transform:scale(1.8)}19%,100%{opacity:0}}
@keyframes a2hs-scroll{0%,42%{transform:translateY(0)}54%,94%{transform:translateY(-100px)}100%{transform:translateY(0)}}
@keyframes a2hs-target{0%,56%{background:transparent}63%,92%{background:rgba(217,39,18,.13)}100%{background:transparent}}
@keyframes a2hs-cap1{0%{opacity:0}3%,20%{opacity:1}26%,100%{opacity:0}}
@keyframes a2hs-cap2{0%,34%{opacity:0}40%,48%{opacity:1}54%,100%{opacity:0}}
@keyframes a2hs-cap3{0%,58%{opacity:0}64%,92%{opacity:1}96%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.a2hs-sheet,.a2hs-list,.a2hs-ring,.a2hs-target,.a2hs-cap1,.a2hs-cap2,.a2hs-cap3{animation:none!important}.a2hs-sheet{transform:translateY(0)}.a2hs-list{transform:translateY(-100px)}.a2hs-target{background:rgba(217,39,18,.13)}.a2hs-cap3{opacity:1}}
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
