// AUTO-PORTED from the SPECTRE design export (template.css), scoped under
// .spectre-page and injected by landing-page.tsx. Re-port from the design
// source to update; Next.js-only additions are appended at the very end.
export const SPECTRE_TEMPLATE_CSS = String.raw`.spectre-page { font-family: 'DM Sans', sans-serif; color: var(--foreground); background: var(--background); letter-spacing: 0; }
.spectre-page * { box-sizing: border-box; }
.spectre-page h1,.spectre-page h2,.spectre-page h3,.spectre-page h4,.spectre-page p,.spectre-page figure { margin: 0; }
.spectre-page h1,.spectre-page h2,.spectre-page h3,.spectre-brand,.big-number { font-family: 'Space Grotesk', sans-serif; }
.spectre-page a { text-decoration: none; }
.spectre-page section { scroll-margin-top: 100px; }
.spectre-container { width: min(1160px, calc(100% - 64px)); margin: auto; }
.spectre-nav { height: 90px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); gap: 24px; }
.spectre-brand { display: inline-flex; align-items: center; gap: 10px; font-size: 24px; font-weight: 700; color: var(--foreground); }
.spectre-brand img { width: 29px; height: 29px; object-fit: contain; }
.nav-links,.nav-actions { display: flex; align-items: center; gap: 24px; }
.nav-links a { font-size: 13px; color: var(--muted-foreground); }
.nav-links a:hover { color: var(--primary); }
.nav-actions { gap: 8px; }
.spectre-page .cta { border-radius: 6px; height: 46px; padding: 0 23px; font-size: 13px; box-shadow: none; }
.hero-intro { padding: 65px 0 44px; text-align: center; }
.eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 600; color: var(--muted-foreground); text-transform: uppercase; }
.eyebrow svg { width: 14px; height: 14px; color: var(--primary); }
.hero-intro h1 { font-size: 72px; letter-spacing: -0.02em; line-height: 1.08; font-weight: 500; margin: 20px 0 18px; }
.hero-intro h1 span { color: var(--primary); }
.hero-intro p { font-size: 16px; line-height: 1.7; color: var(--muted-foreground); max-width: 520px; margin: auto; }
.hero-actions { display: flex; justify-content: center; gap: 10px; margin-top: 25px; }
.hero-note { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 11px; color: var(--muted-foreground); margin-top: 14px; }
.hero-note svg { width: 12px; height: 12px; color: var(--spectre-teal); }
.workspace { display: grid; grid-template-columns: 185px minmax(0,1fr); border: 1px solid var(--border); border-radius: 8px; box-shadow: var(--spectre-shadow); background: var(--card); overflow: hidden; text-align: left; }
.workspace-sidebar { background: var(--spectre-dark); color: var(--primary-foreground); padding: 24px 16px; display: flex; flex-direction: column; gap: 25px; }
.workspace-sidebar .spectre-brand { color: var(--primary-foreground); font-size: 17px; gap: 7px; }
.workspace-sidebar .spectre-brand img { width: 22px; height: 22px; }
.workspace-sidebar small { font-size: 9px; color: var(--spectre-dark-muted); }
.workspace-tabs { display: flex; flex-direction: column; gap: 5px; }
.spectre-page .workspace-tabs button { justify-content: flex-start; color: var(--spectre-dark-muted); font-size: 11px; gap: 9px; background: transparent; padding: 11px; height: 40px; }
.spectre-page .workspace-tabs button[aria-pressed=true] { background: var(--primary); color: var(--primary-foreground); }
.sidebar-bottom { margin-top: auto; padding-top: 16px; border-top: 1px solid var(--spectre-dark-line); display: flex; gap: 8px; align-items: center; font-size: 10px; color: var(--spectre-dark-muted); }
.sidebar-bottom svg { width: 16px; }
.workspace-main { min-width: 0; }
.workspace-top { display: flex; align-items: center; justify-content: space-between; padding: 17px 24px; border-bottom: 1px solid var(--border); font-size: 11px; color: var(--muted-foreground); }
.workspace-top span { display: flex; align-items: center; gap: 8px; }
.workspace-top svg { width: 13px; height: 13px; }
.sample-tag { display: inline-flex; border: 1px solid var(--border); border-radius: 4px; padding: 4px 7px; font-size: 9px; color: var(--muted-foreground); }
.workspace-content { padding: 24px; min-height: 382px; }
.workspace-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 22px; }
.workspace-heading h3 { font-size: 20px; font-weight: 500; }
.workspace-heading p { font-size: 10px; color: var(--muted-foreground); margin-top: 5px; }
.stats-row { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--border); }
.stats-row > div + div { border-left: 1px solid var(--border); padding-left: 24px; }
.stat-label { font-size: 10px; color: var(--muted-foreground); }
.big-number { font-size: 27px; line-height: 1.3; font-weight: 500; margin-top: 5px; }
.stat-detail { font-size: 10px; color: var(--muted-foreground); margin-top: 4px; }
.positive { color: var(--spectre-teal); }
.negative { color: var(--primary); }
.chart-columns { display: grid; grid-template-columns: 1.7fr 1fr; margin-top: 19px; gap: 28px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
.chart-head h4 { font-size: 11px; font-weight: 600; }
.spectre-page .periods { display: flex; gap: 2px; }
.spectre-page .periods button { padding: 2px 7px; font-size: 9px; height: 24px; border-radius: 3px; color: var(--muted-foreground); }
.spectre-page .periods button[aria-pressed=true] { background: var(--muted); color: var(--foreground); }
.line-chart { width: 100%; height: 160px; display: block; overflow: visible; }
.chart-grid { stroke: var(--border); stroke-width: 1; }
.chart-axis { fill: var(--muted-foreground); font: 9px 'DM Sans',sans-serif; }
.chart-line { fill: none; stroke: var(--primary); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.chart-area { fill: var(--spectre-chart-fill); }
.chart-benchmark { fill: none; stroke: var(--spectre-blue); stroke-width: 1.5; stroke-dasharray: 4 4; }
.chart-legend { font-size: 9px; color: var(--muted-foreground); display: flex; gap: 15px; align-items: center; }
.chart-legend span { display: flex; align-items: center; gap: 5px; }
.legend-dot { width: 6px; height: 6px; background: var(--primary); border-radius: 50%; }
.legend-dot.blue { background: var(--spectre-blue); }
.donut-content { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
.donut { width: 110px; height: 110px; flex-shrink: 0; }
.donut-number { fill: var(--foreground); font: 500 17px 'Space Grotesk',sans-serif; }
.donut-caption { fill: var(--muted-foreground); font: 7px 'DM Sans',sans-serif; }
.allocation-legend { list-style: none; padding: 0; margin: 0; display: grid; gap: 11px; flex: 1; }
.allocation-legend li { display: flex; gap: 5px; align-items: center; font-size: 9px; white-space: nowrap; }
.allocation-legend strong { margin-left: auto; font-weight: 500; }
.tone-0 { stroke: var(--primary); fill: var(--primary); }
.tone-1 { stroke: var(--spectre-teal); fill: var(--spectre-teal); }
.tone-2 { stroke: var(--spectre-gold); fill: var(--spectre-gold); }
.tone-3 { stroke: var(--spectre-blue); fill: var(--spectre-blue); }
.allocation-legend svg { width: 6px; height: 6px; }
.workspace-insight { display: flex; align-items: center; gap: 10px; border-top: 1px solid var(--border); padding: 13px 24px; color: var(--muted-foreground); font-size: 10px; }
.workspace-insight svg { color: var(--primary); width: 14px; flex-shrink: 0; }
.workspace-insight strong { color: var(--foreground); font-weight: 600; }
.source-strip { text-align: center; padding: 42px 0 45px; border-bottom: 1px solid var(--border); }
.source-strip p { font-size: 11px; color: var(--muted-foreground); }
.source-names { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 42px; margin-top: 23px; font-size: 20px; font-weight: 600; color: var(--muted-foreground); }
.source-names span:nth-child(2) { font-style: italic; }
.section-pad { padding: 92px 0; }
.section-heading { display: flex; align-items: end; justify-content: space-between; gap: 50px; margin-bottom: 38px; }
.section-heading h2,.section-copy h2 { font-size: 40px; line-height: 1.15; font-weight: 500; margin-top: 15px; }
.section-heading > p { font-size: 14px; line-height: 1.7; color: var(--muted-foreground); max-width: 340px; }
.product-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.product-item { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 30px; display: flex; flex-direction: column; min-width: 0; }
.product-item h3 { font-size: 24px; font-weight: 500; line-height: 1.2; margin-top: 14px; }
.product-item > p { color: var(--muted-foreground); font-size: 13px; line-height: 1.7; max-width: 420px; margin-top: 13px; }
.product-item > .eyebrow { color: var(--primary); }
.fund-flow { display: grid; grid-template-columns: 1fr 35px 1fr; align-items: center; gap: 12px; margin: 30px 0 10px; }
.fund-flow svg { color: var(--muted-foreground); width: 24px; }
.fund-node { display: flex; flex-direction: column; gap: 4px; background: var(--muted); padding: 17px; border-radius: 4px; }
.fund-node span { font-size: 10px; color: var(--muted-foreground); }
.fund-node strong { font-size: 18px; font-weight: 500; }
.fund-result { background: var(--accent); border-left: 2px solid var(--primary); }
.fund-sources { display: grid; gap: 8px; }
.flow-caption { font-size: 10px; color: var(--muted-foreground); margin-top: 7px; }
.ai-preview { margin-top: 27px; border-top: 1px solid var(--border); padding-top: 17px; }
.ai-question { font-size: 12px; font-weight: 500; margin-bottom: 15px; display: flex; gap: 8px; }
.ai-question svg { width: 15px; color: var(--primary); }
.ai-answer { font-size: 12px; color: var(--muted-foreground); line-height: 1.8; }
.ai-answer strong { color: var(--foreground); }
.tool-tokens { display: flex; flex-wrap: wrap; gap: 10px; font-size: 9px; color: var(--spectre-teal); margin-top: 15px; }
.text-link { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; color: var(--foreground); margin-top: 25px; }
.text-link svg { width: 15px; }
.metrics-strip { display: grid; grid-template-columns: repeat(4,1fr); margin-top: 42px; }
.metrics-strip div { border-right: 1px solid var(--border); text-align: center; }
.metrics-strip div:last-child { border: 0; }
.metrics-strip strong { font: 500 36px 'Space Grotesk',sans-serif; display: block; }
.metrics-strip span { font-size: 11px; color: var(--muted-foreground); }
.workflow-band { border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); background: var(--muted); }
.workflow-grid { display: grid; grid-template-columns: 1fr 1.1fr; gap: 80px; align-items: center; }
.section-copy p { font-size: 14px; color: var(--muted-foreground); line-height: 1.8; margin-top: 20px; }
.workflow-steps { display: grid; gap: 0; }
.workflow-step { padding: 24px 0; border-bottom: 1px solid var(--border); display: grid; grid-template-columns: 36px 1fr; gap: 15px; }
.workflow-step:last-child { border-bottom: 0; }
.workflow-step > span { font: 500 13px 'Space Grotesk',sans-serif; color: var(--primary); padding-top: 3px; }
.workflow-step h3 { font-size: 18px; font-weight: 500; }
.workflow-step p { font-size: 12px; color: var(--muted-foreground); line-height: 1.7; margin-top: 8px; }
.market-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 50px; }
.market-tool { margin-top: 22px; border-top: 1px solid var(--border); padding-top: 18px; }
.market-row { display: grid; grid-template-columns: 1fr 1fr 65px; align-items: center; padding: 15px 0; border-bottom: 1px solid var(--border); font-size: 12px; }
.market-row span:last-child { text-align: right; }
.market-row strong { font-weight: 500; }
.market-row svg { width: 90px; height: 25px; }
.research-label { font-size: 10px; color: var(--muted-foreground); margin-top: 15px; }
.market-title { display: flex; align-items: center; gap: 12px; }
.market-title > svg { color: var(--primary); width: 20px; }
.market-title h3 { font-size: 25px; font-weight: 500; }
.market-grid article > p { font-size: 13px; line-height: 1.7; color: var(--muted-foreground); margin-top: 12px; }
.scan-input { display: flex; align-items: center; gap: 10px; border: 1px solid var(--border); border-radius: 5px; padding: 6px 7px 6px 12px; background: var(--card); }
.scan-input > svg { width: 15px; color: var(--muted-foreground); }
.scan-input input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; font-size: 12px; color: var(--foreground); }
.scan-input button { font-size: 11px; }
.scanner-result { margin-top: 22px; min-height: 181px; }
.scanner-result-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; }
.scanner-result-head small { display: block; color: var(--muted-foreground); font-size: 10px; margin-top: 4px; }
.scanner-result .line-chart { height: 105px; }
.scanner-flags { display: flex; justify-content: space-between; border-top: 1px solid var(--border); padding-top: 12px; font-size: 10px; color: var(--muted-foreground); gap: 10px; }
.scan-error { color: var(--primary); font-size: 12px; margin-top: 10px; }
.features-band { background: var(--spectre-dark); color: var(--primary-foreground); }
.features-band .eyebrow,.features-band .section-heading > p { color: var(--spectre-dark-muted); }
.feature-list { display: grid; grid-template-columns: repeat(5,1fr); gap: 34px 24px; }
.feature-list article { border-top: 1px solid var(--spectre-dark-line); padding-top: 22px; }
.feature-list svg { width: 20px; height: 20px; color: var(--primary); }
.feature-list h3 { font-size: 14px; font-weight: 500; margin-top: 16px; }
.feature-list p { font-size: 11px; line-height: 1.75; color: var(--spectre-dark-muted); margin-top: 9px; }
.connect-band { border-bottom: 1px solid var(--border); }
.connect-grid { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 70px; }
.connector-diagram { display: flex; flex-direction: column; align-items: center; gap: 20px; }
.connector-clients { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.connector-clients span { border: 1px solid var(--border); padding: 11px 16px; border-radius: 4px; font-size: 12px; background: var(--card); }
.connector-diagram > svg { width: 20px; color: var(--muted-foreground); }
.connector-hub { display: flex; gap: 10px; align-items: center; font: 600 22px 'Space Grotesk',sans-serif; }
.connector-hub img { width: 35px; }
.connector-data { display: flex; gap: 20px; font-size: 11px; color: var(--muted-foreground); }
.trust-row { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border); padding-top: 30px; margin-top: 65px; gap: 25px; }
.trust-row h3 { font-size: 20px; font-weight: 500; }
.trust-row > div { display: flex; gap: 25px; flex-wrap: wrap; }
.trust-row span { display: flex; align-items: center; gap: 7px; font-size: 11px; color: var(--muted-foreground); }
.trust-row svg { width: 15px; color: var(--spectre-teal); }
.faq-grid { display: grid; grid-template-columns: 0.8fr 1.2fr; gap: 80px; }
.faq-item { border-bottom: 1px solid var(--border); }
.spectre-page .faq-trigger { height: auto; min-height: 66px; padding: 20px 0; display: flex; width: 100%; justify-content: space-between; white-space: normal; text-align: left; border-radius: 0; font-size: 13px; font-weight: 500; background: transparent; color: var(--foreground); }
.faq-trigger svg { color: var(--muted-foreground); flex-shrink: 0; }
.faq-answer { padding-bottom: 20px; font-size: 12px; line-height: 1.85; color: var(--muted-foreground); }
.start-band { background: var(--primary); color: var(--primary-foreground); }
.start-inner { display: flex; align-items: center; justify-content: space-between; gap: 50px; padding-top: 62px; padding-bottom: 62px; }
.start-inner h2 { font-size: 40px; font-weight: 500; line-height: 1.15; }
.start-inner p { font-size: 13px; line-height: 1.7; opacity: 0.85; margin-top: 14px; max-width: 500px; }
.spectre-page .start-cta { background: var(--card); color: var(--foreground); flex-shrink: 0; }
.spectre-footer { padding: 40px 0 25px; }
.footer-top { display: flex; justify-content: space-between; gap: 25px; align-items: center; }
.footer-links { display: flex; gap: 22px; }
.footer-links a { font-size: 11px; color: var(--muted-foreground); }
.footer-bottom { display: flex; gap: 30px; justify-content: space-between; padding-top: 25px; border-top: 1px solid var(--border); margin-top: 30px; font-size: 10px; color: var(--muted-foreground); line-height: 1.7; }
.footer-bottom p { max-width: 700px; }
.risk-bars { display: grid; gap: 18px; margin-top: 15px; }
.risk-bar-row { display: grid; grid-template-columns: 105px 1fr 30px; gap: 15px; align-items: center; font-size: 11px; }
.risk-bar-row svg { width: 100%; height: 8px; }
.risk-track { fill: var(--muted); }
.fund-table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; }
.fund-table th { font-size: 9px; color: var(--muted-foreground); text-align: left; font-weight: 500; }
.fund-table th,.fund-table td { padding: 13px 7px; border-bottom: 1px solid var(--border); }
.fund-table td:last-child { text-align: right; font-weight: 500; }
@media (min-width:1600px) { .hero-intro { padding-top: 70px; } }
@media (max-width:1050px) { .nav-links { gap: 17px; } .workspace { grid-template-columns: 155px minmax(0,1fr); } .donut-content { flex-direction: column; gap: 8px; } .allocation-legend { width: 100%; gap: 6px; } .feature-list { grid-template-columns: repeat(3,1fr); } .workflow-grid,.connect-grid,.faq-grid { gap: 40px; } .source-names { gap: 28px; } }
@media (max-width:760px) { .spectre-container { width: calc(100% - 36px); } .spectre-nav { height: 74px; gap: 10px; } .nav-links { display: none; } .nav-actions > a:first-child { display: none; } .spectre-page .nav-actions .cta { height: 38px; padding: 0 12px; font-size: 11px; } .spectre-brand { font-size: 20px; } .spectre-brand img { width: 24px; height: 24px; } .hero-intro { padding: 42px 0 32px; } .hero-intro h1 { font-size: 39px; margin: 20px 0 17px; line-height: 1.12; } .hero-intro p { font-size: 14px; } .eyebrow { font-size: 9px; } .hero-actions { gap: 8px; } .spectre-page .cta { padding: 0 17px; font-size: 12px; } .workspace { grid-template-columns: 1fr; } .workspace-sidebar { padding: 12px; gap: 0; } .workspace-sidebar > .spectre-brand,.workspace-sidebar > small,.sidebar-bottom { display: none; } .workspace-tabs { flex-direction: row; gap: 3px; } .spectre-page .workspace-tabs button { flex: 1; justify-content: center; font-size: 10px; padding: 8px 5px; height: 34px; gap: 5px; } .workspace-tabs button svg { width: 13px; } .workspace-top { padding: 12px 15px; font-size: 9px; } .workspace-content { padding: 20px 15px; min-height: 478px; } .workspace-heading h3 { font-size: 17px; } .workspace-heading { margin-bottom: 18px; } .stats-row { gap: 10px; } .stats-row > div+div { padding-left: 10px; } .big-number { font-size: 21px; } .stat-label,.stat-detail { font-size: 8px; } .chart-columns { grid-template-columns: 1fr; gap: 22px; } .line-chart { height: 140px; } .donut-content { flex-direction: row; margin-top: 8px; gap: 22px; } .donut { width: 100px; height: 100px; } .allocation-legend { gap: 10px; } .allocation-legend li { font-size: 10px; } .workspace-insight { padding: 12px 15px; line-height: 1.6; font-size: 9px; } .source-strip { padding: 30px 0; } .source-names { gap: 18px 25px; font-size: 17px; } .section-pad { padding: 60px 0; } .section-heading { flex-direction: column; align-items: start; gap: 20px; margin-bottom: 28px; } .section-heading h2,.section-copy h2 { font-size: 31px; } .section-heading > p { font-size: 13px; } .product-grid,.workflow-grid,.market-grid,.connect-grid,.faq-grid { grid-template-columns: 1fr; gap: 28px; } .product-item { padding: 24px 20px; } .product-item h3 { font-size: 23px; } .fund-flow { gap: 7px; grid-template-columns: 1fr 20px 1fr; } .fund-node { padding: 13px 10px; } .fund-node strong { font-size: 17px; } .metrics-strip { grid-template-columns: repeat(2,1fr); gap: 25px 0; } .metrics-strip div:nth-child(2) { border: 0; } .metrics-strip strong { font-size: 30px; } .feature-list { grid-template-columns: repeat(2,1fr); gap: 30px 20px; } .feature-list h3 { font-size: 13px; } .connector-diagram { padding-top: 15px; } .connector-clients { gap: 8px; } .connector-clients span { font-size: 10px; padding: 10px 12px; } .trust-row { margin-top: 40px; align-items: start; flex-direction: column; } .trust-row > div { gap: 15px; } .start-inner { padding-top: 45px; padding-bottom: 45px; flex-direction: column; align-items: start; gap: 25px; } .start-inner h2 { font-size: 32px; } .footer-top { align-items: start; flex-direction: column; gap: 25px; } .footer-links { gap: 17px; flex-wrap: wrap; } .footer-bottom { flex-direction: column; gap: 12px; } .risk-bar-row { grid-template-columns: 95px 1fr 25px; gap: 10px; } }
@media (prefers-reduced-motion:reduce) { .spectre-page * { scroll-behavior: auto; transition: none; } }
/* Scroll reveal: gentle fade-and-rise as elements enter view. */
.reveal { opacity: 0; transform: translateY(22px); transition: opacity .7s ease, transform .7s cubic-bezier(.22,.61,.36,1); transition-delay: var(--reveal-delay, 0ms); will-change: opacity, transform; }
.reveal.is-visible { opacity: 1; transform: none; }
@media (prefers-reduced-motion:reduce) { .reveal { opacity: 1; transform: none; transition: none; } }
.tape b { color: var(--foreground); font-weight: 600; }
.tape i { font-style: normal; }
.stats-row.four { grid-template-columns: repeat(4,1fr); }
.gauge { position: relative; height: 10px; border-radius: 5px; background: var(--muted); margin: 14px 0 8px; }
.gauge-fill { height: 100%; border-radius: 5px; background: linear-gradient(90deg, var(--spectre-teal), var(--spectre-gold), var(--primary)); }
.gauge > span { position: absolute; top: -20px; transform: translateX(-50%); font-size: 10px; font-weight: 600; }
.gauge.small { flex: 1; margin: 0; height: 7px; }
.fan-outer { fill: var(--spectre-chart-fill); }
.fan-inner { fill: color-mix(in oklab, var(--primary) 18%, transparent); }
.drawdown-area { fill: var(--spectre-chart-fill); }
.monte-row { display: grid; grid-template-columns: repeat(5,1fr); gap: 8px; margin-top: 12px; }
.monte-row div { background: var(--muted); border-radius: 4px; padding: 8px; display: grid; gap: 2px; }
.monte-row span { font-size: 9px; color: var(--muted-foreground); }
.monte-row strong { font-size: 13px; font-weight: 500; }
.why-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 18px; }
.why-item { border: 1px solid var(--border); border-radius: 8px; padding: 22px; background: var(--card); }
.why-item svg { width: 20px; height: 20px; color: var(--primary); margin-top: 10px; }
.why-num { font: 500 11px 'Space Grotesk',sans-serif; color: var(--muted-foreground); }
.why-item h3 { font-size: 15px; font-weight: 500; margin-top: 14px; }
.why-item p { font-size: 12px; line-height: 1.7; color: var(--muted-foreground); margin-top: 8px; }
.two-notes,.note-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 24px; }
.note-grid { grid-template-columns: repeat(3,1fr); margin-top: 32px; }
.note-grid.four { grid-template-columns: repeat(4,1fr); }
.two-notes h4,.note-grid h4,.product-item h4 { font-size: 13px; font-weight: 600; }
.two-notes p,.note-grid p { font-size: 12px; line-height: 1.7; color: var(--muted-foreground); margin-top: 6px !important; }
.note-icon { width: 20px; height: 20px; color: var(--primary); margin-bottom: 12px; }
.console { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 22px; box-shadow: var(--spectre-shadow); }
.console-bar { display: flex; justify-content: space-between; font-size: 10px; text-transform: uppercase; color: var(--muted-foreground); padding-bottom: 14px; margin-bottom: 16px; border-bottom: 1px solid var(--border); }
.driver-bars { margin-top: 10px; }
.product-item > p:not(.flow-caption) { color: var(--muted-foreground); font-size: 12px; margin-top: 8px; }
.product-item .fund-table td:first-child { width: 60px; }
.overlap { display: grid; grid-template-columns: 1fr 1.1fr; gap: 40px; align-items: center; margin-top: 22px; padding: 30px; border-radius: 8px; background: var(--accent); }
.overlap h3 { font-size: 24px; font-weight: 500; margin-top: 10px; }
.overlap p { font-size: 13px; line-height: 1.7; color: var(--muted-foreground); margin-top: 10px; }
.overlap .fund-node { background: var(--card); }
.look-chart { margin-top: 22px; border: 1px solid var(--border); border-radius: 8px; padding: 26px; background: var(--card); }
.look-row { display: grid; grid-template-columns: 140px 1fr 90px; gap: 16px; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 12px; }
.look-row strong { font-size: 11px; font-weight: 500; text-align: right; }
.look-bars { display: grid; gap: 4px; }
.look-bar { height: 18px; border-radius: 3px; font-size: 9px; display: flex; align-items: center; padding-left: 6px; min-width: 40px; }
.look-bar.statement { background: var(--muted); color: var(--muted-foreground); }
.look-bar.real { background: var(--primary); color: var(--primary-foreground); }
.legend-dot.muted { background: var(--muted-foreground); }
.scanner-card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 22px; box-shadow: var(--spectre-shadow); }
.rsi { display: flex; align-items: center; gap: 12px; font-size: 10px; color: var(--muted-foreground); margin: 22px 0 14px; }
.scan-stats { display: grid; grid-template-columns: repeat(5,1fr); gap: 8px; }
.scan-stats div { background: var(--muted); border-radius: 4px; padding: 8px; display: grid; gap: 3px; }
.scan-stats span { font-size: 9px; color: var(--muted-foreground); }
.scan-stats strong { font-size: 11px; font-weight: 500; }
.scan-flags { display: grid; gap: 8px; margin-top: 14px; font-size: 11px; color: var(--muted-foreground); line-height: 1.6; }
.flag { font-size: 9px; padding: 2px 6px; border-radius: 3px; margin-right: 6px; color: var(--primary-foreground); }
.flag.alert { background: var(--primary); }
.flag.watch { background: var(--spectre-gold); }
.connector-hub small { font: 400 11px 'DM Sans',sans-serif; color: var(--muted-foreground); }
.feature-list.light { margin-top: 50px; }
.feature-list.light article { border-top-color: var(--border); }
.feature-list.light p { color: var(--muted-foreground); }
.research-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.market-row.two { grid-template-columns: 1fr auto; }
.steps-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 20px; }
.steps-row h3 { font-size: 20px !important; }
.file-list { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 8px; }
.file-list li { display: flex; align-items: center; gap: 8px; font-size: 11px; background: var(--muted); padding: 9px 10px; border-radius: 4px; }
.file-list svg { width: 14px; color: var(--muted-foreground); }
.file-list svg:last-child { margin-left: auto; color: var(--spectre-teal); }
.dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.column-chart { display: flex; align-items: end; gap: 12px; height: 140px; margin-top: 20px; }
.column-chart > div { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 10px; }
.column-chart strong { font-weight: 500; }
.column-chart span { color: var(--muted-foreground); }
.col { width: 100%; border-radius: 3px 3px 0 0; }
.tone-bg-0 { background: var(--primary); } .tone-bg-1 { background: var(--spectre-teal); } .tone-bg-2 { background: var(--spectre-gold); } .tone-bg-3 { background: var(--spectre-blue); }
.compare { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; }
.compare > div { border: 1px solid var(--border); border-radius: 8px; padding: 28px; display: grid; gap: 14px; background: var(--card); }
.compare .ai-native { border-color: var(--primary); background: var(--accent); }
.compare h4 { font-size: 15px; font-weight: 600; }
.compare p { display: flex; gap: 10px; font-size: 13px; line-height: 1.5; }
.compare svg { width: 16px; flex-shrink: 0; }
.start-band .eyebrow { color: var(--primary-foreground); opacity: .8; }
@media (max-width:1050px) { .why-grid { grid-template-columns: repeat(2,1fr); } .stats-row.four { grid-template-columns: repeat(2,1fr); } .stats-row.four > div:nth-child(3) { border-left: 0; padding-left: 0; } }
@media (max-width:760px) { .tape { padding: 8px 18px; } .why-grid,.two-notes,.note-grid,.note-grid.four,.overlap,.research-grid,.steps-row,.dash-grid,.compare { grid-template-columns: 1fr; } .overlap { padding: 20px; gap: 20px; } .look-row { grid-template-columns: 90px 1fr 70px; gap: 8px; } .scan-stats,.monte-row { grid-template-columns: repeat(3,1fr); } .spectre-page .workspace-tabs { flex-wrap: wrap; } .spectre-page .workspace-tabs button { flex: 1 1 45%; } }
.tape { overflow: hidden; padding: 9px 0; border-bottom: 1px solid var(--border); font-size: 11px; white-space: nowrap; background: var(--card); }
.tape-track { display: flex; width: max-content; animation: tape-scroll 70s linear infinite; }
.tape:hover .tape-track { animation-play-state: paused; }
.tape-group { display: flex; gap: 28px; padding-right: 28px; }
.tape-group span { display: inline-flex; gap: 6px; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
@keyframes tape-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion:reduce) { .tape { overflow-x: auto; } .tape-track { animation: none; } }
.hero-connector { display: flex; align-items: center; justify-content: center; gap: 0; margin: 30px auto 0; max-width: 760px; }
.hc-col { display: grid; gap: 6px; min-width: 130px; }
.hc-col small { font-size: 9px; text-transform: uppercase; color: var(--muted-foreground); letter-spacing: .06em; }
.hc-col span { border: 1px solid var(--border); background: var(--card); border-radius: 4px; padding: 6px 10px; font-size: 11px; }
.hc-line { flex: 1; position: relative; min-width: 40px; display: flex; justify-content: center; }
.hc-line i { position: absolute; top: 50%; left: 0; right: 0; border-top: 1.5px dashed var(--primary); }
.hc-line em { position: relative; background: var(--background); padding: 0 6px; font-style: normal; font-size: 9px; color: var(--primary); text-transform: uppercase; }
.hc-hub { display: grid; justify-items: center; gap: 4px; background: var(--spectre-dark); color: var(--primary-foreground); border-radius: 8px; padding: 16px 18px; }
.hc-hub img { width: 30px; height: 30px; }
.hc-hub strong { font: 600 15px 'Space Grotesk',sans-serif; }
.hc-hub small { font-size: 9px; color: var(--spectre-dark-muted); }
@media (max-width:760px) { .hero-connector { flex-direction: column; } .hc-col { grid-template-columns: repeat(2,1fr); width: 100%; } .hc-col small { grid-column: 1/-1; text-align: center; } .hc-line { min-height: 28px; width: 1px; flex: none; } .hc-line i { top: 0; bottom: 0; left: 50%; right: auto; border-top: 0; border-left: 1.5px dashed var(--primary); } .hc-line em { align-self: center; } }

.hero-intro { position: relative; }
.hero-intro::before { content: ""; position: absolute; inset: -40px 10% auto; height: 420px; background: radial-gradient(closest-side, color-mix(in oklab, var(--primary) 22%, transparent), transparent); pointer-events: none; z-index: -1; }
.hero-charts { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 14px; margin-top: 44px; text-align: left; }
.hcard { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 16px; box-shadow: 0 20px 40px -24px color-mix(in oklab, var(--primary) 40%, transparent); }
.hcard-head { display: flex; justify-content: space-between; align-items: baseline; font-size: 12px; color: var(--muted-foreground); margin-bottom: 12px; }
.hcard-head strong { font-size: 13px; color: var(--foreground); }
.hcard-head strong.up { color: var(--spectre-teal, var(--primary)); font-size: 18px; }
.hline { width: 100%; height: 140px; display: block; }
.hcard-legend { display: flex; gap: 14px; font-size: 11px; color: var(--muted-foreground); margin-top: 8px; }
.hcard-legend span:last-child { margin-left: auto; font-style: italic; }
.hcard-legend i, .hlist i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; }
.hdonut { width: 108px; height: 108px; border-radius: 50%; margin: 0 auto 12px; display: grid; place-items: center; }
.hdonut div { width: 70px; height: 70px; border-radius: 50%; background: var(--card); display: grid; place-items: center; font-size: 13px; font-weight: 600; }
.hlist { list-style: none; padding: 0; margin: 0; font-size: 12px; display: grid; gap: 6px; }
.hlist li { display: flex; align-items: center; color: var(--muted-foreground); }
.hlist b { margin-left: auto; color: var(--foreground); font-weight: 600; }
.hbar { font-size: 12px; color: var(--muted-foreground); margin-bottom: 12px; }
.hbar div { height: 6px; background: var(--muted); border-radius: 4px; margin-top: 6px; overflow: hidden; }
.hbar i { display: block; height: 100%; background: linear-gradient(90deg, var(--primary), color-mix(in oklab, var(--primary) 50%, var(--foreground))); border-radius: 4px; }
@media (max-width: 900px) { .hero-charts { grid-template-columns: 1fr 1fr; } .hcard-wide { grid-column: 1 / -1; } .hero-intro h1 { font-size: 48px; } }
@media (max-width: 560px) { .hero-charts { grid-template-columns: 1fr; } .hero-intro h1 { font-size: 38px; } }

.ps-grid { display: grid; grid-template-columns: 1.4fr 1fr; grid-template-rows: 220px 220px; gap: 14px; }
.ps-photo { position: relative; margin: 0; border-radius: 18px; overflow: hidden; border: 1px solid var(--border); }
.ps-tall { grid-row: span 2; }
.ps-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ps-photo figcaption { position: absolute; inset: auto 0 0; padding: 18px; background: linear-gradient(transparent, color-mix(in oklab, var(--background) 92%, transparent)); display: grid; gap: 4px; }
.ps-photo figcaption strong { font-size: 18px; }
.ps-photo figcaption span { font-size: 13px; color: var(--muted-foreground); }
.ps-charts { display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px; margin-top: 14px; }
.sector-bars { display: grid; gap: 10px; }
.sb-row { display: grid; grid-template-columns: 90px 1fr 40px; align-items: center; gap: 10px; font-size: 12px; color: var(--muted-foreground); }
.sb-row b { color: var(--foreground); text-align: right; }
.sb-track { display: grid; gap: 3px; }
.sb-track i { display: block; height: 6px; border-radius: 3px; }
.sb-track .you { background: var(--primary); }
.sb-track .idx { background: var(--muted-foreground); opacity: .6; }
.month-bars { display: grid; grid-template-columns: repeat(12, 1fr); gap: 6px; height: 190px; }
.mb-col { display: grid; grid-template-rows: 1fr 0.45fr auto; text-align: center; }
.mb-pos { display: flex; align-items: flex-end; border-bottom: 1px solid var(--border); }
.mb-neg { display: flex; align-items: flex-start; }
.mb-pos i, .mb-neg i { display: block; width: 100%; border-radius: 3px; }
.mb-pos i { background: var(--spectre-teal, var(--primary)); }
.mb-neg i { background: var(--primary); }
.mb-col small { font-size: 10px; color: var(--muted-foreground); margin-top: 4px; }
@media (max-width: 900px) { .ps-grid { grid-template-columns: 1fr 1fr; grid-template-rows: 260px 200px; } .ps-tall { grid-column: 1 / -1; grid-row: auto; } .ps-charts { grid-template-columns: 1fr; } }
@media (max-width: 560px) { .ps-grid { grid-template-columns: 1fr; grid-template-rows: none; grid-auto-rows: 220px; } }

.laptop-reveal { height: 300vh; position: relative; }
.lr-sticky { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; perspective: 2000px; overflow: hidden; padding: 0 16px; }
.lr-glow { position: absolute; width: 900px; height: 600px; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in oklab, var(--primary) 35%, transparent), transparent 70%); filter: blur(40px); pointer-events: none; }
.lr-caption { display: flex; align-items: center; gap: 10px; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted-foreground); margin: 0; position: relative; }
.lr-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--primary); box-shadow: 0 0 0 0 var(--primary); animation: lr-pulse 1.8s infinite; }
@keyframes lr-pulse { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--primary) 70%, transparent); } 100% { box-shadow: 0 0 0 12px transparent; } }
.lr-after { font-size: 24px; font-weight: 500; text-align: center; margin: 0; position: relative; }
.laptop-stage { position: relative; width: min(880px, 86vw); transform-style: preserve-3d; will-change: transform; }
.laptop { position: relative; transform-style: preserve-3d; }
.laptop-lid { position: relative; transform-origin: center bottom; transform-style: preserve-3d; background: linear-gradient(160deg, var(--muted), var(--card)); border: 1px solid var(--border); border-radius: 18px 18px 4px 4px; padding: 2%; aspect-ratio: 16 / 10.4; box-shadow: 0 40px 100px -30px color-mix(in oklab, var(--primary) 55%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 12%, transparent); will-change: transform; }
.laptop-screen { position: relative; width: 100%; height: 100%; background: var(--background); border-radius: 6px; overflow: hidden; }
.laptop-screen > img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; transform-origin: top center; will-change: transform, opacity, filter; }
.screen-boot { position: absolute; inset: 0; display: grid; place-items: center; background: var(--background); }
.screen-boot img { width: 18%; filter: drop-shadow(0 0 24px var(--primary)); }
.screen-shine { position: absolute; inset: 0; width: 40%; background: linear-gradient(100deg, transparent, color-mix(in oklab, var(--foreground) 10%, transparent), transparent); pointer-events: none; }
.laptop-base { position: relative; height: 20px; width: 114%; margin-left: -7%; background: linear-gradient(var(--muted), var(--card)); border-radius: 2px 2px 20px 20px; border: 1px solid var(--border); }
.laptop-base span { position: absolute; left: 50%; top: 0; width: 16%; height: 6px; transform: translateX(-50%); background: var(--background); border-radius: 0 0 8px 8px; opacity: .7; }
.laptop-shadow { position: absolute; left: 0; right: 0; bottom: -40px; height: 40px; background: radial-gradient(closest-side, color-mix(in oklab, var(--background) 90%, transparent), transparent); filter: blur(8px); }
.lr-chip { position: absolute; display: grid; gap: 2px; min-width: 150px; padding: 12px 16px; border-radius: 14px; background: color-mix(in oklab, var(--card) 85%, transparent); border: 1px solid var(--border); backdrop-filter: blur(12px); box-shadow: 0 20px 40px -20px color-mix(in oklab, var(--primary) 50%, transparent); will-change: transform, opacity; }
.lr-chip small { font-size: 11px; color: var(--muted-foreground); text-transform: uppercase; letter-spacing: .08em; }
.lr-chip strong { font-size: 20px; }
.lr-chip em { font-style: normal; font-size: 12px; color: var(--spectre-teal, var(--primary)); }
@media (max-width: 760px) { .lr-chip { display: none; } .laptop-reveal { height: 220vh; } .lr-after { font-size: 17px; } }
.brand-dot { color: var(--primary); }
.spectre-brand { font-weight: 700; letter-spacing: -0.01em; }
.screen-boot > span { font-size: clamp(22px, 4vw, 44px); font-weight: 700; text-shadow: 0 0 30px color-mix(in oklab, var(--primary) 60%, transparent); }
@media (max-width: 760px) { .why-grid { grid-template-columns: 1fr; } .note-grid.four { grid-template-columns: 1fr 1fr; } }

#funds { border-top: 2px solid var(--primary); }
.fund-source-strip { display:flex; align-items:center; flex-wrap:wrap; gap:20px; padding:20px 0; border-block:1px solid var(--border); margin-bottom:20px; }
.fund-source-strip > span { display:flex; gap:8px; align-items:center; font-size:12px; color:var(--muted-foreground); }
.fund-source-strip svg { width:16px; color:var(--primary); }
.fund-source-strip > a { margin-left:auto; }
.risk-summary-table { width:100%; border-collapse:collapse; font-size:11px; text-align:left; font-variant-numeric:tabular-nums; }
.risk-summary-table th,.risk-summary-table td { padding:12px 0; border-bottom:1px solid var(--border); font-weight:400; }
.risk-summary-table thead { color:var(--muted-foreground); }
.risk-summary-table td { text-align:right; color:var(--foreground); font-weight:600; }
@media(max-width:760px){.fund-source-strip > a{margin-left:0}.fund-source-strip{gap:14px}}

/* Innovative layer: blueprint grid, glow, glass surfaces */
.spectre-page { position: relative; isolation: isolate; background:
  radial-gradient(60rem 30rem at 50% -8rem, color-mix(in oklab, var(--primary) 22%, transparent), transparent 70%),
  var(--background); }
.spectre-page::before { content: ""; position: absolute; inset: 0 0 auto; height: 1100px; z-index: -1; pointer-events: none;
  background-image: linear-gradient(color-mix(in oklab, var(--foreground) 6%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in oklab, var(--foreground) 6%, transparent) 1px, transparent 1px);
  background-size: 56px 56px; mask-image: radial-gradient(ellipse at 50% 0, #000 30%, transparent 75%); }
.spectre-nav { position: sticky; top: 0; z-index: 40; backdrop-filter: blur(14px); background: color-mix(in oklab, var(--background) 72%, transparent); }
.hero-intro h1 { font-weight: 600; letter-spacing: -0.035em; background: linear-gradient(180deg, var(--foreground) 40%, color-mix(in oklab, var(--foreground) 55%, transparent)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero-intro h1 span { background: linear-gradient(90deg, var(--primary), color-mix(in oklab, var(--primary) 55%, var(--foreground))); -webkit-background-clip: text; background-clip: text; color: transparent; }
.eyebrow { border: 1px solid color-mix(in oklab, var(--primary) 40%, transparent); background: color-mix(in oklab, var(--primary) 10%, transparent); border-radius: 999px; padding: 6px 12px; letter-spacing: .08em; }
.spectre-page h2 { letter-spacing: -0.03em; }
.hcard, .product-item, .workspace, .console, .fund-node, .fund-table {
  background: linear-gradient(160deg, color-mix(in oklab, var(--card) 92%, var(--foreground) 8%), var(--card)) !important;
  border: 1px solid color-mix(in oklab, var(--foreground) 10%, transparent) !important;
  box-shadow: inset 0 1px 0 color-mix(in oklab, var(--foreground) 8%, transparent), 0 20px 50px -30px color-mix(in oklab, var(--primary) 45%, transparent);
  border-radius: 14px; transition: border-color .25s, transform .25s; }
.hcard:hover, .product-item:hover { border-color: color-mix(in oklab, var(--primary) 55%, transparent) !important; transform: translateY(-2px); }
.big-number { background: linear-gradient(90deg, var(--foreground), var(--primary)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.spectre-page .cta { border-radius: 999px; }
.spectre-page .cta:first-child { box-shadow: 0 0 0 1px color-mix(in oklab, var(--primary) 60%, transparent), 0 10px 30px -8px color-mix(in oklab, var(--primary) 70%, transparent); }
.workflow-band { border-top: 1px solid color-mix(in oklab, var(--foreground) 8%, transparent); }
@media (prefers-reduced-motion: reduce) { .hcard, .product-item { transition: none; } .hcard:hover, .product-item:hover { transform: none; } }

/* Cinematic editorial layer: full-bleed media, oversized type and scroll-linked data. */
.page-progress { position: fixed; inset: 0 0 auto; height: 3px; z-index: 200; pointer-events: none; }
.page-progress > div { height: 100%; background: var(--primary); transform: scaleX(0); transform-origin: left center; box-shadow: 0 0 18px var(--primary); }
.hero-nav-wrap { position: relative; z-index: 60; height: 0; }
.hero-nav-wrap .spectre-nav { position: absolute; top: 18px; left: 0; right: 0; width: 100%; height: 68px; padding: 0 18px; border: 1px solid color-mix(in oklab, var(--foreground) 12%, transparent); border-radius: 18px; background: color-mix(in oklab, var(--background) 72%, transparent); box-shadow: 0 18px 60px color-mix(in oklab, var(--spectre-dark) 70%, transparent); backdrop-filter: blur(22px); }
.cinematic-hero { --hero-scroll: 0; position: relative; isolation: isolate; min-height: 1120px; padding: 0 0 72px; text-align: left; overflow: hidden; background: var(--spectre-dark); }
.hero-photo { position: absolute; inset: 0; z-index: -3; overflow: hidden; }
.hero-photo img { width: 100%; height: 100%; object-fit: cover; object-position: center; transform: translate3d(0, calc(var(--hero-scroll) * 54px), 0) scale(calc(1.05 + var(--hero-scroll) * .08)); transform-origin: 70% center; will-change: transform; animation: hero-photo-enter 1.4s cubic-bezier(.16,1,.3,1) both; }
.hero-vignette { position: absolute; inset: 0; z-index: -2; background: linear-gradient(90deg, var(--spectre-dark) 0%, color-mix(in oklab, var(--spectre-dark) 88%, transparent) 42%, transparent 78%), linear-gradient(0deg, var(--background) 0%, transparent 40%), linear-gradient(180deg, color-mix(in oklab, var(--spectre-dark) 65%, transparent), transparent 28%); }
.hero-layout { min-height: 780px; display: grid; grid-template-columns: minmax(0,1.25fr) minmax(270px,.55fr); gap: 40px; align-items: center; padding: 120px 0 175px; position: relative; z-index: 2; }
.hero-copy { max-width: 760px; transform: translateY(calc(var(--hero-scroll) * -42px)); opacity: calc(1 - var(--hero-scroll) * 1.1); }
.hero-copy > .eyebrow { animation: hero-copy-enter .8s .1s cubic-bezier(.16,1,.3,1) both; }
.cinematic-hero h1 { font-size: clamp(58px,6.2vw,92px); line-height: .98; letter-spacing: -.055em; margin: 24px 0; max-width: 850px; animation: hero-copy-enter 1s .18s cubic-bezier(.16,1,.3,1) both; }
.hero-copy > p:not(.hero-note) { margin: 0; max-width: 570px; font-size: 18px; line-height: 1.6; animation: hero-copy-enter .9s .3s cubic-bezier(.16,1,.3,1) both; }
.hero-copy .hero-connector { margin: 30px 0 0; max-width: 650px; justify-content: flex-start; animation: hero-copy-enter .9s .4s cubic-bezier(.16,1,.3,1) both; }
.hero-copy .hero-actions { justify-content: flex-start; margin-top: 26px; animation: hero-copy-enter .9s .48s cubic-bezier(.16,1,.3,1) both; }
.hero-copy .hero-note { justify-content: flex-start; margin: 14px 0 0; max-width: none; font-size: 11px; animation: hero-copy-enter .9s .55s cubic-bezier(.16,1,.3,1) both; }
.hero-mobile-connector { display: none; }
.hero-floating-card { align-self: end; justify-self: end; width: 300px; margin-bottom: 110px; padding: 20px; border: 1px solid color-mix(in oklab, var(--foreground) 16%, transparent); border-radius: 24px; background: color-mix(in oklab, var(--card) 76%, transparent); backdrop-filter: blur(22px); box-shadow: 0 30px 90px color-mix(in oklab, var(--spectre-dark) 85%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 12%, transparent); transform: translateY(calc(var(--hero-scroll) * -80px)); animation: hero-card-enter 1.1s .55s cubic-bezier(.16,1,.3,1) both; }
.hero-float-top,.hero-float-change,.hero-float-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.hero-float-top { color: var(--muted-foreground); font-size: 10px; }
.hero-float-top > span { display: flex; align-items: center; gap: 7px; color: var(--foreground); }
.hero-float-top i { width: 7px; height: 7px; border-radius: 50%; background: var(--spectre-teal); box-shadow: 0 0 12px var(--spectre-teal); }
.hero-float-top small { font-size: 9px; }
.hero-floating-card > strong { display: block; margin-top: 24px; font: 500 40px 'Space Grotesk',sans-serif; letter-spacing: -.04em; }
.hero-float-change { justify-content: flex-start; margin-top: 4px; }
.hero-float-change > span { color: var(--spectre-teal); font-weight: 600; font-size: 13px; }
.hero-float-change small { color: var(--muted-foreground); font-size: 10px; }
.hero-floating-card svg { width: 100%; height: 110px; margin: 20px 0 14px; overflow: visible; }
.hero-float-line { fill: none; stroke: var(--primary); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 600; stroke-dashoffset: 600; animation: chart-draw 1.8s 1s ease-out forwards; }
.hero-float-bench { fill: none; stroke: var(--muted-foreground); stroke-width: 1.5; stroke-dasharray: 5 5; opacity: .65; }
.hero-float-footer { padding-top: 14px; border-top: 1px solid var(--border); color: var(--muted-foreground); font-size: 9px; }
.hero-float-footer span { display: flex; align-items: center; gap: 5px; }
.hero-float-footer svg { width: 12px; height: 12px; margin: 0; }
.hero-data-dock { position: relative; z-index: 3; margin-top: -115px; }
.hero-data-dock .hero-charts { margin-top: 0; }
.hero-data-dock .hcard { background: color-mix(in oklab, var(--card) 86%, transparent); backdrop-filter: blur(18px); }
.hero-scroll-cue { position: absolute; right: 28px; bottom: 24px; display: flex; align-items: center; gap: 10px; color: var(--muted-foreground); font-size: 10px; text-transform: uppercase; letter-spacing: .12em; }
.hero-scroll-cue svg { width: 15px; animation: scroll-cue 1.8s ease-in-out infinite; }
@keyframes hero-photo-enter { from { opacity: 0; transform: scale(1.16); } to { opacity: 1; } }
@keyframes hero-copy-enter { from { opacity: 0; transform: translateY(36px); filter: blur(8px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes hero-card-enter { from { opacity: 0; transform: translateY(60px) rotateY(-8deg) scale(.94); } to { opacity: 1; } }
@keyframes chart-draw { to { stroke-dashoffset: 0; } }
@keyframes scroll-cue { 0%,100% { transform: translateY(-2px); } 50% { transform: translateY(5px); } }

/* Sticky scrollytelling: three chapters, one continuous visual scene. */
.immersive-story { --story-progress: 0; height: 320vh; position: relative; background: var(--spectre-dark); }
.story-sticky { position: sticky; top: 0; height: 100vh; min-height: 700px; overflow: hidden; isolation: isolate; }
.story-photo { position: absolute; inset: -5%; z-index: -3; }
.story-photo img { width: 100%; height: 100%; object-fit: cover; transform: translate3d(0,calc(var(--story-progress) * -30px),0) scale(calc(1.08 + var(--story-progress) * .08)); will-change: transform; }
.story-shade { position: absolute; inset: 0; z-index: -2; background: linear-gradient(90deg, color-mix(in oklab, var(--spectre-dark) 97%, transparent) 0%, color-mix(in oklab, var(--spectre-dark) 88%, transparent) 42%, color-mix(in oklab, var(--spectre-dark) 52%, transparent) 100%), linear-gradient(0deg, var(--spectre-dark), transparent 35%); }
.story-inner { height: 100%; display: grid; grid-template-columns: .8fr 1.2fr; gap: 80px; align-items: center; }
.story-intro h2 { font-size: 52px; line-height: 1.04; margin: 22px 0; }
.story-intro > p { max-width: 420px; color: var(--muted-foreground); font-size: 14px; line-height: 1.8; }
.story-steps { display: grid; margin-top: 36px; }
.story-steps button { display: flex; align-items: center; gap: 14px; padding: 16px 0; border: 0; border-bottom: 1px solid var(--border); background: transparent; color: var(--muted-foreground); text-align: left; cursor: pointer; font: 500 13px 'DM Sans',sans-serif; transition: color .25s,padding-left .25s; }
.story-steps button span { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--border); border-radius: 50%; font-size: 9px; transition: background .25s,border-color .25s; }
.story-steps button[aria-pressed=true] { color: var(--foreground); padding-left: 8px; }
.story-steps button[aria-pressed=true] span { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
.story-stage { position: relative; min-height: 560px; }
.story-panel { position: absolute; inset: 0; margin: auto; max-width: 600px; min-height: 500px; padding: 32px; border: 1px solid color-mix(in oklab, var(--foreground) 14%, transparent); border-radius: 28px; background: color-mix(in oklab, var(--card) 84%, transparent); backdrop-filter: blur(24px); box-shadow: 0 40px 120px color-mix(in oklab, var(--spectre-dark) 88%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 10%, transparent); opacity: 0; transform: translateY(60px) scale(.96); pointer-events: none; transition: opacity .55s ease,transform .7s cubic-bezier(.16,1,.3,1); }
.story-panel.active { opacity: 1; transform: none; pointer-events: auto; }
.story-card-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; color: var(--muted-foreground); font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
.story-card-top small { font-size: 9px; text-transform: none; letter-spacing: 0; }
.story-value { display: block; margin-top: 28px; font: 500 64px 'Space Grotesk',sans-serif; letter-spacing: -.05em; }
.story-change { display: block; color: var(--spectre-teal); font-size: 13px; margin-top: 2px; }
.story-line { width: 100%; height: 150px; margin: 30px 0 20px; overflow: visible; }
.story-primary-line { fill: none; stroke: var(--primary); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 600; stroke-dashoffset: 600; }
.story-panel.active .story-primary-line { animation: chart-draw 1.4s .2s ease-out forwards; }
.story-benchmark { fill: none; stroke: var(--muted-foreground); stroke-width: 1.5; stroke-dasharray: 5 5; opacity: .6; }
.story-source-pills { display: flex; flex-wrap: wrap; gap: 8px; }
.story-source-pills span { border: 1px solid var(--border); background: var(--muted); border-radius: 999px; padding: 7px 11px; font-size: 10px; color: var(--muted-foreground); }
.story-panel > p:last-child { color: var(--muted-foreground); font-size: 12px; line-height: 1.7; margin-top: 22px; }
.story-panel h3 { font-size: 36px; line-height: 1.1; margin: 26px 0; }
.story-fund-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0; border-block: 1px solid var(--border); font-size: 12px; }
.story-fund-meta span { color: var(--primary); font-weight: 700; }
.story-fund-meta strong { font-weight: 500; }
.story-look-bars { display: grid; gap: 20px; margin: 28px 0 20px; }
.story-look-bars > div { display: grid; grid-template-columns: 105px 1fr 45px; align-items: center; gap: 12px; font-size: 11px; }
.story-look-bars > div > div { position: relative; height: 30px; }
.story-look-bars i,.story-look-bars em { position: absolute; left: 0; display: block; border-radius: 4px; transform-origin: left; }
.story-look-bars i { top: 0; height: 13px; background: var(--primary); }
.story-look-bars em { bottom: 0; height: 7px; background: var(--muted-foreground); opacity: .55; }
.story-panel.active .story-look-bars i,.story-panel.active .story-look-bars em { animation: bar-grow .9s .25s cubic-bezier(.16,1,.3,1) both; }
.story-look-bars strong { text-align: right; }
.story-risk-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.story-risk-table th,.story-risk-table td { padding: 13px 0; border-bottom: 1px solid var(--border); text-align: left; font-weight: 400; }
.story-risk-table td { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
.story-monte { margin-top: 20px; color: var(--muted-foreground); font-size: 10px; }
.story-monte .line-chart { height: 105px; margin-top: 8px; }
.story-scroll-hint { position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 9px; color: var(--muted-foreground); font-size: 9px; text-transform: uppercase; letter-spacing: .12em; }
.story-scroll-hint span { width: 28px; height: 1px; background: var(--primary); }
@keyframes bar-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }

/* More dimensional entrances, without continuous distracting motion. */
.reveal { transform: translateY(42px) scale(.985); filter: blur(6px); transition: opacity .75s ease,transform .9s cubic-bezier(.16,1,.3,1),filter .75s ease; }
.reveal.is-visible { transform: none; filter: none; }
.reveal.is-visible .chart-line { stroke-dasharray: 1000; stroke-dashoffset: 1000; animation: chart-draw 1.4s .15s ease-out forwards; }
.reveal.is-visible .look-bar,.reveal.is-visible .risk-bar-row rect:last-child { transform-origin: left; animation: bar-grow .9s .25s cubic-bezier(.16,1,.3,1) both; }
@supports (animation-timeline: view()) {
  .ps-photo { animation: photo-mask linear both; animation-timeline: view(); animation-range: entry 0% entry 90%; }
  .ps-photo img { animation: photo-parallax linear both; animation-timeline: view(); animation-range: entry 0% exit 100%; }
}
@keyframes photo-mask { from { clip-path: inset(10% 6% 10% 6% round 28px); opacity: .55; } to { clip-path: inset(0 round 18px); opacity: 1; } }
@keyframes photo-parallax { from { transform: translateY(-3%) scale(1.12); } to { transform: translateY(3%) scale(1.03); } }

@media (max-width: 1050px) {
  .cinematic-hero h1 { font-size: 64px; }
  .hero-layout { grid-template-columns: minmax(0,1fr) 260px; gap: 24px; }
  .hero-copy .hero-connector { max-width: 560px; }
  .hero-copy .hc-col { min-width: 110px; }
  .hero-floating-card { width: 260px; }
  .story-inner { gap: 40px; }
  .story-intro h2 { font-size: 42px; }
  .story-panel { padding: 26px; }
}
@media (max-width: 760px) {
  .hero-nav-wrap { height: 74px; }
  .hero-nav-wrap .spectre-nav { position: relative; top: 8px; height: 60px; padding: 0 12px; border-radius: 16px; }
  .cinematic-hero { min-height: 0; padding-bottom: 64px; }
  .hero-photo { inset: 0 0 auto; height: 760px; }
  .hero-photo img { object-position: 64% center; transform: scale(1.06); }
  .hero-vignette { inset: 0 0 auto; height: 900px; background: linear-gradient(90deg,color-mix(in oklab,var(--spectre-dark) 95%,transparent),color-mix(in oklab,var(--spectre-dark) 45%,transparent)),linear-gradient(0deg,var(--background) 0%,transparent 60%); }
  .hero-layout { display: block; min-height: 700px; padding: 58px 0 34px; }
  .hero-copy { max-width: 100%; transform: none; opacity: 1; }
  .cinematic-hero h1 { font-size: 46px; line-height: 1.02; margin: 22px 0; }
  .hero-copy > p:not(.hero-note) { max-width: 340px; font-size: 15px; }
  .hero-copy .hero-connector,.hero-floating-card { display: none; }
  .hero-mobile-connector { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 26px; color: var(--muted-foreground); font-size: 10px; }
  .hero-mobile-connector svg { width: 12px; color: var(--primary); }
  .hero-mobile-connector strong { color: var(--foreground); }
  .hero-copy .hero-actions { justify-content: flex-start; }
  .hero-copy .hero-note { max-width: 320px; line-height: 1.5; }
  .hero-data-dock { margin-top: 0; }
  .hero-scroll-cue { display: none; }
  .immersive-story { height: auto; }
  .story-sticky { position: relative; height: auto; min-height: 0; padding: 76px 0; }
  .story-photo { inset: 0; }
  .story-photo img { transform: scale(1.08); }
  .story-shade { background: color-mix(in oklab,var(--spectre-dark) 86%,transparent); }
  .story-inner { display: grid; grid-template-columns: 1fr; gap: 38px; }
  .story-intro h2 { font-size: 38px; }
  .story-steps,.story-scroll-hint { display: none; }
  .story-stage { display: grid; gap: 20px; min-height: 0; }
  .story-panel { position: relative; inset: auto; min-height: 0; padding: 24px; opacity: 1; transform: none; pointer-events: auto; border-radius: 22px; }
  .story-value { font-size: 48px; }
  .story-panel h3 { font-size: 29px; }
  .story-look-bars > div { grid-template-columns: 82px 1fr 38px; gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .page-progress { display: none; }
  .hero-photo img,.hero-copy,.hero-floating-card { transform: none !important; opacity: 1; animation: none !important; }
  .hero-copy > *,.hero-float-line,.hero-scroll-cue svg { animation: none !important; }
  .hero-float-line { stroke-dashoffset: 0; }
  .immersive-story { height: auto; }
  .story-sticky { position: relative; height: auto; min-height: 0; padding: 90px 0; }
  .story-photo img { transform: none; }
  .story-inner { grid-template-columns: 1fr; gap: 40px; }
  .story-steps,.story-scroll-hint { display: none; }
  .story-stage { display: grid; gap: 20px; min-height: 0; }
  .story-panel { position: relative; opacity: 1; transform: none; pointer-events: auto; }
  .story-primary-line { stroke-dashoffset: 0; }
  .reveal,.reveal.is-visible { transform: none; filter: none; }
  .reveal.is-visible .chart-line,.reveal.is-visible .look-bar,.reveal.is-visible .risk-bar-row rect:last-child,.ps-photo,.ps-photo img { animation: none !important; }
}

/* Stake-inspired light editorial direction, scoped to the public landing page only. */
.spectre-page {
  --background: oklch(0.985 0 0);
  --foreground: oklch(0.17 0 0);
  --card: oklch(1 0 0);
  --card-foreground: var(--foreground);
  --muted: oklch(0.955 0 0);
  --muted-foreground: oklch(0.46 0 0);
  --accent: oklch(0.95 0.018 27);
  --accent-foreground: var(--foreground);
  --border: oklch(0.875 0 0);
  --spectre-dark: oklch(0.975 0 0);
  --spectre-dark-muted: oklch(0.46 0 0);
  --spectre-dark-line: oklch(0.875 0 0);
  --spectre-teal: oklch(0.55 0.13 165);
  --spectre-blue: oklch(0.55 0.11 245);
  --spectre-gold: oklch(0.62 0.13 85);
  --spectre-chart-fill: oklch(0.55 0.24 27 / .1);
  --spectre-shadow: 0 24px 70px oklch(0.2 0 0 / .1);
  --landing-ink: oklch(0.17 0 0);
  --landing-paper: oklch(0.985 0 0);
  --landing-dark-muted: oklch(0.7 0 0);
  --landing-dark-line: oklch(0.32 0 0);
  background: var(--background);
  color: var(--foreground);
}
.spectre-page::before { opacity: .45; }
.spectre-container { width: min(1240px,calc(100% - 80px)); }
.spectre-page .section-pad { padding-top: 120px; padding-bottom: 120px; }
.section-heading { margin-bottom: 54px; }
.section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-family: 'Iowan Old Style','Baskerville',Georgia,serif; font-size: 50px; font-weight: 500; letter-spacing: -.035em; }
.section-heading > p { max-width: 390px; font-size: 15px; }
.product-item { padding: 38px; }
.product-grid,.research-grid,.steps-row,.dash-grid { gap: 28px; }
.hcard,.product-item,.workspace,.console,.fund-node,.fund-table { box-shadow: inset 0 1px 0 color-mix(in oklab,var(--foreground) 4%,transparent),0 24px 65px -38px color-mix(in oklab,var(--foreground) 35%,transparent); }
.hcard:hover,.product-item:hover { transform: translateY(-4px); }
.spectre-page .tape { background: var(--card); }
.hero-nav-wrap .spectre-nav { top: 24px; height: 72px; border-radius: 999px; padding: 0 14px 0 24px; background: color-mix(in oklab,var(--card) 90%,transparent); border-color: color-mix(in oklab,var(--foreground) 10%,transparent); box-shadow: 0 12px 40px color-mix(in oklab,var(--foreground) 8%,transparent); }
.hero-nav-wrap .spectre-brand { color: var(--landing-ink); }
.hero-nav-wrap .nav-links { padding: 8px 18px; border-radius: 999px; background: var(--muted); }
.hero-nav-wrap .nav-links a { color: var(--foreground); }
.hero-nav-wrap .nav-links a:hover { color: var(--primary); }
.cinematic-hero { min-height: 0; padding-bottom: 100px; background: var(--background); }
.hero-layout { display: block; min-height: 1320px; padding: 170px 0 600px; }
.hero-copy { max-width: 1100px; margin: 0 auto; text-align: center; }
.cinematic-hero h1 { max-width: 1100px; margin: 28px auto; font-family: 'Iowan Old Style','Baskerville',Georgia,serif; font-size: clamp(68px,7vw,104px); font-weight: 500; line-height: .94; letter-spacing: -.055em; background: none; color: var(--foreground); -webkit-text-fill-color: var(--foreground); }
.cinematic-hero h1 span { background: none; color: var(--primary); -webkit-text-fill-color: var(--primary); font-style: italic; }
.hero-copy > p:not(.hero-note) { max-width: 650px !important; margin: 0 auto !important; font-size: 19px; }
.hero-copy .hero-connector { display: none; }
.hero-mobile-connector { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px; margin-top: 30px; color: var(--muted-foreground); font-size: 11px; animation: hero-copy-enter .9s .4s cubic-bezier(.16,1,.3,1) both; }
.hero-mobile-connector svg { width: 13px; color: var(--primary); }
.hero-mobile-connector strong { color: var(--foreground); }
.hero-copy .hero-actions { justify-content: center; margin-top: 30px; }
.hero-copy .hero-note { justify-content: center; margin: 16px auto 0; }
.hero-photo { inset: 790px 40px auto; height: 540px; border-radius: 36px; z-index: -2; }
.hero-photo img { object-position: center 38%; transform-origin: center; }
.hero-vignette { inset: 790px 40px auto; height: 540px; border-radius: 36px; z-index: -1; background: linear-gradient(180deg,transparent 55%,color-mix(in oklab,var(--landing-ink) 28%,transparent)); }
.hero-floating-card { position: absolute; right: 7%; bottom: 145px; width: 310px; margin: 0; background: color-mix(in oklab,var(--card) 88%,transparent); border-color: color-mix(in oklab,var(--card) 60%,transparent); box-shadow: 0 30px 90px color-mix(in oklab,var(--landing-ink) 24%,transparent); }
.hero-data-dock { margin-top: -105px; }
.hero-data-dock .hcard { background: color-mix(in oklab,var(--card) 94%,transparent); }
.hero-scroll-cue { color: var(--muted-foreground); }

.immersive-story { background: var(--background); }
.story-sticky { background: var(--background); }
.story-photo { inset: 0 0 0 42%; }
.story-shade { background: linear-gradient(90deg,var(--background) 0%,var(--background) 42%,color-mix(in oklab,var(--background) 68%,transparent) 100%); }
.story-intro h2 { font-size: 58px; }
.story-panel { background: color-mix(in oklab,var(--card) 92%,transparent); border-color: color-mix(in oklab,var(--foreground) 12%,transparent); box-shadow: 0 40px 110px color-mix(in oklab,var(--landing-ink) 18%,transparent); }
.story-steps button { color: var(--muted-foreground); }
.story-steps button[aria-pressed=true] { color: var(--foreground); }
.story-source-pills span { background: var(--card); }
.workspace-sidebar { background: var(--landing-ink); color: var(--landing-paper); }
.workspace-sidebar .spectre-brand { color: var(--landing-paper); }
.workspace-sidebar small,.sidebar-bottom { color: var(--landing-dark-muted); }
.sidebar-bottom { border-color: var(--landing-dark-line); }
.spectre-page .workspace-tabs button { color: var(--landing-dark-muted); }
.spectre-page .workspace-tabs button[aria-pressed=true] { color: var(--primary-foreground); }
.features-band { color: var(--foreground); }
.features-band .eyebrow,.features-band .section-heading > p { color: var(--muted-foreground); }
.ps-photo figcaption { background: linear-gradient(transparent,color-mix(in oklab,var(--landing-ink) 90%,transparent)); color: var(--landing-paper); }
.ps-photo figcaption span { color: var(--landing-dark-muted); }
.start-band { color: var(--primary-foreground); }
.spectre-page .start-cta { background: var(--landing-ink); color: var(--landing-paper); }
.start-band .hero-actions .cta:not(.start-cta) { color: var(--landing-ink); border-color: var(--card); }

@media (max-width: 1050px) {
  .hero-layout { padding-top: 155px; }
  .cinematic-hero h1 { font-size: 76px; }
  .hero-photo,.hero-vignette { left: 24px; right: 24px; }
  .hero-floating-card { right: 9%; }
  .story-intro h2 { font-size: 46px; }
}
@media (max-width: 760px) {
  .spectre-container { width: calc(100% - 36px); }
  .spectre-page .section-pad { padding-top: 82px; padding-bottom: 82px; }
  .section-heading { margin-bottom: 36px; }
  .section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-size: 38px; }
  .product-item { padding: 26px 22px; }
  .hero-nav-wrap { height: 82px; }
  .hero-nav-wrap .spectre-nav { top: 10px; height: 62px; padding: 0 10px 0 16px; }
  .hero-layout { min-height: 1030px; padding: 64px 0 440px; }
  .hero-copy { text-align: left; }
  .cinematic-hero h1 { margin: 24px 0; font-size: 50px; line-height: .98; }
  .hero-copy > p:not(.hero-note) { margin: 0 !important; font-size: 16px; }
  .hero-mobile-connector { justify-content: flex-start; font-size: 10px; }
  .hero-copy .hero-actions,.hero-copy .hero-note { justify-content: flex-start; }
  .hero-photo,.hero-vignette { inset: 600px 18px auto; height: 350px; border-radius: 24px; }
  .hero-photo img { object-position: 64% center; }
  .hero-data-dock { margin-top: -65px; }
  .story-photo { inset: 0; }
  .story-shade { background: color-mix(in oklab,var(--background) 88%,transparent); }
  .story-panel { background: color-mix(in oklab,var(--card) 95%,transparent); }
}
@media (prefers-reduced-motion: reduce) {
  .hcard:hover,.product-item:hover { transform: none; }
}

/* Nike-inspired product direction: bold type, simple navigation, no investor portraits. */
.spectre-page { background: var(--landing-paper); }
.spectre-page::before { display: none; }
.spectre-container { width: min(1320px,calc(100% - 64px)); }
.spectre-page .eyebrow { border: 0; border-radius: 0; padding: 0; background: transparent; letter-spacing: .14em; }
.hero-nav-wrap { height: auto; }
.hero-nav-wrap .spectre-nav { position: relative; inset: auto; width: 100%; height: 78px; padding: 0; border: 0; border-bottom: 1px solid var(--border); border-radius: 0; background: var(--card); box-shadow: none; backdrop-filter: none; }
.hero-nav-wrap .nav-links { gap: 28px; padding: 0; border-radius: 0; background: transparent; }
.hero-nav-wrap .nav-links a { color: var(--foreground); font-size: 13px; font-weight: 500; }
.spectre-page .hero-nav-wrap .cta { height: 42px; padding: 0 20px; box-shadow: none; }
.spectre-page .hero-nav-wrap .cta:first-child { background: var(--foreground); color: var(--background); border-color: var(--foreground); }
.cinematic-hero { padding: 0 0 110px; overflow: hidden; background: var(--landing-paper); }
.hero-layout { display: block; min-height: 0; padding: 78px 0 64px; }
.hero-copy { max-width: 1120px; margin: 0 auto; text-align: center; transform: translateY(calc(var(--hero-scroll) * -20px)); opacity: 1; }
.cinematic-hero h1 { max-width: 1120px; margin: 24px auto; font-family: 'Space Grotesk',sans-serif; font-size: 80px; font-weight: 700; line-height: 1; letter-spacing: 0; text-transform: uppercase; background: none; color: var(--foreground); -webkit-text-fill-color: var(--foreground); }
.cinematic-hero h1 span { font-style: normal; background: none; color: var(--primary); -webkit-text-fill-color: var(--primary); }
.hero-copy > p:not(.hero-note) { max-width: 610px !important; margin: 0 auto !important; font-size: 18px; line-height: 1.55; }
.hero-copy .hero-mobile-connector { justify-content: center; margin-top: 26px; text-transform: uppercase; letter-spacing: .05em; }
.hero-copy .hero-actions { justify-content: center; margin-top: 28px; }
.spectre-page .hero-copy .hero-actions .cta { min-width: 174px; height: 48px; border-radius: 999px; font-weight: 600; box-shadow: none; }
.spectre-page .hero-copy .hero-actions .cta:first-child { background: var(--foreground); color: var(--background); border-color: var(--foreground); }
.spectre-page .hero-copy .hero-actions .cta:first-child:hover { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground); }
.hero-copy .hero-note { justify-content: center; margin: 16px auto 0; }
.hero-showcase { position: relative; isolation: isolate; height: 470px; min-height: 0; max-width: 1240px; margin: 0 auto; overflow: hidden; background: var(--landing-ink); color: var(--landing-paper); }
.hero-showcase-grid { position: absolute; inset: 0; z-index: -1; background-image: linear-gradient(color-mix(in oklab,var(--landing-paper) 8%,transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in oklab,var(--landing-paper) 8%,transparent) 1px,transparent 1px); background-size: 72px 72px; mask-image: linear-gradient(to bottom,var(--landing-ink),transparent 88%); }
.hero-showcase-top,.hero-showcase-bottom { position: absolute; z-index: 3; left: 32px; right: 32px; display: flex; align-items: center; justify-content: space-between; gap: 20px; font-size: 10px; font-weight: 600; letter-spacing: .14em; }
.hero-showcase-top { top: 28px; }
.hero-showcase-bottom { bottom: 26px; justify-content: flex-start; gap: 34px; color: var(--landing-dark-muted); }
.hero-showcase-title { position: absolute; z-index: 1; top: 90px; left: 40px; font-family: 'Space Grotesk',sans-serif; font-size: 80px; font-weight: 600; line-height: 1; letter-spacing: 0; color: var(--landing-paper); white-space: nowrap; }
.hero-showcase-title span { color: var(--primary); }
.hero-showcase-chart { position: absolute; z-index: 0; inset: auto 0 38px; width: 100%; height: 64%; overflow: visible; transform: translateY(calc(var(--hero-scroll) * -22px)); }
.hero-showcase-line { fill: none; stroke: var(--primary); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1800; stroke-dashoffset: 1800; animation: chart-draw 2s .35s cubic-bezier(.16,1,.3,1) forwards; }
.hero-showcase-benchmark { fill: none; stroke: var(--landing-dark-muted); stroke-width: 2; stroke-dasharray: 8 10; vector-effect: non-scaling-stroke; opacity: .55; }
.hero-floating-card { position: absolute; z-index: 2; right: 5%; bottom: 76px; width: 320px; margin: 0; padding: 22px; border: 0; border-radius: 0; background: var(--card); color: var(--foreground); box-shadow: none; backdrop-filter: none; transform: translateY(calc(var(--hero-scroll) * -48px)); }
.hero-floating-card > strong { font-size: 42px; }
.hero-data-dock { margin-top: 28px; }
.hero-data-dock .hero-charts { gap: 20px; }
.hero-data-dock .hcard { border: 0; border-radius: 0; background: var(--muted); box-shadow: none; backdrop-filter: none; }
.hero-scroll-cue { display: none; }
.section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-family: 'Space Grotesk',sans-serif; font-weight: 600; letter-spacing: -.055em; }
.section-heading h2,.section-copy h2 { font-size: 52px; }
.hcard,.product-item,.workspace,.console,.fund-node,.fund-table { border-radius: 4px; box-shadow: none; }
.product-item { border-color: transparent !important; background: var(--muted) !important; }
.hcard:hover,.product-item:hover { transform: none; border-color: transparent !important; }
.ps-product-shot { background: var(--landing-ink); }
.ps-product-shot img { object-position: top left; }
@media (max-width: 1050px) {
  .hero-nav-wrap .nav-links { display: none; }
  .cinematic-hero h1 { font-size: 60px; }
  .hero-showcase { margin: 0 32px; }
  .hero-showcase-title { font-size: 60px; }
}
@media (max-width: 760px) {
  .spectre-container { width: calc(100% - 32px); }
  .hero-nav-wrap { height: auto; }
  .hero-nav-wrap .spectre-nav { position: relative; top: auto; height: 68px; padding: 0; border-radius: 0; }
  .hero-layout { min-height: 0; padding: 58px 0 46px; }
  .hero-copy { text-align: left; }
  .cinematic-hero h1 { margin: 22px 0; font-size: 38px; line-height: 1.12; letter-spacing: 0; }
  .hero-copy > p:not(.hero-note) { margin: 0 !important; font-size: 16px; }
  .hero-copy .hero-mobile-connector,.hero-copy .hero-actions,.hero-copy .hero-note { justify-content: flex-start; }
  .hero-copy .hero-actions { flex-wrap: wrap; }
  .spectre-page .hero-copy .hero-actions .cta { min-width: 0; }
  .hero-showcase { height: 360px; min-height: 0; margin: 0 12px; }
  .hero-showcase-top { top: 20px; left: 18px; right: 18px; font-size: 8px; }
  .hero-showcase-top span:last-child { display: none; }
  .hero-showcase-title { top: 78px; left: 20px; font-size: 46px; }
  .hero-showcase-chart { bottom: 42px; height: 58%; }
  .hero-floating-card { display: none; }
  .hero-showcase-bottom { left: 18px; right: 18px; bottom: 18px; gap: 14px; overflow: hidden; font-size: 7px; white-space: nowrap; }
  .hero-data-dock { margin-top: 18px; }
  .section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-size: 38px; }
  .cinematic-hero { padding-bottom: 76px; }
}
@media (prefers-reduced-motion: reduce) {
  .hero-copy,.hero-floating-card,.hero-showcase-chart { transform: none !important; }
  .hero-showcase-line { animation: none; stroke-dashoffset: 0; }
}

/* Clean public presentation: quiet surfaces, consistent rhythm, restrained motion. */
.spectre-page * { letter-spacing: 0; }
.spectre-page { --landing-surface: var(--card); --landing-rule: color-mix(in oklab,var(--foreground) 10%,transparent); }
.spectre-page .spectre-container { width: min(1200px,calc(100% - 64px)); }
.hero-intro::before,.lr-glow { display: none; }
.hero-layout { padding: 64px 0 46px; }
.hero-copy { transform: none; }
.hero-copy > .eyebrow { color: var(--muted-foreground); font-size: 11px; }
.hero-copy .hero-mobile-connector { margin-top: 22px; text-transform: none; font-size: 12px; }
.hero-copy .hero-note { color: var(--muted-foreground); }
.spectre-page .cta,.spectre-page .cta:first-child { box-shadow: none; }
.spectre-page .hero-nav-wrap .nav-actions .cta:first-child { background: transparent; color: var(--foreground); }
.hero-nav-wrap .spectre-nav { height: 76px; background: var(--landing-paper); border-color: var(--landing-rule); }
.hero-nav-wrap .nav-links { gap: 24px; }
.hero-nav-wrap .nav-links a { color: var(--muted-foreground); transition: color .18s ease; }
.hero-nav-wrap .nav-links a:hover { color: var(--foreground); }
.spectre-page .tape { background: var(--muted); border-color: var(--landing-rule); padding-block: 10px; }
.hero-showcase { border-radius: 8px; }
.hero-showcase-grid { opacity: .4; }
.hero-showcase-top,.hero-showcase-bottom { color: var(--landing-dark-muted); font-size: 10px; }
.hero-showcase-chart { width: 65%; height: 48%; bottom: 64px; }
.hero-floating-card { right: 36px; bottom: 84px; width: 300px; border-radius: 8px; transform: none; }
.hero-float-top i { box-shadow: none; }
.hero-floating-card > strong { letter-spacing: 0; }
.hero-data-dock { margin-top: 32px; }
.hero-data-dock .hero-charts { grid-template-columns: 1.4fr 1fr 1fr; gap: 0; }
.spectre-page .hcard,.spectre-page .product-item,.spectre-page .workspace,.spectre-page .console,.spectre-page .fund-node { background: var(--landing-surface) !important; border: 1px solid var(--landing-rule) !important; border-radius: 8px; box-shadow: none; }
.spectre-page .fund-table { background: transparent !important; border: 0 !important; border-radius: 0; box-shadow: none; }
.spectre-page .hero-data-dock .hcard { border: 0 !important; border-radius: 0; padding: 24px; }
.spectre-page .hero-data-dock .hcard + .hcard { border-left: 1px solid var(--landing-rule) !important; }
.spectre-page .hero-data-dock .hcard-wide { grid-column: auto; }
.hero-data-dock .hcard-head { min-height: 25px; gap: 8px; }
.hcard-legend { flex-wrap: wrap; gap: 8px 12px; font-size: 10px; }
.spectre-page .section-pad { padding-block: 96px; }
.section-heading { gap: 48px; margin-bottom: 40px; }
.section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-size: 44px; line-height: 1.14; letter-spacing: 0; }
.section-heading > div { max-width: 650px; }
.section-heading > p { font-size: 14px; line-height: 1.75; }
#funds { border-top: 1px solid var(--landing-rule); }
.fund-source-strip { gap: 20px; border-color: var(--landing-rule); }
.product-item { padding: 28px; }
.fund-table td,.fund-table th { padding-block: 15px; }
.spectre-page .overlap { background: var(--muted); border-radius: 0; padding: 32px; }
.spectre-page .look-chart { background: transparent; border: 0; border-radius: 0; padding: 24px 0 0; }
.look-row { padding-block: 16px; }
.workflow-band { background: var(--muted); border-color: var(--landing-rule); }
.workflow-grid,.connect-grid { gap: 64px; }
.why-item { background: transparent; border: 0; border-top: 1px solid var(--landing-rule); border-radius: 0; padding: 24px 0; }
.why-grid { gap: 36px; }
.big-number { background: none; color: var(--foreground); -webkit-text-fill-color: var(--foreground); }
.metrics-strip { padding-block: 32px; border-block: 1px solid var(--landing-rule); }
.story-panel { background: var(--card); border-radius: 8px; box-shadow: none; backdrop-filter: none; }
.story-photo { opacity: .25; }
.story-intro h2 { font-size: 44px; }
.story-panel h3,.story-value { letter-spacing: 0; }
.ps-photo { border-radius: 8px; }
.lr-chip { border-radius: 8px; box-shadow: none; background: var(--card); backdrop-filter: none; }
.lr-chip small,.lr-caption { letter-spacing: 0; }
.laptop-lid { box-shadow: var(--spectre-shadow); }
.lr-dot { animation: none; }
.screen-boot > span { text-shadow: none; }
.spectre-page .reveal { transform: translateY(18px); filter: none; transition: opacity .55s ease,transform .55s ease; }
.spectre-page .reveal.is-visible { transform: none; }
.spectre-page .start-band { background: var(--landing-ink); color: var(--landing-paper); }
.spectre-page .start-cta { background: var(--landing-paper); color: var(--landing-ink); }
.spectre-page .start-band .cta:not(.start-cta) { color: var(--landing-paper); border-color: var(--landing-dark-line); background: transparent; }
.spectre-footer { padding-top: 48px; }
.footer-top { align-items: flex-start; }
.footer-links { flex-wrap: wrap; justify-content: flex-end; max-width: 520px; gap: 16px 24px; }
.start-inner .hero-actions { flex-wrap: wrap; flex-shrink: 0; }
@media (max-width:1050px) {
  .hero-showcase-chart { width: 55%; }
  .hero-floating-card { width: 260px; right: 24px; }
  .section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-size: 38px; }
  .hero-data-dock .hero-charts { grid-template-columns: 1fr 1fr; }
  .spectre-page .hero-data-dock .hcard-wide { grid-column: 1 / -1; border-bottom: 1px solid var(--landing-rule) !important; }
  .spectre-page .hero-data-dock .hcard:nth-child(2) { border-left: 0 !important; }
  .workflow-grid,.connect-grid { gap: 36px; }
  .start-inner { flex-direction: column; align-items: flex-start; gap: 24px; }
}
@media (max-width:760px) {
  .spectre-page .spectre-container { width: calc(100% - 40px); }
  .hero-layout { padding: 42px 0 34px; }
  .hero-nav-wrap .spectre-nav { height: 68px; }
  .hero-copy > p:not(.hero-note) br { display: none; }
  .hero-showcase { height: 320px; margin-inline: 20px; }
  .hero-showcase-chart { width: 100%; height: 46%; bottom: 50px; }
  .hero-showcase-bottom { white-space: normal; flex-wrap: wrap; gap: 8px 16px; font-size: 8px; }
  .hero-data-dock .hero-charts { grid-template-columns: 1fr; }
  .spectre-page .hero-data-dock .hcard { padding-inline: 0; }
  .spectre-page .hero-data-dock .hcard + .hcard { border-left: 0 !important; border-top: 1px solid var(--landing-rule) !important; }
  .spectre-page .section-pad { padding-block: 64px; }
  .section-heading { gap: 20px; margin-bottom: 28px; }
  .section-heading h2,.section-copy h2,.story-intro h2,.start-inner h2 { font-size: 32px; }
  .spectre-page .overlap { padding: 24px 20px; }
  .product-item { padding: 24px 18px; }
  .why-grid { gap: 8px; }
  .footer-links { justify-content: flex-start; }
  .hero-copy .hero-note { font-size: 11px; }
  .hero-copy .hero-actions { gap: 8px; }
  .hero-showcase-title { font-size: 42px; }
}
@media (max-width:360px) { .cinematic-hero h1 { font-size: 32px; } }
@media (prefers-reduced-motion:reduce) { .spectre-page .reveal { transform: none; transition: none; } }

/* Neutral data palette; the headline and essential market direction retain colour. */
.spectre-page { --chart-1: var(--foreground); --chart-2: var(--muted-foreground); --chart-3: var(--border); --chart-4: var(--landing-dark-muted); --spectre-blue: var(--muted-foreground); --spectre-gold: var(--landing-dark-muted); --spectre-chart-fill: color-mix(in oklab,var(--foreground) 6%,transparent); }
.hero-data-dock,.photo-story { --primary: var(--foreground); --spectre-teal: var(--muted-foreground); }
.spectre-page .tone-0 { stroke: var(--foreground); fill: var(--foreground); }
.spectre-page .tone-1 { stroke: var(--muted-foreground); fill: var(--muted-foreground); }
.spectre-page .tone-2 { stroke: var(--landing-dark-muted); fill: var(--landing-dark-muted); }
.spectre-page .tone-3 { stroke: var(--border); fill: var(--border); }
.spectre-page .chart-line,.spectre-page .story-primary-line { stroke: var(--foreground); }
.hero-showcase-line { stroke: var(--landing-paper); }
.hero-float-line { stroke: var(--foreground); }
.hero-showcase-title span,.spectre-page .product-item > .eyebrow,.spectre-page .eyebrow svg,.spectre-page .fund-source-strip svg,.spectre-page .why-item svg,.spectre-page .note-icon,.spectre-page .connector-diagram > svg,.spectre-page .tool-tokens { color: var(--muted-foreground); }
.hero-showcase-title span { color: var(--landing-paper); }
.spectre-page .look-bar.real,.spectre-page .story-look-bars i { background: var(--foreground); }
.spectre-page .gauge-fill { background: var(--muted-foreground); }
.spectre-page .fan-inner { fill: color-mix(in oklab,var(--foreground) 12%,transparent); }
.spectre-page .overlap { background: var(--muted); }
.spectre-page .workspace-tabs button[aria-pressed=true] { background: var(--landing-paper); color: var(--landing-ink); }
.spectre-page .story-steps button[aria-pressed=true] span { background: var(--foreground); border-color: var(--foreground); }
.spectre-page .ps-photo img,.spectre-page .story-photo img { filter: grayscale(1); }
.hero-nav-wrap .nav-actions > .cta:last-child { background: var(--foreground); color: var(--background); }
/* Original SPECTRE button language, isolated from the private workspace. */
.spectre-page { --landing-brand: #f52e14; --landing-action: #d92712; --primary: var(--landing-action); --ring: var(--landing-action); }
.cinematic-hero h1 span { color: var(--landing-brand); -webkit-text-fill-color: var(--landing-brand); }
.spectre-page .cta {
  border-radius: 6px;
  font-weight: 600;
  border: 1px solid transparent;
  transition: background .18s ease, border-color .18s ease, transform .18s ease;
}
.spectre-page .hero-copy .hero-actions .cta { border-radius: 6px; min-height: 48px; }
.spectre-page .hero-copy .hero-actions .cta:first-child,
.spectre-page .start-band .start-cta {
  background: var(--landing-action);
  color: var(--primary-foreground);
  border-color: var(--landing-action);
}
.spectre-page .hero-copy .hero-actions .cta:last-child {
  background: var(--landing-ink);
  color: var(--landing-paper);
  border-color: var(--landing-ink);
}
.spectre-page .hero-copy .hero-actions .cta:first-child:hover,
.spectre-page .start-band .start-cta:hover { background: color-mix(in oklab,var(--landing-action) 88%,var(--landing-ink)); border-color: transparent; }
.spectre-page .cta:hover { transform: translateY(-1px); }
.spectre-page .cta:focus-visible { outline: 2px solid var(--landing-action); outline-offset: 4px; }
.spectre-page .start-band .cta:not(.start-cta) { border-color: var(--landing-dark-muted); }
.spectre-page .start-band .cta:not(.start-cta):hover { background: var(--landing-dark-line); }
.spectre-page .hero-nav-wrap .nav-actions > .cta:last-child { border-radius: 6px; }
@media (prefers-reduced-motion:reduce) { .spectre-page .cta { transition: none; } .spectre-page .cta:hover { transform: none; } }
@media (min-width:1600px) { .cinematic-hero h1 { font-size: 88px; } }


/* ---------------------------------------------------------------------------
   Next.js port additions (not in the original Lovable export):
   - --primary-foreground: the original inherited this from a global theme file
     not ported here; white is correct for the red/ink CTA faces that use it.
   - .hc-hub text: its background is near-white in the light editorial theme,
     so inherited white text would be invisible -- pin it to the ink foreground.
   - .cta-outline / .btn-sm: the design used shadcn <Button variant=outline
     size=sm>, which is not ported; these reproduce that look on plain links.
   - download CTAs (.cta-app, .nav-download): the export shipped no download
     button; the live site needs one.
   - .checkout-banner: Stripe return state.
   - TABLE RESET: the app shell (globals.css) carries unscoped dashboard table
     rules -- table{min-width:900px}, th{red, uppercase, grey, sticky}, row
     striping/hover -- that leak into every landing-page table, forcing them
     wider than their card (values pushed off-screen) and recolouring headers.
     Neutralise them here, then restore each template table's own intent.
   --------------------------------------------------------------------------- */
.spectre-page { --primary-foreground: oklch(0.985 0 0); }
.spectre-page .hc-hub { color: var(--foreground); }
.spectre-page .hc-hub small { color: var(--muted-foreground); }
.spectre-page .cta.cta-outline { background: transparent; color: var(--foreground); border: 1px solid var(--border); }
.spectre-page .cta.cta-outline:hover { border-color: var(--foreground); background: color-mix(in oklab, var(--foreground) 5%, transparent); }
.spectre-page .cta.btn-sm { height: 38px; padding: 0 16px; font-size: 12px; }
.spectre-page .hero-copy .hero-actions .cta.cta-app { background: transparent; color: var(--landing-ink); border: 1px solid var(--landing-ink); }
.spectre-page .hero-copy .hero-actions .cta.cta-app:hover { background: var(--landing-ink); color: var(--landing-paper); border-color: var(--landing-ink); }
.spectre-page .hero-actions .cta.cta-app svg { width: 16px; height: 16px; }
.spectre-page .nav-links a.nav-download { color: var(--foreground); font-weight: 600; display: inline-flex; align-items: center; gap: 6px; }
.spectre-page .nav-links a.nav-download svg { width: 14px; height: 14px; }
.spectre-page .nav-links a.nav-download:hover { color: var(--primary); }
.spectre-page .checkout-banner { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 18px; font-size: 13px; font-weight: 600; background: color-mix(in oklab, var(--landing-action) 10%, var(--card)); color: var(--landing-ink); border-bottom: 1px solid var(--landing-rule); }
.spectre-page .checkout-banner.cancelled { background: color-mix(in oklab, var(--muted-foreground) 12%, var(--card)); }
.spectre-page table { min-width: 0; }
.spectre-page th, .spectre-page td { text-transform: none; letter-spacing: normal; background: transparent; position: static; z-index: auto; }
.spectre-page tr:hover td, .spectre-page tr:nth-child(even) td { background: transparent; }
.spectre-page th { color: var(--muted-foreground); }
.spectre-page td { color: var(--foreground); }
.spectre-page .risk-summary-table thead { color: var(--muted-foreground); }
.spectre-page .story-risk-table th { color: var(--muted-foreground); }
.spectre-page .story-risk-table td, .spectre-page .risk-summary-table td { color: var(--foreground); }

/* Showcase-led hero (user request): the dark SPECTRE. band leads as the hero,
   with the eyebrow, a compact headline and the CTAs beneath it, replacing the
   big uppercase text hero. The floating nav sits in the light strip above the
   band (padding-top clears it). */
.spectre-page .hero-showcase-lead { padding-top: 104px; }
.spectre-page .hero-showcase-lead .hero-layout { display: block; min-height: 0; padding: 40px 0 4px; text-align: center; }
.spectre-page .hero-showcase-lead .hero-copy { max-width: 760px; margin: 0 auto; text-align: center; transform: none; opacity: 1; }
.spectre-page .hero-showcase-lead .hero-copy .eyebrow { justify-content: center; }
.spectre-page .hero-showcase-lead .hero-copy h1 { font-family: 'Space Grotesk', sans-serif; font-size: clamp(30px, 4vw, 46px); font-weight: 700; text-transform: none; line-height: 1.06; letter-spacing: -0.02em; margin: 16px auto 0; max-width: 720px; color: var(--foreground); -webkit-text-fill-color: var(--foreground); }
.spectre-page .hero-showcase-lead .hero-copy h1 span { color: var(--landing-brand); -webkit-text-fill-color: var(--landing-brand); }
.spectre-page .hero-showcase-lead .hero-copy > p:not(.hero-note) { margin: 14px auto 0; max-width: 560px; font-size: 16px; }
.spectre-page .hero-showcase-lead .hero-copy .hero-actions { justify-content: center; margin-top: 24px; }
.spectre-page .hero-showcase-lead .hero-copy .hero-note { justify-content: center; margin-top: 14px; }
@media (max-width: 760px) { .spectre-page .hero-showcase-lead { padding-top: 88px; } .spectre-page .hero-showcase-lead .hero-copy h1 { font-size: 30px; } .spectre-page .hero-showcase-lead .hero-layout { padding: 30px 0 4px; } }
`;
