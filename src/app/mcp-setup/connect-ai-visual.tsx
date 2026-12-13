"use client";

/*
 * A looping, all-vector walkthrough of connecting an AI assistant to SPECTRE:
 * copy the connector link, paste it into the assistant, press Allow, then ask a
 * question and get a portfolio-grounded answer. Crisp at any pixel density.
 */
const CSS = String.raw`
.cai-demo{margin:24px auto 6px;max-width:430px;display:flex;flex-direction:column;align-items:center;gap:12px}
.cai-window{width:100%;background:#fff;border:1px solid #e4e4ea;border-radius:16px;box-shadow:0 26px 60px -32px rgba(20,20,30,.5);overflow:hidden}
.cai-bar{display:flex;align-items:center;gap:7px;padding:10px 14px;background:#f4f4f7;border-bottom:1px solid #e9e9ef}
.cai-bar i{width:10px;height:10px;border-radius:50%;background:#d7d7de}
.cai-bar i:nth-child(1){background:#ff5f57}.cai-bar i:nth-child(2){background:#febc2e}.cai-bar i:nth-child(3){background:#28c840}
.cai-bar span{margin-left:8px;font-size:11px;color:#8a8a92}
.cai-body{position:relative;height:214px}
.cai-stage{position:absolute;inset:0;padding:18px;display:flex;flex-direction:column;gap:12px}
.cai-stage1{animation:cai-s1 11s ease-in-out infinite}
.cai-stage2{opacity:0;animation:cai-s2 11s ease-in-out infinite}
.cai-row{font-size:12px;color:#55555f;font-weight:600}
.cai-url{position:relative;display:flex;align-items:center;gap:8px;background:#f6f6f9;border:1px solid #e4e4ea;border-radius:9px;padding:11px 13px;font-size:12.5px;animation:cai-urlflash 11s ease-in-out infinite}
.cai-urltext{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#17171b}
.cai-copy{font-size:11px;font-weight:700;color:#d92712;animation:cai-copy 11s infinite}
.cai-copied{position:absolute;right:13px;font-size:11px;font-weight:700;color:#1a9d4f;opacity:0;animation:cai-copied 11s infinite}
.cai-allow{align-self:flex-start;position:relative;margin-top:2px;background:#d92712;color:#fff;border:none;border-radius:999px;padding:9px 20px;font-size:12.5px;font-weight:600}
.cai-ring{position:absolute;inset:-6px;border:2px solid #d92712;border-radius:999px;opacity:0;animation:cai-ring 11s ease-out infinite}
.cai-connected{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#17171b}
.cai-dot{width:9px;height:9px;border-radius:50%;background:#1a9d4f;box-shadow:0 0 10px #1a9d4f}
.cai-msg{max-width:90%;padding:10px 13px;border-radius:14px;font-size:12.5px;line-height:1.5;opacity:0}
.cai-user{align-self:flex-end;background:#17171b;color:#fff;border-bottom-right-radius:4px;animation:cai-user 11s ease-out infinite}
.cai-ai{align-self:flex-start;background:#f3f3f7;color:#17171b;border-bottom-left-radius:4px;animation:cai-ai 11s ease-out infinite}
.cai-ai b{color:#d92712}
.cai-captions{position:relative;height:20px;width:100%;text-align:center}
.cai-cap{position:absolute;left:0;right:0;font-size:13px;color:#8a8a92;opacity:0}
.cai-cap b{color:#17171b}
.cai-cap1{animation:cai-cap1 11s infinite}
.cai-cap2{animation:cai-cap2 11s infinite}
.cai-cap3{animation:cai-cap3 11s infinite}
@keyframes cai-s1{0%,36%{opacity:1}42%,96%{opacity:0}100%{opacity:1}}
@keyframes cai-s2{0%,40%{opacity:0}48%,96%{opacity:1}100%{opacity:0}}
@keyframes cai-urlflash{0%,4%{background:#f6f6f9}9%{background:rgba(217,39,18,.12)}16%,100%{background:#f6f6f9}}
@keyframes cai-copy{0%,8%{opacity:1}10%,100%{opacity:0}}
@keyframes cai-copied{0%,9%{opacity:0}12%,34%{opacity:1}38%,100%{opacity:0}}
@keyframes cai-ring{0%,16%{opacity:0;transform:scale(.7)}20%{opacity:.85;transform:scale(.7)}30%{opacity:0;transform:scale(1.55)}31%,100%{opacity:0}}
@keyframes cai-user{0%,50%{opacity:0;transform:translateY(7px)}56%,96%{opacity:1;transform:none}100%{opacity:0}}
@keyframes cai-ai{0%,62%{opacity:0;transform:translateY(7px)}70%,96%{opacity:1;transform:none}100%{opacity:0}}
@keyframes cai-cap1{0%{opacity:0}4%,15%{opacity:1}20%,100%{opacity:0}}
@keyframes cai-cap2{0%,22%{opacity:0}28%,38%{opacity:1}44%,100%{opacity:0}}
@keyframes cai-cap3{0%,48%{opacity:0}54%,92%{opacity:1}96%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){
  .cai-stage1{animation:none;opacity:0}.cai-stage2{animation:none;opacity:1}
  .cai-copy,.cai-copied,.cai-ring,.cai-user,.cai-ai,.cai-urlflash,.cai-cap1,.cai-cap2,.cai-cap3{animation:none}
  .cai-user,.cai-ai,.cai-cap3{opacity:1}.cai-copied{opacity:0}
}
`;

export default function ConnectAIVisual() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="cai-demo" role="img" aria-label="How to connect your AI: copy the SPECTRE link, add it as a connector, press Allow, then ask your portfolio a question">
        <div className="cai-window">
          <div className="cai-bar"><i /><i /><i /><span>Your AI · Connectors</span></div>
          <div className="cai-body">
            <div className="cai-stage cai-stage1">
              <div className="cai-row">Add custom connector</div>
              <div className="cai-url">
                <span className="cai-urltext">spectre-assets.com/api/mcp</span>
                <span className="cai-copy">Copy</span>
                <span className="cai-copied">Copied &#10003;</span>
              </div>
              <button type="button" className="cai-allow" tabIndex={-1}>Allow access<span className="cai-ring" /></button>
            </div>
            <div className="cai-stage cai-stage2">
              <div className="cai-connected"><span className="cai-dot" />SPECTRE connected</div>
              <div className="cai-msg cai-user">How is my portfolio doing?</div>
              <div className="cai-msg cai-ai">Your book is <b>$314,320</b>, up <b>12.3%</b> — ahead of the ASX 200. Biggest driver today: your bank holdings.</div>
            </div>
          </div>
        </div>
        <div className="cai-captions" aria-hidden="true">
          <span className="cai-cap cai-cap1">Copy your <b>SPECTRE link</b></span>
          <span className="cai-cap cai-cap2">Add it to your AI &amp; <b>Allow</b></span>
          <span className="cai-cap cai-cap3"><b>Ask anything</b></span>
        </div>
      </div>
    </>
  );
}
