'use strict';
'require view';
'require dom';
'require poll';
'require rpc';
'require ui';
'require airoha_npu.diagnostics as diagnostics';

var callSqmStatus = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'getSqmStatus',
});

var SQM_PARAMS = [
	'enabled', 'ul_kbps', 'dl_kbps', 'wan_port', 'sched_mode', 'wred', 'bucket_kib',
	'bulk_pct_idle', 'bulk_pct_game', 'bt_pct_idle', 'bt_pct_game', 'load_thresh_pct',
	'game_hold_ms', 'auto_demote', 'demote_age_ms', 'rtt_base_ms', 'rtt_thresh_ms',
];

var callSqmConfig = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'setSqmConfig',
	params: SQM_PARAMS,
});

var CSS = [
	'.ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#fff));--ns-sub:var(--surface-muted,var(--background-color-medium,#f5f7fa));--ns-track:var(--surface-contrast,var(--surface-active,var(--background-color-medium,#e2e8f0)));--ns-fg:var(--text-color-highest,#172033);--ns-muted:var(--text-color-medium,#64748b);--ns-border:var(--border-color,#cbd5e1);--ns-border-low:var(--border-muted,var(--border-color-low,#e2e8f0));--ns-primary:var(--primary-color-high,#2563eb);--ns-ok:#16a34a;--ns-warn:#d97706;--ns-err:#dc2626;--ns-purple:#7c3aed;--ns-ctrl-h:34px;--ns-ctrl-h-sm:30px;display:flex;flex-direction:column;gap:12px;color:var(--ns-fg);container-type:inline-size;width:100%;max-width:100%}',
	'.ns-root{--ns-blue:#2563eb;--ns-cyan:#0891b2;--ns-teal:#0d9488;--ns-lime:#65a30d}.ns-root *{box-sizing:border-box}.ns-root [hidden]{display:none!important}',
	'.ns-card{background:var(--ns-bg);border:1px solid var(--ns-border);border-radius:10px;padding:14px 16px;min-width:0;box-shadow:0 4px 16px rgba(15,23,42,.04);display:flex;flex-direction:column;gap:10px}',
	'.ns-header{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}',
	'.ns-card-hdr{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding-bottom:9px;border-bottom:1px solid var(--ns-border-low)}',
	'.ns-group{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
	'.ns-title{font-size:14.5px;font-weight:700;margin:0!important;padding:0!important;border:0!important;background:none!important;color:inherit;line-height:1.3;box-shadow:none!important}',
	'.ns-header .ns-title{font-size:17px}',
	'.ns-muted{font-size:11.5px;color:var(--ns-muted);line-height:1.4}',
	'.ns-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-variant-numeric:tabular-nums}',
	'.ns-pill{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 9px;border-radius:999px;font-size:11px;font-weight:700;background:#64748b;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1}',
	'.ns-pill:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex-shrink:0}',
	'.ns-pill.ok{background:#15803d}.ns-pill.game{background:#7c3aed}.ns-pill.warn{background:#b45309}.ns-pill.err{background:#b91c1c}',
	'.ns-pill.live:before{animation:nsPulse 1.6s ease-in-out infinite}',
	'@keyframes nsPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.82)}}',
	'.ns-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border:1px solid var(--ns-border);border-radius:999px;background:var(--ns-sub);font-size:11px;color:var(--ns-muted);font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1}',
	'.ns-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:var(--ns-ctrl-h-sm)!important;min-height:var(--ns-ctrl-h-sm)!important;padding:0 11px!important;margin:0!important;border:1px solid var(--ns-border)!important;border-radius:7px!important;background:var(--ns-bg)!important;color:var(--ns-fg)!important;cursor:pointer;font-size:12px!important;font-weight:600;line-height:1!important;white-space:nowrap;box-shadow:none!important}',
	'.ns-btn:hover{border-color:var(--ns-primary)!important;color:var(--ns-primary)!important}',
	'.ns-btn-primary{background:var(--ns-primary)!important;border-color:var(--ns-primary)!important;color:#fff!important}',
	'.ns-btn-primary:hover{filter:brightness(1.08);color:#fff!important}',
	'.ns-btn:disabled{opacity:.55;cursor:wait}',
	'.ns-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
	'.ns-kpi{padding:12px 14px;border-top:3px solid var(--ns-accent,var(--ns-primary));gap:4px;overflow-wrap:anywhere}.ns-kpi-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:2px 6px}.ns-kpi-head span{color:var(--ns-accent);font-size:11px;font-weight:600}',
	'.ns-kpi h3{margin:0!important;font-size:11.5px;font-weight:600;color:var(--ns-muted);border:0!important;padding:0!important;background:none!important;box-shadow:none!important}',
	'.ns-kpi strong{display:block;font-size:24px;margin:2px 0;font-variant-numeric:tabular-nums;line-height:1.2}.ns-kpi-cap{font-size:12px;font-weight:500;color:var(--ns-muted)}',
	'.ns-kpi small{display:block;font-size:11px;color:var(--ns-muted);line-height:1.4;font-variant-numeric:tabular-nums}',
	'.ns-spark,.ns-gauge{display:block;height:42px;width:100%;margin-top:auto}.ns-spark svg{display:block;width:100%;height:100%}.ns-spark path{fill:none;stroke:var(--ns-accent);stroke-width:1.7;vector-effect:non-scaling-stroke}.ns-spark span{color:var(--ns-muted)}',
	'.ns-gauge{width:124px;max-width:100%}.ns-gauge path{fill:none;stroke:var(--ns-track);stroke-width:9;stroke-linecap:round}.ns-gauge .ns-gauge-level{stroke:var(--ns-purple);transition:stroke-dashoffset .4s}.ns-gauge text{fill:var(--ns-fg);font-size:13px;text-anchor:middle}',
	'.ns-settings{display:grid;gap:10px;min-width:0}.ns-settings[hidden],.ns-dirty[hidden]{display:none}',
	'.ns-policy,.ns-summary{display:flex;align-items:center;gap:10px;min-width:0}.ns-summary{flex:1;padding:8px 12px;border:1px solid var(--ns-border);border-radius:9px;background:var(--ns-bg)}',
	'.ns-summary-text{min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;color:var(--ns-muted);font-size:12px}.ns-summary .ns-dirty{flex:none}',
	'.ns-presets{display:inline-flex;flex-wrap:wrap;gap:2px;max-width:100%;padding:2px;border:1px solid var(--ns-border);border-radius:8px;background:var(--ns-sub)}.ns-presets .ns-btn{border:0!important;background:transparent!important}.ns-presets .ns-btn[aria-pressed="true"]{background:var(--ns-primary)!important;color:var(--ns-bg)!important}',
	'.ns-features{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.ns-feature{position:relative;display:flex;align-items:center;gap:8px;margin:0;min-width:0;padding:10px;border:1px solid var(--ns-border);border-radius:9px;background:var(--ns-bg)}label.ns-feature{cursor:pointer}label.ns-feature:hover{border-color:var(--ns-primary)}.ns-feature.ns-off{opacity:.6}',
	'.ns-feature-icon{display:grid;place-items:center;flex:none;width:27px;height:27px;border-radius:7px;font:700 11px monospace;color:var(--ns-accent);background:var(--ns-sub);background:color-mix(in srgb,var(--ns-accent) 13%,var(--ns-bg))}.ns-feature-copy{display:grid;flex:1;min-width:0;gap:2px;font-size:12px;line-height:1.35;overflow-wrap:anywhere}.ns-feature-copy small{font-size:11px;color:var(--ns-muted)}',
	'.ns-drawer{position:fixed;inset:0 0 0 auto;margin:0;padding:0;width:min(440px,100vw);max-width:100vw;height:100%;height:100dvh;max-height:none;color:var(--ns-fg);background:var(--ns-bg);border:0;border-left:1px solid var(--ns-border);overflow:hidden}.ns-drawer[open]{display:flex;flex-direction:column;animation:nsSlideIn .2s ease-out}.ns-drawer::backdrop{background:var(--overlay-color,rgba(0,0,0,.48))}@keyframes nsSlideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}@media(prefers-reduced-motion:reduce){.ns-drawer[open]{animation:none}}',
	'.ns-drawer-head,.ns-drawer-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:14px 16px;flex:none}.ns-drawer-head{justify-content:space-between;border-bottom:1px solid var(--ns-border)}.ns-drawer-foot{justify-content:flex-end;border-top:1px solid var(--ns-border)}.ns-drawer-foot .ns-dirty{margin-inline-end:auto}',
	'.ns-drawer-body{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:12px}.ns-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}.ns-details .ns-form-grid{margin-top:10px}',
	'.ns-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
	'.ns-field-lbl{font-size:11.5px;font-weight:600;line-height:16px;height:16px;color:var(--ns-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
	'.ns-field input[type=number],.ns-field select{height:var(--ns-ctrl-h)!important;min-height:var(--ns-ctrl-h)!important;width:100%!important;max-width:100%;min-width:0!important;margin:0!important;padding:0 10px!important;background-color:var(--ns-bg)!important;color:var(--ns-fg)!important;border:1px solid var(--ns-border)!important;border-radius:7px!important;font-size:12.5px!important;line-height:1.2!important;box-shadow:none!important}',
	'.ns-field select{padding-inline-end:2rem!important}',
	'.ns-card-hdr>.ns-title{width:auto}',
	'.ns-field input:focus,.ns-field select:focus{outline:none;border-color:var(--ns-primary)!important;box-shadow:0 0 0 2px rgba(37,99,235,.16)!important}',
	'.ns-switch-box{display:flex;align-items:center;justify-content:space-between;gap:8px;height:var(--ns-ctrl-h);padding:0 10px;border-radius:7px;border:1px solid var(--ns-border);background:var(--ns-sub);font-size:12px;font-weight:600;color:var(--ns-fg);cursor:pointer;user-select:none}',
	'.ns-switch-box:hover{border-color:var(--ns-primary)}',
	'.ns-root .ns-switch-box{position:relative}',
	'.ns-root .ns-switch{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden;clip-path:inset(50%);opacity:0}',
	'.ns-switch-track{position:relative;width:34px;height:19px;flex:0 0 34px;background:var(--ns-track);border:1px solid var(--ns-border);border-radius:999px;pointer-events:none}',
	'.ns-switch-track::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:#fff;transition:transform .2s}',
	'.ns-switch:checked + .ns-switch-track{background:var(--ns-ok);border-color:var(--ns-ok)}',
	'.ns-switch:checked + .ns-switch-track::after{transform:translateX(15px)}',
	'.ns-switch:focus-visible + .ns-switch-track{outline:2px solid var(--ns-primary);outline-offset:2px}',
	'.ns-details{border-top:1px solid var(--ns-border-low);padding-top:10px}',
	'.ns-details summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--ns-primary);user-select:none}',
	'.ns-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:stretch}.ns-history-only>.ns-card:last-child{grid-column:1/-1}.ns-module{display:inline-grid;place-items:center;margin-inline-end:7px;width:18px;height:18px;border-radius:50%;background:var(--ns-blue);color:var(--ns-bg);font-size:11px;vertical-align:middle}',
	'.ns-root table.ns-queues{width:100%;table-layout:fixed;border-collapse:collapse;margin:0;font-size:12px;color:var(--ns-fg)}',
	'.ns-root table.ns-queues th,.ns-root table.ns-queues td{padding:5px 4px;text-align:end;vertical-align:middle;border:0;border-bottom:1px solid var(--ns-border-low);overflow-wrap:anywhere}',
	'.ns-queues thead th{color:var(--ns-muted);font-size:11px}.ns-root table.ns-queues th:first-child{text-align:start}',
	'.ns-qname{display:flex;align-items:center;gap:5px}.ns-qcount{display:block;font-size:12px;line-height:1.4}.ns-queues .ns-qtrack{height:4px;margin-top:2px}',
	'.ns-qdot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}',
	'.ns-qtrack{height:7px;border-radius:999px;background:var(--ns-track);overflow:hidden}',
	'.ns-qfill{height:100%;border-radius:999px;transition:width .25s ease}',
	'.ns-lanes{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(30px,1.5fr) minmax(0,1fr) minmax(0,.9fr);grid-template-rows:repeat(8,minmax(37px,1fr));align-items:center;gap:0 6px;font-size:12px;line-height:1.25;overflow-wrap:anywhere}.ns-lanes small{display:block;color:var(--ns-muted);font-size:10px}.ns-lane-name{grid-column:1}.ns-lane-name small{margin-inline-start:13px}.ns-lane-stat,.ns-lane-total{text-align:end}.ns-lane-stat{grid-column:3}.ns-lane-total{grid-column:4}.ns-lane-stage{position:relative;align-self:stretch;grid-column:2;grid-row:1/span 8;min-width:0}.ns-lane-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
	'.ns-lanes .ns-drop,.ns-queues .ns-drop{color:var(--ns-err)}',
	'.ns-buckets{display:grid;gap:12px}.ns-bullet-head,.ns-scale{display:flex;justify-content:space-between;flex-wrap:wrap;gap:2px 8px;font-size:12px}.ns-bullet-head span{color:var(--ns-accent)}.ns-bullet-track{position:relative;height:9px;margin:7px 4px 0;border-radius:6px;background:var(--ns-track)}.ns-bullet-fill{height:100%;border-radius:inherit;background:var(--ns-accent)}.ns-marker{position:absolute;top:-4px;height:12px;width:8px;transform:translateX(-50%)}.ns-marker:before{content:"";display:block;height:100%;margin:auto;width:0;border-left:2px solid var(--ns-fg)}.ns-marker-game{top:2px}.ns-marker-game:before{border-left:2px dashed var(--ns-purple)}.ns-scale{color:var(--ns-muted);font-size:10px}.ns-fullscale{margin:0;font-size:11px;color:var(--ns-muted)}',
	'.ns-feed{max-height:230px;overflow:auto;overscroll-behavior:contain}.ns-event{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid var(--ns-border-low);font-size:12px;overflow-wrap:anywhere}.ns-event time{color:var(--ns-muted);flex:none}.ns-event-new{animation:nsFadeIn .3s ease-out}@keyframes nsFadeIn{from{opacity:0}to{opacity:1}}.ns-empty{margin:auto;padding:24px 0;text-align:center}',
	'.ns-chart-wrap{position:relative;display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;grid-template-rows:minmax(0,1fr) auto;gap:6px;padding:16px 8px 6px;width:100%;height:278px;border-radius:8px;border:1px solid var(--ns-border-low);background:var(--ns-sub);overflow:hidden}',
	'.ns-chart-wrap svg{display:block;width:100%;height:100%;min-width:0;min-height:0}.ns-chart-wrap svg *{vector-effect:non-scaling-stroke}',
	'.ns-tooltip{position:absolute;pointer-events:none;z-index:10;background:rgba(15,23,42,.94);color:#f8fafc;border:1px solid rgba(148,163,184,.3);border-radius:8px;padding:6px 9px;font-size:11px;line-height:1.5;box-shadow:0 8px 20px rgba(0,0,0,.35);display:none;min-width:136px}',
	'.ns-chart-grid{stroke:var(--ns-border);stroke-dasharray:3 4;stroke-width:1}',
	'.ns-plot{position:relative;min-width:0;min-height:0}.ns-ref-label{position:absolute;pointer-events:none;padding:0 3px;border-radius:3px;background:var(--ns-sub);font-size:10px;line-height:14px}.ns-ref-limit{left:0;color:var(--ns-primary)}.ns-ref-load{right:0;color:var(--ns-warn)}',
	'.ns-peak{position:absolute;pointer-events:none;width:0;height:0;color:var(--ns-blue)}.ns-peak:before{content:"";position:absolute;width:6px;height:6px;border-radius:50%;background:currentColor;transform:translate(-50%,-50%)}.ns-peak span{position:absolute;padding:0 3px;white-space:nowrap;font-size:10px;line-height:14px;background:var(--ns-sub)}',
	'.ns-axis,.ns-time-axis{display:flex;color:var(--ns-muted);font-size:11px;line-height:14px;font-variant-numeric:tabular-nums;justify-content:space-between}.ns-axis{flex-direction:column;margin-block:-7px}.ns-axis:first-child{text-align:end}.ns-time-axis{grid-column:2}.ns-chart-empty{display:flex;align-items:center;justify-content:center;text-align:center;color:var(--ns-muted);font-size:12px}',
	'.ns-legend{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:8px;font-size:11px;color:var(--ns-muted)}.ns-legend b{color:var(--ns-fg)}',
	'.ns-legend span{display:inline-flex;align-items:center;gap:5px}',
	'.ns-swatch{width:10px;height:3px;border-radius:2px;display:inline-block;background:currentColor}.ns-swatch-dashed{height:0;background:none;border-top:2px dashed currentColor}.ns-plot+.ns-axis{color:var(--ns-purple)}',
	'.ns-regs{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;background:var(--ns-sub);border:1px solid var(--ns-border-low);border-radius:7px;padding:9px 11px;overflow-x:auto;white-space:pre;line-height:1.55}',
	'.ns-dirty{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:rgba(217,119,6,.15);color:#d97706;font-size:11px;font-weight:700}',
	'.ns-notice{padding:12px 15px;border-left:4px solid var(--ns-primary);background:var(--ns-sub);border-radius:8px;font-size:12.5px}',
	'@container (max-width:1050px){.ns-features{grid-template-columns:repeat(3,minmax(0,1fr))}}',
	'@container (max-width:860px){.ns-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-grid{grid-template-columns:1fr}}',
	'@container (max-width:640px){.ns-policy,.ns-summary{flex-wrap:wrap}.ns-summary{flex-basis:100%}.ns-summary-text{white-space:normal;overflow-wrap:anywhere}.ns-features{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-feature{padding:8px;gap:5px}.ns-feature-icon{display:none}}@media(max-width:640px){.ns-drawer{width:100vw}}',
	'@container (max-width:560px){.ns-root{--ns-ctrl-h:38px;--ns-ctrl-h-sm:34px}.ns-card{padding:12px}.ns-chart-wrap{height:190px}.ns-kpi strong{font-size:17px}}',
	'@container (max-width:390px){.ns-form-grid{grid-template-columns:1fr}}',
	'@container (max-width:430px){.ns-lanes{column-gap:4px;font-size:11px}.ns-header .ns-chip{height:auto;min-height:22px;white-space:normal}.ns-strip{grid-template-columns:minmax(0,1fr)}}',
	'@media(prefers-reduced-motion:reduce){.ns-root .ns-pill:before,.ns-event-new{animation:none}.ns-gauge .ns-gauge-level,.ns-qfill{transition:none}}.ns-paused .ns-pill:before,.ns-paused .ns-event-new{animation:none}.ns-paused .ns-gauge .ns-gauge-level,.ns-paused .ns-qfill{transition:none}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-track:var(--surface-contrast,var(--background-color-medium,#3c3c3c));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545);--ns-border-low:var(--border-muted,#333)}}',
	':root[data-argon-mode="dark"] .ns-root,[data-darkmode="true"] .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-track:var(--surface-contrast,var(--background-color-medium,#3c3c3c));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545);--ns-border-low:var(--border-muted,#333)}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .ns-root{--ns-blue:#60a5fa;--ns-cyan:#22d3ee;--ns-teal:#2dd4bf;--ns-lime:#a3e635;--ns-ok:#4ade80;--ns-warn:#fbbf24;--ns-err:#f87171;--ns-purple:#c4b5fd}}',
	':root[data-argon-mode="dark"] .ns-root,[data-darkmode="true"] .ns-root{--ns-blue:#60a5fa;--ns-cyan:#22d3ee;--ns-teal:#2dd4bf;--ns-lime:#a3e635;--ns-ok:#4ade80;--ns-warn:#fbbf24;--ns-err:#f87171;--ns-purple:#c4b5fd}',
].join('');

var QUEUES = [
	{ idx: 7, tag: 'Q7 · @game', color: '--ns-purple' },
	{ idx: 6, tag: 'Q6 · @q0',   color: '--ns-blue' },
	{ idx: 5, tag: 'Q5 · @q1',   color: '--ns-cyan' },
	{ idx: 4, tag: 'Q4 · @q2',   color: '--ns-teal' },
	{ idx: 3, tag: _('Q3 · Default'), color: '--ns-ok' },
	{ idx: 2, tag: 'Q2 · @q4',   color: '--ns-lime' },
	{ idx: 1, tag: 'Q1 · @bulk', color: '--ns-warn' },
	{ idx: 0, tag: 'Q0 · @bt',   color: '--ns-err' },
];

var QUEUE_DIRS = { dl: _('Downlink'), ul: _('Uplink') };

var PRESETS = {
	game: { label: _('Gaming'), values: { bulk_pct_idle: 90, bulk_pct_game: 45, bt_pct_idle: 60, bt_pct_game: 15, sched_mode: 'sp2wrr6', wred: 1, auto_demote: 1 } },
	balanced: { label: _('Balanced'), values: { bulk_pct_idle: 95, bulk_pct_game: 55, bt_pct_idle: 70, bt_pct_game: 25, sched_mode: 'sp2wrr6', wred: 1, auto_demote: 1 } },
	speed: { label: _('Max Speed'), values: { bulk_pct_idle: 100, bulk_pct_game: 80, bt_pct_idle: 95, bt_pct_game: 60 } },
};

var state = {
	data: null,
	root: null,
	dirty: false,
	saving: false,
	paused: false,
	pollRate: 2,
	history: [],
	events: [],
	hitSample: null,
	hitRates: null,
	queueSamples: {},
	queueRates: {},
	queueDir: 'dl',
	lastAdjustment: null,
	sampleGap: false,
	refreshId: 0,
	form: null,
	savedForm: null,
	pendingSwitch: null,
};

function isUint32(value) {
	return Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
}

// Each bar uses the total of its own column. Keep partial readings visible,
// but only calculate shares when all eight counters are available.
function queueCounters(raw) {
	var values = Array.from({ length: QUEUES.length }, function (_, idx) {
		var v = Array.isArray(raw) ? raw[idx] : null;
		return isUint32(v) ? v : null;
	});
	return {
		values: values,
		total: values.includes(null) ? null : values.reduce(function (a, b) { return a + b; }, 0),
	};
}

function queueCell(column, q) {
	var value = column.values[q.idx];
	var children = [el('span', { class: 'ns-qcount ns-mono' }, value === null ? '—' : String(value))];
	if (column.total !== null) {
		var pct = column.total ? 100 * value / column.total : 0;
		children.push(el('div', { class: 'ns-qtrack', 'aria-hidden': 'true' },
			el('div', { class: 'ns-qfill', style: 'width:' + pct + '%;background:var(' + q.color + ')' })));
	}
	return el('td', {}, children);
}

function fmtMbps(kbps) {
	if (!Number.isFinite(kbps)) return '—';
	if (kbps > 0 && kbps < 1000) return _('%s kbps').format(Number(kbps.toFixed(2)));
	return _('%s Mbps').format(kbps ? (kbps / 1000).toFixed(kbps >= 100000 ? 0 : 1) : 0);
}

function mbps(kbps, numberOnly) {
	if (!Number.isFinite(kbps)) return '—';
	var value = Number((kbps / 1000).toFixed(3));
	return numberOnly ? String(value) : _('%s Mbps').format(value);
}

function ratePair(current, cap) {
	return mbps(current, Number.isFinite(cap)) + ' / ' + mbps(cap);
}

function reading(value) {
	return Number.isFinite(value) ? String(value) : '—';
}

function percent(value) {
	return Number.isFinite(value) ? _('%s%%').format(Math.round(value)) : '—';
}

function clampPct(value) {
	return Math.max(0, Math.min(100, value));
}

function schedLabel(mode) {
	if (mode === 0 || mode === 'sp') return _('SP (Strict Priority)');
	if (mode === 1 || mode === 'wrr') return _('WRR (Weighted RR)');
	return 'SP2+WRR6';
}

function reasonLabel(r) {
	switch (Number(r || 0)) {
		case 1: return _('Initialized');
		case 2: return _('Game Protection');
		case 3: return _('Link Congestion');
		case 4: return _('RTT Spike');
		case 5: return _('Idle Recovery');
		default: return _('None');
	}
}

function el(tag, attrs, children) {
	attrs = Object.assign({}, attrs);
	['checked', 'selected', 'disabled'].forEach(function (k) {
		if (attrs[k] === false) delete attrs[k];
	});
	return E(tag, attrs, children == null ? [] : [].concat(children));
}

function svgEl(tag, attrs, text) {
	var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
	Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
	if (text != null) node.textContent = text;
	return node;
}

function cardHead(title, note, number) {
	var heading = number ? [el('span', { class: 'ns-module', 'aria-hidden': 'true' }, String(number)), title] : title;
	return el('div', { class: 'ns-card-hdr' }, [el('h3', { class: 'ns-title' }, heading), note]);
}

function fieldChanged(key, value, saved) {
	if (key === 'sched_mode' || value === '' || saved === '') return value !== saved;
	return Number(value) !== Number(saved);
}

function syncFormFromConfig(cfg, previous) {
	if (!cfg) return;
	var saved = {
		enabled: Number(cfg.enabled || 0) ? 1 : 0,
		ul_mbps: Number(cfg.ul_kbps || 0) / 1000,
		dl_mbps: Number(cfg.dl_kbps || 0) / 1000,
		wan_port: Number(cfg.wan_port || 1),
		sched_mode: String(cfg.sched_mode || 'sp2wrr6'),
		wred: Number(cfg.wred != null ? cfg.wred : 1) ? 1 : 0,
		bucket_kib: Number(cfg.bucket_kib || 128),
		bulk_pct_idle: Number(cfg.bulk_pct_idle || 95),
		bulk_pct_game: Number(cfg.bulk_pct_game || 55),
		bt_pct_idle: Number(cfg.bt_pct_idle || 70),
		bt_pct_game: Number(cfg.bt_pct_game || 25),
		load_thresh_pct: Number(cfg.load_thresh_pct || 75),
		game_hold_ms: Number(cfg.game_hold_ms || 3000),
		auto_demote: Number(cfg.auto_demote != null ? cfg.auto_demote : 1) ? 1 : 0,
		demote_age_ms: Number(cfg.demote_age_ms || 2000),
		rtt_base_ms: Number(cfg.rtt_base_ms || 10),
		rtt_thresh_ms: Number(cfg.rtt_thresh_ms || 20),
	};
	var draft = Object.assign({}, saved);
	if (previous && state.form) Object.keys(saved).forEach(function (key) {
		if (fieldChanged(key, state.form[key], previous[key])) draft[key] = state.form[key];
	});
	state.savedForm = saved;
	state.form = draft;
	updateDirty();
}

function updateDirty() {
	state.dirty = Object.keys(state.savedForm).some(function (key) {
		return fieldChanged(key, state.form[key], state.savedForm[key]);
	});
}

function sqmActive(data) {
	var sqm = data.sqm;
	return !!(data.available && data.running && sqm && sqm.available && sqm.active && sqm.enabled);
}

// Use the same clock across page loads without letting wall-clock corrections
// evict the current window while the view is open.
function trendTime() {
	return performance.timeOrigin + performance.now();
}

var trendKey = 'airoha-npu.sqm-trend:' + location.pathname;
var eventKey = 'airoha-npu.sqm-events:' + location.pathname;

function storeSeries(key, values) {
	try {
		sessionStorage.setItem(key, JSON.stringify(values));
	} catch (e) { /* The live chart also works with browser storage disabled. */ }
}

function restoreHistory() {
	if (state.history.length) return;
	try {
		var samples = JSON.parse(sessionStorage.getItem(trendKey));
		var now = trendTime();
		if (Array.isArray(samples)) {
			state.history = samples.filter(function (pt) {
				return pt && Number.isFinite(pt.stamp) && pt.stamp <= now && now - pt.stamp <= 60000 &&
					/^\d{2}:\d{2}:\d{2}$/.test(pt.ts) && [pt.rx, pt.tx, pt.bulkDl, pt.suppress].every(Number.isFinite);
			}).map(function (pt) {
				pt.btDl = Number.isFinite(pt.btDl) ? pt.btDl : null;
				return pt;
			});
		}
	} catch (e) { /* No usable history for this tab. */ }
}

function timeLabel(stamp) {
	var now = new Date(stamp);
	return [now.getHours(), now.getMinutes(), now.getSeconds()]
		.map(function (part) { return (part < 10 ? '0' : '') + part; }).join(':');
}

function pushHistory(data, stamp) {
	var sqm = data.sqm;
	while (state.history.length && stamp - state.history[0].stamp > 60000)
		state.history.shift();

	if (!sqmActive(data) || ![sqm.wan_tx_kbps, sqm.wan_rx_kbps, sqm.bulk_rate_dl_kbps,
		sqm.suppress_level].every(Number.isFinite)) {
		if (data.available && data.config && Number(data.config.enabled) === 0 &&
		    sqm && sqm.enabled === false)
			state.history.length = 0;
		state.sampleGap = true;
		return;
	}
	state.history.push({
		gap: state.sampleGap,
		stamp: stamp,
		ts: timeLabel(stamp),
		tx: sqm.wan_tx_kbps / 1000,
		rx: sqm.wan_rx_kbps / 1000,
		bulkDl: sqm.bulk_rate_dl_kbps / 1000,
		btDl: Number.isFinite(sqm.bt_rate_dl_kbps) ? sqm.bt_rate_dl_kbps / 1000 : null,
		suppress: sqm.suppress_level,
		game: !!sqm.game_active,
	});
	state.sampleGap = false;
}

function peakSample(key) {
	return state.history.reduce(function (peak, pt) {
		return Number.isFinite(pt[key]) && (!peak || pt[key] > peak[key]) ? pt : peak;
	}, null);
}

function timeX(pt, width) {
	return width * (1 - (state.sampleTime - pt.stamp) / 60000);
}

function seriesPath(key, max, width, height, fill) {
	var path = '', start = null;
	state.history.forEach(function (pt, index, samples) {
		if (!Number.isFinite(pt[key])) return;
		var pos = timeX(pt, width).toFixed(2);
		var level = (height * (1 - clampPct(100 * pt[key] / max) / 100)).toFixed(2);
		path += (start === null ? 'M' : 'L') + pos + ',' + level;
		if (start === null) start = pos;
		var next = samples[index + 1];
		if (!next || next.gap || !Number.isFinite(next[key])) {
			if (fill) path += 'V' + height + 'H' + start + 'Z';
			start = null;
		}
	});
	return path;
}

function buildTrendChart() {
	var W = 1000, H = 100;
	var hist = state.history;
	var pointerX;
	var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' });

	var rates = [], percentages = [];
	for (var g = 0; g <= 4; g++) {
		var y = 25 * g;
		svg.appendChild(svgEl('line', { x1: 0, y1: y, x2: W, y2: y, class: 'ns-chart-grid' }));
		rates.push(el('span'));
		percentages.push(el('span', {}, (100 - y) + '%'));
	}

	var plot = el('div', { class: 'ns-plot' }, svg);
	function referenceLine(kind, color) {
		var line = svgEl('line', { x1: 0, x2: W, style: 'stroke:' + color, 'stroke-width': 1, 'stroke-dasharray': '6 4' });
		var label = el('span', { class: 'ns-ref-label ns-ref-' + kind });
		svg.appendChild(line);
		plot.appendChild(label);
		return function (value, max, text) {
			label.hidden = !(value > 0);
			line.setAttribute('visibility', label.hidden ? 'hidden' : 'visible');
			if (label.hidden) return;
			var position = 1 - value / max;
			line.setAttribute('y1', H * position);
			line.setAttribute('y2', H * position);
			label.style.top = 'clamp(0px, calc(' + (100 * position) + '% - 7px), calc(100% - 14px))';
			label.textContent = text;
		};
	}
	var limitLine = referenceLine('limit', 'var(--ns-primary)');
	var loadLine = referenceLine('load', 'var(--ns-warn)');
	var tip = el('div', { class: 'ns-tooltip ns-mono' });
	var wrap = el('div', { class: 'ns-chart-wrap' }, [
		el('div', { class: 'ns-axis' }, rates),
		plot,
		el('div', { class: 'ns-axis' }, percentages),
		el('div', { class: 'ns-time-axis' }, [el('span', {}, _('−60s')), el('span', {}, _('Now'))]),
		tip,
	]);

	var empty = el('div', { class: 'ns-chart-wrap ns-chart-empty' });
	var note = el('span', { class: 'ns-muted' });
	var peakLabel = el('span'), peakMark = el('div', { class: 'ns-peak' }, peakLabel);
	plot.appendChild(peakMark);
	var series = [
		{ key: 'rx', field: 'wan_rx_kbps', label: _('WAN downlink'), color: 'blue' },
		{ key: 'tx', field: 'wan_tx_kbps', label: _('WAN uplink'), color: 'teal' },
		{ key: 'bulkDl', field: 'bulk_rate_dl_kbps', label: _('Bulk bucket'), color: 'warn', dashed: true },
		{ key: 'btDl', field: 'bt_rate_dl_kbps', label: _('BT bucket'), color: 'err', dashed: true },
		{ key: 'suppress', field: 'suppress_level', label: _('Suppression (right axis)'), color: 'purple' },
	];
	var legend = el('div', { class: 'ns-legend' }, series.map(function (item) {
		item.value = el('b', { class: 'ns-mono' });
		return el('span', {}, [el('i', { class: 'ns-swatch' + (item.dashed ? ' ns-swatch-dashed' : ''), style: 'color:var(--ns-' + item.color + ')' }), item.label, item.value]);
	}));
	var node = el('div', {}, [empty, wrap, legend]);
	function sampleX(i) {
		return timeX(hist[i], W);
	}

	function addPath(attrs) {
		var path = svgEl('path', attrs);
		svg.appendChild(path);
		return path;
	}
	var game = addPath({ fill: 'var(--ns-purple)', 'fill-opacity': 0.12 });
	var area = addPath({ fill: 'var(--ns-blue)', 'fill-opacity': 0.15 });
	var suppression = addPath({ fill: 'var(--ns-purple)', 'fill-opacity': 0.2 });
	series.forEach(function (item) {
		item.path = addPath({ fill: 'none', stroke: 'var(--ns-' + item.color + ')',
			'stroke-width': item.key === 'rx' ? 2 : 1.6, 'stroke-dasharray': item.dashed ? '5 3' : 'none' });
	});

	function update(data) {
		var cfg = state.data.config || {};
		var limit = Number(cfg.enabled) && cfg.dl_kbps > 0 ? cfg.dl_kbps / 1000 : 0;
		var max = hist.reduce(function (highest, pt) {
			return Math.max(highest, pt.rx, pt.tx, pt.bulkDl, pt.btDl || 0);
		}, 0);
		max = limit && max <= limit ? limit : Math.max(10, Math.ceil(max / 10) * 10);
		note.textContent = !limit ? _('Adaptive throughput axis') : max === limit
			? _('Axis fixed to download limit: %s').format(mbps(cfg.dl_kbps))
			: _('Download limit %s · axis extended to %s').format(mbps(cfg.dl_kbps), mbps(max * 1000));
		series.forEach(function (item) {
			var value = sqmActive(data) ? data.sqm[item.field] : null;
			item.value.textContent = item.key === 'suppress' ? percent(value) : fmtMbps(value);
		});
		// Both the SVG and its paths stay mounted while the window scrolls.
		wrap.style.display = hist.length < 2 ? 'none' : '';
		empty.style.display = hist.length < 2 ? '' : 'none';
		if (hist.length < 2) {
			empty.textContent = state.data.config && Number(state.data.config.enabled) === 0 && !sqmActive(state.data)
				? _('Enable SQM to see live traffic.') : _('Collecting NPU telemetry...');
			onLeave();
			return;
		}
		var bands = '';
		hist.forEach(function (pt, i) {
			if (pt.game) {
				var x = sampleX(i);
				var left = i && !pt.gap ? (x + sampleX(i - 1)) / 2 : x;
				var right = i + 1 < hist.length && !hist[i + 1].gap ? (x + sampleX(i + 1)) / 2 : x;
				bands += 'M' + left.toFixed(1) + ',0H' + right.toFixed(1) + 'V' + H + 'H' + left.toFixed(1) + 'Z';
			}
		});
		var load = limit * Number(cfg.load_thresh_pct) / 100;
		limitLine(limit, max, _('Limit %sM').format(limit));
		loadLine(load, max, _('Load threshold %s').format(cfg.load_thresh_pct + '%'));
		rates.forEach(function (rate, index) {
			rate.textContent = Number((max * (4 - index) / 4).toFixed(5)) + 'M';
		});
		game.setAttribute('d', bands);
		area.setAttribute('d', seriesPath('rx', max, W, H, true));
		suppression.setAttribute('d', seriesPath('suppress', 100, W, H, true));
		series.forEach(function (item) {
			item.path.setAttribute('d', seriesPath(item.key, item.key === 'suppress' ? 100 : max, W, H));
		});
		var peak = peakSample('rx'), left = timeX(peak, 100), top = 100 * (1 - peak.rx / max);
		peakMark.style.left = left + '%';
		peakMark.style.top = top + '%';
		peakLabel.style.left = left < 50 ? '4px' : 'auto';
		peakLabel.style.right = left < 50 ? 'auto' : '4px';
		peakLabel.style.top = top < 20 ? '4px' : '-16px';
		peakLabel.textContent = _('60s peak %s').format(fmtMbps(peak.rx * 1000));
		if (pointerX != null) showTip(pointerX);
	}

	var crosshair = svgEl('line', {
		x1: 0, y1: 0, x2: 0, y2: H,
		stroke: 'var(--ns-muted)', 'stroke-width': '1', 'stroke-dasharray': '2 3', visibility: 'hidden'
	});
	svg.appendChild(crosshair);

	function onPointer(ev) {
		pointerX = ev.touches ? ev.touches[0].clientX : ev.clientX;
		showTip(pointerX);
	}
	function showTip(cx) {
		var r = wrap.getBoundingClientRect();
		var plot = svg.getBoundingClientRect();
		var relX = ((cx - plot.left) / Math.max(1, plot.width)) * W;
		var idx = 0;
		while (idx + 1 < hist.length && relX >= (sampleX(idx) + sampleX(idx + 1)) / 2)
			idx++;
		var pt = hist[idx];
		if (!pt) return;
		var hx = sampleX(idx).toFixed(1);
		crosshair.setAttribute('x1', hx);
		crosshair.setAttribute('x2', hx);
		crosshair.setAttribute('visibility', 'visible');
		dom.content(tip, [el('div', {}, pt.ts + (pt.game ? ' · ' + _('Game Protection') : ''))].concat(series.map(function (item) {
			var value = pt[item.key];
			return el('div', {}, item.label + ': ' + (item.key === 'suppress' ? percent(value) :
				fmtMbps(Number.isFinite(value) ? value * 1000 : null)));
		})));
		tip.style.display = 'block';
		tip.style.left = Math.min(Math.max(8, cx - r.left + 12), Math.max(8, r.width - tip.offsetWidth - 8)) + 'px';
		tip.style.top = '10px';
	}
	function onLeave() {
		pointerX = null;
		crosshair.setAttribute('visibility', 'hidden');
		tip.style.display = 'none';
	}
	wrap.addEventListener('mousemove', onPointer);
	wrap.addEventListener('touchstart', onPointer, { passive: true });
	wrap.addEventListener('touchmove', onPointer, { passive: true });
	wrap.addEventListener('touchend', onLeave);
	wrap.addEventListener('touchcancel', onLeave);
	wrap.addEventListener('mouseleave', onLeave);

	return { node: node, update: update, note: note };
}

function buildSpark(key) {
	var svg = svgEl('svg', { viewBox: '0 -2 160 34', preserveAspectRatio: 'none' });
	var line = svgEl('path');
	svg.appendChild(line);
	var placeholder = el('span', {}, '—');
	return { node: el('div', { class: 'ns-spark', 'aria-hidden': 'true' }, [placeholder, svg]), update: function () {
		var peak = peakSample(key);
		var path = peak && seriesPath(key, peak[key] || 1, 160, 30);
		placeholder.hidden = !!path && path.indexOf('L') !== -1;
		svg.style.display = placeholder.hidden ? '' : 'none';
		line.setAttribute('d', path || '');
	} };
}

function buildGauge() {
	var svg = svgEl('svg', { class: 'ns-gauge', viewBox: '0 0 124 66', 'aria-hidden': 'true' });
	var arc = 'M12 60 A50 50 0 0 1 112 60';
	var fill = svgEl('path', { class: 'ns-gauge-level', d: arc, pathLength: 100, 'stroke-dasharray': '100 100' });
	var label = svgEl('text', { x: 62, y: 57 });
	svg.appendChild(svgEl('path', { d: arc }));
	svg.appendChild(fill);
	svg.appendChild(label);
	return { node: svg, update: function (level) {
		var strength = Number.isFinite(level) ? clampPct(level) : null;
		fill.style.visibility = strength > 0 ? 'visible' : 'hidden';
		fill.style.strokeDashoffset = 100 - (strength || 0);
		label.textContent = _('Suppress %s').format(percent(strength));
	} };
}

function bucketCap(cfg, direction, kind, profile) {
	var limit = cfg[direction + '_kbps'], share = cfg[kind + '_pct_' + profile];
	return limit > 0 && Number.isFinite(share) ? limit * share / 100 : null;
}

function buildKpis() {
	function kpi(title, accent, graphic, cap) {
		var badge = el('span'), value = el('span'), sub = el('small');
		var node = el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:var(--ns-' + accent + ')' }, [
			el('div', { class: 'ns-kpi-head' }, [el('h3', {}, title), badge]),
			el('strong', { class: 'ns-mono' }, cap ? [value, cap] : value), sub, graphic.node,
		]);
		return { node: node, update: function (main, detail, chip, level) {
			value.textContent = main;
			sub.textContent = detail;
			badge.hidden = !chip;
			badge.textContent = chip || '';
			graphic.update(level);
		} };
	}
	var engine = kpi(_('Engine State'), 'ok', buildGauge());
	var down = kpi(_('WAN downlink'), 'blue', buildSpark('rx'));
	var up = kpi(_('WAN uplink / game flows'), 'teal', buildSpark('tx'));
	var cap = el('span', { class: 'ns-kpi-cap', title: _('Idle cap') });
	var bulk = kpi(_('Dynamic bulk bucket'), 'warn', buildSpark('bulkDl'), cap);
	return { node: el('div', { class: 'ns-strip' }, [engine.node, down.node, up.node, bulk.node]), update: function (data, flows) {
		var active = sqmActive(data), sqm = data.sqm || {}, cfg = data.config || {};
		var level = active ? sqm.suppress_level : null;
		var stateSummary = !active ? _('Bypassed') : (sqm.game_active ? _('Game Priority') : (sqm.congested ? _('Shaping Active') : _('Idle Full Speed')));
		var stateSub = active ? schedLabel(sqm.sched_mode) + ' · ' + _('WRED') + ' ' + (sqm.wred_en ? _('Enabled') : _('Disabled')) +
			' · ' + _('Suppress') + ': ' + percent(level) : _('Enable SQM to activate QDMA hardware shaping and 8-queue QoS.');
		engine.node.style.setProperty('--ns-accent', !active ? 'var(--ns-muted)' : sqm.game_active ? 'var(--ns-purple)' : 'var(--ns-ok)');
		engine.update(stateSummary, stateSub, null, level);
		var peak = peakSample('rx');
		down.update(fmtMbps(sqm.wan_rx_kbps), _('60s peak %s').format(fmtMbps(peak && peak.rx * 1000)) + ' · ' +
			_('Download limit') + ' ' + mbps(cfg.dl_kbps > 0 ? cfg.dl_kbps : null),
			cfg.dl_kbps > 0 && Number.isFinite(sqm.wan_rx_kbps) ? _('Line utilization %s').format(percent(100 * sqm.wan_rx_kbps / cfg.dl_kbps)) : null);
		up.update(fmtMbps(sqm.wan_tx_kbps), _('Q7 entries: %s').format(reading(flows.values[7])) + ' · ' +
			_('Auto-Demote') + ' ' + reading(sqm.auto_demoted_flows), _('Game flows: %s').format(reading(sqm.game_flows)));
		var idleCap = bucketCap(cfg, 'dl', 'bulk', 'idle');
		cap.textContent = ' / ' + mbps(idleCap);
		bulk.update(mbps(active ? sqm.bulk_rate_dl_kbps : null, idleCap !== null),
			_('BT bucket') + ' ' + ratePair(active ? sqm.bt_rate_dl_kbps : null, bucketCap(cfg, 'dl', 'bt', 'idle')) +
			' · ' + _('Rev-Sync') + ' ' + reading(sqm.foe_rev_synced) +
			(data.wed_active === false ? '' : ' · ' + _('WED Safe') + ' ' + reading(sqm.wed_qid_skipped)),
			_('FOE rewrites: %s').format(reading(sqm.foe_rewrites_ok)));
	} };
}

function buildBuckets() {
	var note = el('span', { class: 'ns-muted' }, _('Bar = current limit · markers = idle / game caps'));
	var empty = el('div', { class: 'ns-muted ns-empty' }, _('No active SQM rate buckets.'));
	var body = el('div', { class: 'ns-buckets' });
	function bullet(label, kind, direction) {
		var value = el('span', { class: 'ns-mono' }), fill = el('div', { class: 'ns-bullet-fill' });
		var idle = el('span', { class: 'ns-marker', role: 'img' }), game = el('span', { class: 'ns-marker ns-marker-game', role: 'img' });
		var track = el('div', { class: 'ns-bullet-track' }, [fill, idle, game]);
		body.appendChild(el('div', { style: '--ns-accent:var(--ns-' + (kind === 'bulk' ? 'warn' : 'err') + ')' }, [
			el('div', { class: 'ns-bullet-head' }, [el('b', {}, label), value]), track,
		]));
		function marker(node, cfg, profile, text) {
			var share = cfg[kind + '_pct_' + profile];
			node.hidden = !Number.isFinite(share);
			if (node.hidden) return;
			node.style.left = clampPct(share) + '%';
			node.title = text + ': ' + mbps(bucketCap(cfg, direction, kind, profile)) + ' (' + percent(share) + ')';
			node.setAttribute('aria-label', node.title);
		}
		return function (sqm, cfg) {
			var limit = cfg[direction + '_kbps'], current = sqm[kind + '_rate_' + direction + '_kbps'];
			var share = limit > 0 && Number.isFinite(current) ? 100 * current / limit : null;
			value.textContent = ratePair(current, limit > 0 ? limit : null) + ' (' + percent(share) + ')';
			track.hidden = !(limit > 0);
			fill.style.width = (share === null ? 0 : clampPct(share)) + '%';
			marker(idle, cfg, 'idle', _('Idle cap'));
			marker(game, cfg, 'game', _('Game cap'));
		};
	}
	var rows = [
		bullet(_('Bulk DL Meter (Q1)'), 'bulk', 'dl'), bullet(_('BT DL Meter (Q0)'), 'bt', 'dl'),
		bullet(_('Bulk uplink'), 'bulk', 'ul'), bullet(_('BT uplink'), 'bt', 'ul'),
	];
	var scale = el('p', { class: 'ns-fullscale' });
	body.appendChild(el('div', {}, [el('div', { class: 'ns-scale' }, [0, 25, 50, 75, 100].map(function (tick) {
		return el('span', {}, percent(tick));
	})), scale]));
	return { node: el('div', { class: 'ns-card' }, [cardHead(_('Rate bucket utilization'), note), empty, body]), update: function (data) {
		body.hidden = !sqmActive(data);
		empty.hidden = !body.hidden;
		if (body.hidden) return;
		var cfg = data.config || {};
		rows.forEach(function (row) { row(data.sqm, cfg); });
		scale.textContent = _('Full scale: down %s · up %s').format(mbps(cfg.dl_kbps > 0 ? cfg.dl_kbps : null), mbps(cfg.ul_kbps > 0 ? cfg.ul_kbps : null));
	} };
}

function restoreEvents() {
	var now = trendTime();
	try {
		var saved = JSON.parse(sessionStorage.getItem(eventKey));
		state.events = Array.isArray(saved) ? saved.filter(function (item) {
			return item && Number.isFinite(item.stamp) && item.stamp <= now && now - item.stamp <= 120000 &&
				Number.isFinite(item.reason) && Number.isFinite(item.level) && ['ok', 'warn', 'purple'].includes(item.color);
		}).slice(0, 20) : [];
	} catch (err) { state.events = []; }
}

function recordAdjustment(data, stamp) {
	if (state.paused) return;
	var sqm = data.sqm || {};
	if (!sqmActive(data) || !Number.isFinite(sqm.last_adjust_reason) || !Number.isFinite(sqm.suppress_level) ||
	    sqm.congested == null || sqm.game_active == null) {
		state.lastAdjustment = null;
		return;
	}
	var item = { stamp: stamp, reason: sqm.last_adjust_reason, level: sqm.suppress_level, bulk: sqm.bulk_rate_dl_kbps,
		congested: !!sqm.congested, game: !!sqm.game_active };
	var last = state.lastAdjustment;
	if (last) {
		item.gameChanged = item.game !== last.game;
		item.congestionChanged = item.congested !== last.congested;
		if (item.reason === last.reason && !item.gameChanged && !item.congestionChanged && Math.abs(item.level - last.level) < 10) return;
		if (item.gameChanged || (item.reason === 2 && item.reason !== last.reason)) item.color = 'purple';
		else if (item.congestionChanged) item.color = item.congested ? 'warn' : 'ok';
		else if (item.level < last.level || item.reason === 5) item.color = 'ok';
		else item.color = item.congested || item.level > 0 || item.reason === 3 || item.reason === 4 ? 'warn' : 'ok';
		state.events.unshift(item);
		if (state.events.length > 20) state.events.pop();
		storeSeries(eventKey, state.events);
	}
	state.lastAdjustment = item;
}

function buildEventFeed() {
	var empty = el('div', { class: 'ns-muted ns-empty' });
	var list = el('div', { class: 'ns-feed' });
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
	function endFade(ev) { ev.currentTarget.classList.remove('ns-event-new'); }
	function row(item, fresh) {
		var labels = [reasonLabel(item.reason)];
		if (item.congestionChanged && !(item.congested && item.reason === 3))
			labels.push(item.congested ? _('Link Congestion') : _('Congestion cleared'));
		if (item.gameChanged) labels.push(item.game ? _('Game flows active') : _('Game flows idle'));
		return el('div', { class: 'ns-event' + (fresh && !reduce.matches ? ' ns-event-new' : ''),
			animationend: endFade, animationcancel: endFade }, [
			el('time', { class: 'ns-mono', datetime: new Date(item.stamp).toISOString() }, timeLabel(item.stamp)),
			el('span', { style: 'color:var(--ns-' + item.color + ')' }, labels.join(' · ') + ' → ' +
				_('Suppress %s').format(percent(item.level)) + ' · ' + _('Bulk bucket') + ' ' + fmtMbps(item.bulk)),
		]);
	}
	state.events.forEach(function (item) { list.appendChild(row(item, false)); });
	var latest = state.events[0];
	return { node: el('div', { class: 'ns-card' }, [
		cardHead(_('Rate adjustments'), el('span', { class: 'ns-muted' }, _('Latest 20 changes'))), empty, list,
	]), update: function (data) {
		empty.hidden = !!state.events.length;
		if (!empty.hidden) {
			var reason = (data.sqm || {}).last_adjust_reason;
			empty.textContent = _('No recent adjustments · current reason: %s').format(reason == null ? '—' : reasonLabel(reason));
		} else if (latest !== state.events[0]) {
			latest = state.events[0];
			list.insertBefore(row(latest, true), list.firstChild);
			if (list.children.length > 20) list.removeChild(list.lastChild);
		}
	} };
}

function recordQueueHits(data, stamp) {
	var hits = queueCounters((data.sqm || {}).class_hits);
	var previous = state.hitSample;
	state.hitSample = !state.paused && sqmActive(data) && hits.total !== null ? { stamp: stamp, values: hits.values } : null;
	state.hitRates = null;
	if (!previous || !state.hitSample || stamp <= previous.stamp) return;
	var deltas = hits.values.map(function (current, index) { return (current - previous.values[index]) >>> 0; });
	if (deltas.some(function (delta) { return delta > 0x80000000; })) return;
	state.hitRates = deltas.map(function (delta) { return delta * 1000 / (stamp - previous.stamp); });
}

function resetQueueCounters() {
	state.queueSamples = {};
	state.queueRates = {};
}

function resetLiveSamples() {
	state.hitSample = state.hitRates = state.lastAdjustment = null;
	resetQueueCounters();
}

function queueVector(raw) {
	if (!Array.isArray(raw) || raw.length !== QUEUES.length) return null;
	var values = Array.from(raw);
	return values.every(isUint32) ? values : null;
}

function readQueueSamples(data, stamp) {
	var blocks = (data.sqm || {}).queues, samples = {};
	if (!sqmActive(data) || !Array.isArray(blocks)) return samples;
	Object.keys(QUEUE_DIRS).forEach(function (dir) {
		var matches = blocks.filter(function (block) { return block && block.dir === dir; });
		if (matches.length !== 1) return;
		var block = matches[0];
		if (!isUint32(block.qdma) || !isUint32(block.chan)) return;
		var tx = queueVector(block.tx), drop = queueVector(block.drop);
		if (!tx || !drop) return;
		samples[dir] = { stamp: stamp, qdma: block.qdma, chan: block.chan, tx: tx, drop: drop };
	});
	return samples;
}

function recordQueueCounters(data, stamp) {
	var previous = state.queueSamples;
	resetQueueCounters();
	if (state.paused || !Number.isFinite(stamp)) return;
	state.queueSamples = readQueueSamples(data, stamp);
	Object.keys(state.queueSamples).forEach(function (dir) {
		var current = state.queueSamples[dir], last = previous[dir];
		if (!last || last.qdma !== current.qdma || last.chan !== current.chan || stamp <= last.stamp) return;
		var dt = stamp - last.stamp, rates = [];
		for (var index = 0; index < current.tx.length; index++) {
			var sent = (current.tx[index] - last.tx[index]) >>> 0, lost = (current.drop[index] - last.drop[index]) >>> 0;
			if (sent > 0x80000000 || lost > 0x80000000) return;
			rates.push({ tx: sent * 1000 / dt, drop: lost * 1000 / dt,
				ratio: sent + lost ? Math.min(1, Math.max(0, lost / (sent + lost))) : null });
		}
		state.queueRates[dir] = rates;
	});
}

function fmtQueueNumber(value) {
	if (value >= 1000000) return _('%sM').format(Number((value / 1000000).toFixed(1)));
	if (value >= 1000) return _('%sk').format(Number((value / 1000).toFixed(1)));
	return value > 0 && value < 0.01 ? '<0.01' : String(Number(value.toFixed(2)));
}

function buildLanePlot(canvas) {
	var ctx = canvas.getContext('2d');
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
	var media = [reduce, window.matchMedia('(prefers-color-scheme: dark)')];
	var lanes = QUEUES.map(function () { return { share: null, particles: [], spawnRate: 0, credit: 0, dropCredit: 0, dropAge: 1, dropPulse: null }; });
	var gate = 0.72, fall = 0.22, source = null, gateLabel = null;
	var width = 0, height = 0, trackColor, muted, errorColor, frame = null, lastFrame = null, suspended = false, disposed = false;
	function clearLane(lane) {
		lane.particles.length = 0;
		lane.credit = lane.dropCredit = 0;
		lane.dropAge = 1;
		lane.dropPulse = null;
	}
	function stop() {
		if (frame !== null) window.cancelAnimationFrame(frame);
		frame = lastFrame = null;
		lanes.forEach(clearLane);
	}
	function canMove() {
		return !disposed && !suspended && ctx && width && height && canvas.isConnected &&
			document.visibilityState === 'visible' && !state.paused && !reduce.matches &&
			lanes.some(function (lane) { return lane.spawnRate > 0 || lane.particles.length || lane.dropPulse !== null; });
	}
	function bar(top, length, color, alpha) {
		if (!(length > 0)) return;
		ctx.fillStyle = color;
		ctx.globalAlpha = alpha;
		ctx.beginPath();
		if (ctx.roundRect) ctx.roundRect(0, top, length, 14, 7);
		else ctx.rect(0, top, length, 14);
		ctx.fill();
		ctx.globalAlpha = 1;
	}
	function paintGate(gateX) {
		ctx.strokeStyle = muted;
		ctx.setLineDash([3, 3]);
		ctx.beginPath();
		ctx.moveTo(gateX, 11);
		ctx.lineTo(gateX, height);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.fillStyle = muted;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		var half = Math.min(width, ctx.measureText(gateLabel).width) / 2;
		ctx.fillText(gateLabel, Math.max(half, Math.min(width - half, gateX)), 0, width);
	}
	function markDrop(lane) {
		lane.dropCredit = Math.max(0, lane.dropCredit - 1);
		lane.dropAge = 0;
	}
	function paintDot(progress, dropped, color, center, length, rowHeight) {
		var falling = dropped && progress >= gate;
		var descent = falling ? (progress - gate) / fall : 0;
		ctx.fillStyle = falling ? errorColor : color;
		ctx.globalAlpha = 1 - descent;
		ctx.beginPath();
		ctx.arc(3 + (falling ? gate : progress) * length, center + descent * descent * rowHeight * 0.42, 2.5, 0, 2 * Math.PI);
		ctx.fill();
	}
	function paint(seconds, elapsed) {
		if (!ctx || !width || !height || !canvas.isConnected) return;
		ctx.clearRect(0, 0, width, height);
		var length = Math.max(0, width - 6), gateX = 3 + gate * length, rowHeight = height / lanes.length;
		var total = lanes.reduce(function (sum, lane) { return sum + lane.particles.length; }, 0);
		var reservedPulse = gateLabel ? 1 : 0, laneLimit = 45 - reservedPulse, limit = 300 - lanes.length * reservedPulse;
		lanes.forEach(function (lane, index) {
			var center = (index + 0.5) * rowHeight;
			bar(center - 7, width, trackColor, 1);
			bar(center - 7, width * lane.share, lane.color, 0.28);
			if (lane.share === null) {
				ctx.fillStyle = muted;
				ctx.textAlign = 'center';
				ctx.textBaseline = 'middle';
				ctx.fillText('—', width / 2, center);
			}
		});
		if (gateLabel) paintGate(gateX);
		lanes.forEach(function (lane, index) {
			var dots = lane.particles, center = (index + 0.5) * rowHeight;
			var color = gateLabel && QUEUES[index].color === '--ns-err' ? muted : lane.color;
			if (seconds && lane.ratio > 0) lane.dropAge += elapsed;
			for (var pos = dots.length - 1; pos >= 0; pos--) {
				var dot = dots[pos], beforeGate = dot.progress < gate;
				dot.progress += seconds * 0.5;
				if (beforeGate && dot.progress >= gate && lane.ratio > 0) {
					lane.dropCredit += lane.ratio;
					if (lane.dropCredit >= 1 || lane.dropAge >= 1) {
						dot.dropped = true;
						markDrop(lane);
					}
				}
				if (dot.progress >= (dot.dropped ? gate + fall : 1)) { dots.splice(pos, 1); total--; }
			}
			if (seconds && lane.dropPulse !== null) {
				lane.dropPulse += elapsed * 0.5;
				if (lane.dropPulse >= gate + fall) lane.dropPulse = null;
			}
			if (seconds && lane.ratio > 0 && lane.dropAge >= 1 && lane.dropPulse === null) {
				lane.dropPulse = gate;
				markDrop(lane);
			}
			if (!seconds && lane.ratio > 0) {
				ctx.fillStyle = errorColor;
				ctx.globalAlpha = 0.25 + 0.75 * lane.ratio;
				ctx.fillRect(gateX - 1.5, center - 7, 3, 14);
				ctx.globalAlpha = 1;
			}
			lane.credit += seconds * lane.spawnRate;
			var count = Math.min(Math.floor(lane.credit), laneLimit - dots.length, limit - total);
			lane.credit %= 1;
			total += count;
			while (count-- > 0) dots.push({ progress: 0, dropped: false });
			dots.forEach(function (dot) {
				paintDot(dot.progress, dot.dropped, color, center, length, rowHeight);
			});
			if (lane.dropPulse !== null) paintDot(lane.dropPulse, true, color, center, length, rowHeight);
			ctx.globalAlpha = 1;
		});
	}
	function animate(now) {
		frame = null;
		if (!canMove()) { stop(); paint(0); return; }
		var elapsed = lastFrame === null ? 0 : Math.max(0, (now - lastFrame) / 1000);
		paint(Math.min(0.1, elapsed), elapsed);
		lastFrame = now;
		frame = window.requestAnimationFrame(animate);
	}
	function sync() {
		if (disposed) return;
		if (!canMove()) { stop(); paint(0); }
		else if (frame === null) frame = window.requestAnimationFrame(animate);
	}
	function resize() {
		if (disposed || !ctx || !canvas.isConnected) { stop(); return; }
		var bounds = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
		width = bounds.width;
		height = bounds.height;
		if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr);
		if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		var style = window.getComputedStyle(canvas);
		trackColor = style.getPropertyValue('--ns-track').trim();
		muted = style.getPropertyValue('--ns-muted').trim();
		errorColor = style.getPropertyValue('--ns-err').trim();
		lanes.forEach(function (lane, index) { lane.color = style.getPropertyValue(QUEUES[index].color).trim(); });
		sync();
	}
	var observer = window.ResizeObserver ? new ResizeObserver(resize) : null;
	if (observer) observer.observe(canvas);
	else window.addEventListener('resize', resize);
	document.addEventListener('visibilitychange', sync);
	media.forEach(function (query) {
		if (query.addEventListener) query.addEventListener('change', resize);
		else query.addListener(resize);
	});
	return {
		update: function (flows, dir, rates, wred) {
			var nextSource = rates ? dir : null;
			if (source !== nextSource) stop();
			source = nextSource;
			gateLabel = rates ? (wred ? _('WRED') : _('Tail drop')) : null;
			lanes.forEach(function (lane, index) {
				var idx = QUEUES[index].idx, counter = rates && rates[idx];
				var pps = counter ? counter.tx : state.hitRates && state.hitRates[idx];
				lane.share = flows.total === null ? null : flows.total ? flows.values[idx] / flows.total : 0;
				lane.ratio = counter && counter.ratio;
				lane.spawnRate = Math.max(lane.ratio > 0 ? 1 : 0, Math.min(28, 3.5 * Math.log1p(pps || 0)));
				if (!(lane.ratio > 0)) { lane.dropAge = 1; lane.dropCredit = 0; }
				if (!rates && !lane.spawnRate) clearLane(lane);
			});
			resize();
		},
		resize: resize,
		suspend: function (value) { suspended = value; sync(); },
		dispose: function () {
			disposed = true;
			stop();
			if (observer) observer.disconnect();
			else window.removeEventListener('resize', resize);
			document.removeEventListener('visibilitychange', sync);
			media.forEach(function (query) {
				if (query.removeEventListener) query.removeEventListener('change', resize);
				else query.removeListener(resize);
			});
		},
	};
}

function buildQueueCard() {
	var canvas = el('canvas', { role: 'img', 'aria-label': _('Current entries') });
	var plot = buildLanePlot(canvas);
	var lanes = el('div', { class: 'ns-lanes' }, el('div', { class: 'ns-lane-stage' }, canvas));
	var wred = el('span', { class: 'ns-chip' }, _('WRED'));
	var note = el('span', { class: 'ns-muted' });
	var shownData, directions = [], shownRates = {};
	var selector = el('div', { class: 'ns-presets', role: 'group', 'aria-label': _('Queue direction'), hidden: '' },
		Object.keys(QUEUE_DIRS).map(function (dir) {
			return el('button', { type: 'button', class: 'ns-btn', 'data-dir': dir, 'aria-pressed': String(dir === state.queueDir),
				click: function () {
					if (dir === state.queueDir) return;
					state.queueDir = dir;
					update(shownData, queueCounters(shownData.sqm.class_flows));
				},
			}, QUEUE_DIRS[dir]);
		}));
	var singleDir = el('span', { class: 'ns-chip', hidden: '' });
	function qname(queue) {
		return el('span', { class: 'ns-qname' }, [
			el('i', { class: 'ns-qdot', style: 'background:var(' + queue.color + ')' }), queue.tag,
		]);
	}
	var head = el('tr'), body = el('tbody');
	var rows = QUEUES.map(function (queue, index) {
		var mode = el('small'), stat = el('b'), rate = el('small'), total = el('b'), caption = el('small');
		var style = 'grid-row:' + (index + 1);
		lanes.appendChild(el('div', { class: 'ns-lane-name', style: style }, [qname(queue), mode]));
		lanes.appendChild(el('div', { class: 'ns-lane-stat ns-mono', style: style }, [stat, rate]));
		lanes.appendChild(el('div', { class: 'ns-lane-total ns-mono', style: style }, [total, caption]));
		return function (data, flows, hits, rates, dir) {
			var sqm = data.sqm || {};
			var sched = sqm.sched_mode != null ? sqm.sched_mode : (data.config || {}).sched_mode;
			var hybrid = sched === 2 || sched === 'sp2wrr6';
			var counter = rates && rates[queue.idx];
			mode.textContent = hybrid ? (queue.idx >= 6 ? _('SP') : _('WRR')) : sched == null ? '—' : schedLabel(sched);
			if (queue.idx <= 1) mode.textContent += ' · ' + _('Limit %s').format(mbps(sqmActive(data)
				? sqm[(queue.idx === 1 ? 'bulk_rate_' : 'bt_rate_') + dir + '_kbps'] : null));
			var entries = reading(flows.values[queue.idx]), label = queue.tag + ': ' + entries;
			rate.classList.toggle('ns-drop', !!counter && counter.drop > 0);
			if (counter) {
				stat.textContent = _('TX %s pps').format(fmtQueueNumber(counter.tx));
				rate.textContent = _('Drops %s/s').format(fmtQueueNumber(counter.drop));
				total.textContent = counter.ratio === null ? '—' : _('%s%% dropped').format(fmtQueueNumber(100 * counter.ratio));
				caption.textContent = _('Drop ratio');
				return label + ' · ' + stat.textContent + ' · ' + rate.textContent;
			}
			stat.textContent = _('%s entries').format(entries);
			var perSecond = state.hitRates && state.hitRates[queue.idx];
			rate.textContent = _('Hits: %s/s').format(perSecond == null ? '—' :
				perSecond > 0 && perSecond < 0.01 ? '<0.01' : Number(perSecond.toFixed(2)));
			total.textContent = reading(hits.values[queue.idx]);
			caption.textContent = _('Cumulative hits');
			return label;
		};
	});
	var details = el('details', { class: 'ns-details' }, [
		el('summary', {}, _('Table view')),
		el('table', { class: 'ns-queues', 'aria-label': _('8-Queue Hardware Distribution') }, [
			el('thead', {}, head), body,
		]),
		el('div', { class: 'ns-muted' }, _('Entries come from the latest hardware flow table scan. Hits count classification events and persist after flows expire. Each bar shows the queue’s share of its column.')),
	]);
	function update(data, flows) {
		var sqm = data.sqm || {}, hits = queueCounters(sqm.class_hits);
		if (!state.paused || shownData !== data) {
			shownData = data;
			directions = Object.keys(state.paused ? readQueueSamples(data, state.sampleTime) : state.queueSamples);
			shownRates = state.queueRates;
		}
		if (directions.length === 1) state.queueDir = directions[0];
		var dir = directions.length ? state.queueDir : 'dl', rates = shownRates[dir];
		selector.hidden = directions.length < 2;
		selector.querySelectorAll('button').forEach(function (button) {
			button.setAttribute('aria-pressed', String(button.dataset.dir === dir));
		});
		singleDir.hidden = directions.length !== 1;
		singleDir.textContent = QUEUE_DIRS[dir];
		wred.hidden = !sqm.wred_en;
		note.textContent = rates ? _('Particles = dequeued packets · red = dropped at WRED · bar = share of current entries') :
			_('SP/WRR scheduling · particles = classification hits · bar = share of current entries');
		canvas.setAttribute('aria-label', (rates ? QUEUE_DIRS[dir] + ' · ' : '') + _('Current entries') + ': ' +
			rows.map(function (row) { return row(data, flows, hits, rates, dir); }).join(', '));
		if (head.children.length !== (rates ? 5 : 3)) {
			var columns = [_('Queue'), _('Current entries'), _('Cumulative hits')];
			if (rates) columns.push(_('TX pps'), _('Drops/s'));
			dom.content(head, columns.map(function (label) { return el('th', { scope: 'col' }, label); }));
		}
		dom.content(body, QUEUES.map(function (queue) {
			var cells = [el('th', { scope: 'row' }, qname(queue)), queueCell(flows, queue), queueCell(hits, queue)];
			if (rates) {
				var counter = rates[queue.idx];
				cells.push(el('td', { class: 'ns-mono' }, fmtQueueNumber(counter.tx)),
					el('td', { class: 'ns-mono' + (counter.drop > 0 ? ' ns-drop' : '') }, fmtQueueNumber(counter.drop)));
			}
			return el('tr', {}, cells);
		}));
		plot.update(flows, dir, rates, sqm.wred_en);
	}
	return { node: el('div', { class: 'ns-card' }, [
		cardHead(_('Live 8-queue scheduling'), el('div', { class: 'ns-group' }, [selector, singleDir, note, wred]), 9), lanes, details,
	]), plot: plot, update: update };
}

function writeConfig(cfg, switchKey, submitted) {
	if (state.saving || !state.data.available || !state.data.config) return;
	state.saving = true;
	state.pendingSwitch = switchKey;
	state.refreshId++;
	renderSettings();
	return callSqmConfig.apply(null, SQM_PARAMS.map(function (key) { return cfg[key]; })).then(function (res) {
		if (res && res.ok) {
			if (!switchKey) ui.addNotification(null, E('p', {}, _('NPU Hardware SQM settings applied.')), 'info');
		} else {
			ui.addNotification(null, E('p', {}, [document.createTextNode(diagnostics.describe(res))]), 'error');
		}
		if (res && (res.ok || res.saved)) {
			resetQueueCounters();
			state.data.config = cfg;
			syncFormFromConfig(cfg, submitted || state.savedForm);
			return refresh(true);
		}
	}).catch(function (err) {
		ui.addNotification(null, E('p', {}, [document.createTextNode(diagnostics.describe({ error: 'transport', detail: err && err.message }))]), 'error');
	}).then(function () {
		state.saving = false;
		state.pendingSwitch = null;
		renderSettings();
	});
}

function applyConfig(trigger) {
	if (!state.form || state.saving || !state.data.available) return;
	var invalid = state.drawer.querySelector('input:invalid');
	if (invalid) {
		if (!state.drawer.open) openDrawer(trigger);
		var details = invalid.closest('details');
		if (details) details.open = true;
		invalid.focus();
		invalid.reportValidity();
		return;
	}
	var submitted = Object.assign({}, state.form);
	var cfg = {};
	SQM_PARAMS.forEach(function (key) {
		if (key === 'ul_kbps') cfg[key] = Math.round(Number(submitted.ul_mbps) * 1000);
		else if (key === 'dl_kbps') cfg[key] = Math.round(Number(submitted.dl_mbps) * 1000);
		else cfg[key] = key === 'sched_mode' ? submitted[key] : Number(submitted[key]);
	});
	return writeConfig(cfg, null, submitted);
}

function fieldNum(label, key, min, max) {
	return el('label', { class: 'ns-field' }, [
		el('span', { class: 'ns-field-lbl' }, label),
		el('input', {
			type: 'number',
			name: key,
			required: true,
			step: key === 'ul_mbps' || key === 'dl_mbps' ? '0.001' : '1',
			min: String(min),
			max: String(max),
			value: String(state.form[key]),
			change: function (ev) {
				state.form[key] = ev.target.value;
				renderDirty();
			},
			input: function (ev) {
				state.form[key] = ev.target.value;
				renderDirty();
			},
		}),
	]);
}

function fieldSwitch(label, key, onText, offText) {
	var checked = !!state.form[key];
	return el('div', { class: 'ns-field' }, [
		el('span', { class: 'ns-field-lbl' }, label),
		el('label', { class: 'ns-switch-box' }, [
			el('span', { 'data-on': onText, 'data-off': offText }, checked ? onText : offText),
			el('input', {
				type: 'checkbox',
				name: key,
				class: 'ns-switch',
				checked: checked,
				role: 'switch',
				'aria-label': label,
				change: function (ev) {
					state.form[key] = ev.target.checked ? 1 : 0;
					ev.target.previousElementSibling.textContent = ev.target.checked ? onText : offText;
					renderDirty();
				},
			}),
			el('span', { class: 'ns-switch-track', 'aria-hidden': 'true' }),
		]),
	]);
}

function applyPreset(name) {
	Object.assign(state.form, PRESETS[name].values);
	syncDrawerFields();
	renderDirty();
}

function matchedPreset(values) {
	return Object.keys(PRESETS).filter(function (name) {
		var preset = PRESETS[name].values;
		return Object.keys(preset).every(function (key) { return !fieldChanged(key, values[key], preset[key]); });
	})[0];
}

function presetButtons(quick) {
	return el('div', { class: 'ns-presets', role: 'group', 'aria-label': _('Preset') },
		Object.keys(PRESETS).map(function (name) {
			return el('button', {
				type: 'button', class: 'ns-btn', 'data-preset': name,
				click: function (ev) {
					if (quick && state.dirty && !window.confirm(_('Apply this preset and save your other unsaved changes?'))) return;
					applyPreset(name);
					if (quick) applyConfig(ev.currentTarget);
				},
			}, PRESETS[name].label);
		}));
}

function markPresets(group, match) {
	group.querySelectorAll('button').forEach(function (button) {
		button.setAttribute('aria-pressed', String(button.dataset.preset === match));
		button.disabled = state.saving || !state.data.available;
	});
}

function syncDrawerFields() {
	state.drawer.querySelectorAll('[name]').forEach(function (input) {
		var value = state.form[input.name];
		if (input.type === 'checkbox') {
			input.checked = !!value;
			var caption = input.previousElementSibling;
			caption.textContent = input.checked ? caption.dataset.on : caption.dataset.off;
		} else if (fieldChanged(input.name, input.value, value)) {
			input.value = value;
		}
	});
}

function dirtyBadge() {
	return el('span', { class: 'ns-dirty', hidden: '' }, _('Unsaved changes'));
}

function renderDirty() {
	updateDirty();
	state.root.querySelectorAll('.ns-dirty').forEach(function (badge) { badge.hidden = !state.dirty; });
	state.drawer.querySelector('.ns-discard').disabled = !state.dirty || state.saving || !state.data.config;
	var save = state.drawer.querySelector('.ns-apply');
	save.disabled = state.saving || !state.data.available || !state.data.config;
	save.textContent = state.saving ? _('Applying...') : _('Save & Apply');
	markPresets(state.drawer.querySelector('.ns-presets'), matchedPreset(state.form));
}

function openDrawer(trigger) {
	if (!state.drawer || state.drawer.open) return;
	state.drawerTrigger = trigger || state.settings.edit;
	state.drawer.showModal();
	state.settings.edit.setAttribute('aria-expanded', 'true');
	state.drawer.querySelector('button').focus();
}

function buildSettings() {
	var summary = el('span', { class: 'ns-summary-text' });
	var presets = presetButtons(true);
	var edit = el('button', {
		type: 'button', class: 'ns-btn', 'aria-controls': 'ns-sqm-drawer', 'aria-expanded': 'false',
		click: function (ev) { openDrawer(ev.currentTarget); },
	}, _('Edit'));
	var toggles = {};
	var scheduler = el('small'), demote = el('small'), game = el('small'), adjust = el('small');
	function feature(title, subtitle, icon, accent, key) {
		var children = [
			el('span', { class: 'ns-feature-icon', 'aria-hidden': 'true' }, icon),
			el('span', { class: 'ns-feature-copy' }, [el('strong', {}, title), subtitle]),
		];
		if (key) {
			toggles[key] = el('input', {
				type: 'checkbox', class: 'ns-switch', role: 'switch', 'aria-label': title,
				change: function (ev) {
					var cfg = Object.assign({}, state.data.config);
					cfg[key] = ev.target.checked ? 1 : 0;
					writeConfig(cfg, key);
				},
			});
			children.push(toggles[key], el('span', { class: 'ns-switch-track', 'aria-hidden': 'true' }));
		}
		return el(key ? 'label' : 'div', { class: 'ns-feature', style: '--ns-accent:var(--ns-' + accent + ')' }, children);
	}
	var node = el('div', { class: 'ns-settings' }, [
		el('div', { class: 'ns-policy' }, [
			el('div', { class: 'ns-summary' }, [el('strong', {}, _('Policy')), summary, dirtyBadge()]),
			presets, edit,
		]),
		el('div', { class: 'ns-features' }, [
			feature(_('SQM engine'), scheduler, '●', 'ok', 'enabled'),
			feature(_('Hardware WRED'), el('small', {}, _('Active queue management')), 'W', 'warn', 'wred'),
			feature(_('Zero-Rule Auto-Demote'), demote, 'ZR', 'primary', 'auto_demote'),
			feature(_('Game flow priority'), game, 'G', 'purple'),
			feature(_('Automatic rate control'), adjust, '↻', 'primary'),
		]),
	]);
	return { node: node, edit: edit, update: function (cfg, sqm) {
		var match = matchedPreset(cfg);
		summary.textContent = '↓' + fmtMbps(cfg.dl_kbps) + ' / ↑' + fmtMbps(cfg.ul_kbps) + ' · ' +
			schedLabel(cfg.sched_mode) + ' · ' + (Number(cfg.wred) ? _('WRED On') : _('WRED Off')) + ' · ' +
			_('Preset') + ': ' + (match ? PRESETS[match].label : _('Custom')) + ' · ' + _('Token bucket: %s KiB').format(cfg.bucket_kib);
		summary.title = summary.textContent;
		markPresets(presets, match);
		Object.keys(toggles).forEach(function (key) {
			var input = toggles[key];
			if (state.pendingSwitch !== key) input.checked = !!Number(cfg[key]);
			input.disabled = state.saving;
			input.parentNode.classList.toggle('ns-off', !input.checked);
		});
		scheduler.textContent = schedLabel(cfg.sched_mode);
		demote.textContent = _('Demote after %s ms').format(cfg.demote_age_ms);
		game.textContent = (sqm.game_active == null ? '—' : sqm.game_active ? _('Game flows active') : _('Game flows idle')) +
			' · ' + _('Hold: %s ms').format(cfg.game_hold_ms);
		adjust.textContent = _('Suppress') + ': ' + (Number.isFinite(sqm.suppress_level) ? sqm.suppress_level + '%' : '—') +
			' · ' + (sqm.last_adjust_reason == null ? '—' : reasonLabel(sqm.last_adjust_reason));
	} };
}

function renderSettings() {
	var data = state.data;
	state.settings.node.hidden = !data.available || !data.config;
	if (!state.settings.node.hidden) {
		if (!state.form) syncFormFromConfig(data.config);
		if (!state.drawer) {
			state.drawer = buildDrawer();
			state.root.appendChild(state.drawer);
		}
		state.settings.update(data.config, data.sqm || {});
	}
	if (state.drawer) {
		syncDrawerFields();
		renderDirty();
	}
}

function buildDrawer() {
	var f = state.form, d = state.data;
	var bandwidth = el('div', { class: 'ns-form-grid' }, [
		fieldSwitch(_('Enable NPU SQM'), 'enabled', _('Enabled'), _('Bypassed')),
		fieldNum(_('Download Limit (Mbps)'), 'dl_mbps', 0, 10000),
		fieldNum(_('Upload Limit (Mbps)'), 'ul_mbps', 0, 10000),
		el('label', { class: 'ns-field' }, [
			el('span', { class: 'ns-field-lbl' }, _('WAN PSE Port')),
			el('select', {
				name: 'wan_port',
				change: function (ev) { state.form.wan_port = Number(ev.target.value); renderDirty(); },
			}, [
				el('option', { value: '1', selected: f.wan_port === 1 }, _('GDM1 (1 · Ethernet WAN)')),
				el('option', { value: '2', selected: f.wan_port === 2 }, _('GDM2 (2 · XPON / SFP)')),
				el('option', { value: '3', selected: f.wan_port === 3 }, d.has_wifi === false ? _('GDM3 (3)') : _('GDM3 (3 · Wi-Fi / Aux)')),
				el('option', { value: '9', selected: f.wan_port === 9 }, _('GDM4 (9 · 2.5G WAN)')),
			]),
		]),
	]);
	var queues = el('div', { class: 'ns-form-grid' }, [
		el('label', { class: 'ns-field' }, [
			el('span', { class: 'ns-field-lbl' }, _('Queue Scheduler')),
			el('select', {
				name: 'sched_mode',
				change: function (ev) { state.form.sched_mode = ev.target.value; renderDirty(); },
			}, [
				el('option', { value: 'sp2wrr6', selected: f.sched_mode === 'sp2wrr6' }, _('SP2+WRR6 (Recommended)')),
				el('option', { value: 'sp', selected: f.sched_mode === 'sp' }, _('SP (Strict Priority)')),
				el('option', { value: 'wrr', selected: f.sched_mode === 'wrr' }, _('WRR (Weighted RR)')),
			]),
		]),
		fieldNum(_('Token Bucket (KiB)'), 'bucket_kib', 16, 1024),
		fieldSwitch(_('Hardware WRED'), 'wred', _('Enabled'), _('Disabled')),
		fieldSwitch(_('Zero-Rule Auto-Demote'), 'auto_demote', _('Enabled'), _('Disabled')),
	]);
	var advanced = el('details', { class: 'ns-details' }, [
		el('summary', {}, _('Advanced Tuning (Dynamic Suppression, WRED, Auto-Demotion & RTT)')),
		el('div', { class: 'ns-form-grid' }, [
			fieldNum(_('Bulk Idle (%)'), 'bulk_pct_idle', 10, 100),
			fieldNum(_('Bulk Game (%)'), 'bulk_pct_game', 10, 100),
			fieldNum(_('BT Idle (%)'), 'bt_pct_idle', 5, 100),
			fieldNum(_('BT Game (%)'), 'bt_pct_game', 5, 100),
			fieldNum(_('Load Threshold (%)'), 'load_thresh_pct', 10, 100),
			fieldNum(_('Game Hold (ms)'), 'game_hold_ms', 500, 30000),
			fieldNum(_('Demote Age (ms)'), 'demote_age_ms', 500, 30000),
			fieldNum(_('RTT Base (ms)'), 'rtt_base_ms', 1, 500),
			fieldNum(_('RTT Threshold (ms)'), 'rtt_thresh_ms', 1, 500),
		]),
	]);
	return el('dialog', {
		id: 'ns-sqm-drawer', class: 'ns-drawer', 'aria-labelledby': 'ns-sqm-drawer-title',
		click: function (ev) {
			if (ev.target !== ev.currentTarget) return;
			var rect = ev.currentTarget.getBoundingClientRect();
			if (ev.clientX < rect.left || ev.clientX >= rect.right || ev.clientY < rect.top || ev.clientY >= rect.bottom)
				ev.currentTarget.close();
		},
		close: function () {
			state.settings.edit.setAttribute('aria-expanded', 'false');
			var trigger = state.settings.node.hidden ? state.header.querySelector('button') : state.drawerTrigger;
			if (trigger) trigger.focus();
			state.drawerTrigger = null;
		},
	}, [
		el('div', { class: 'ns-drawer-head' }, [
			el('h2', { id: 'ns-sqm-drawer-title', class: 'ns-title' }, _('Bandwidth & Hardware QoS Policy')),
			el('button', { type: 'button', class: 'ns-btn', click: function () { state.drawer.close(); } }, _('Close')),
		]),
		el('div', { class: 'ns-drawer-body' }, [
			el('h3', { class: 'ns-title' }, _('Bandwidth')), bandwidth,
			el('h3', { class: 'ns-title' }, _('Scheduling & queues')), queues,
			el('h3', { class: 'ns-title' }, _('Preset')), presetButtons(false), advanced,
		]),
		el('div', { class: 'ns-drawer-foot' }, [
			dirtyBadge(),
			el('button', {
				type: 'button', class: 'ns-btn ns-discard',
				click: function () {
					syncFormFromConfig(state.data.config);
					syncDrawerFields();
					renderDirty();
				},
			}, _('Discard changes')),
			el('button', { type: 'button', class: 'ns-btn ns-btn-primary ns-apply', click: function () { applyConfig(); } }, _('Save & Apply')),
		]),
	]);
}

function render() {
	if (!state.root) return;
	var d = state.data || {};
	var sqm = d.sqm || {};
	var available = !!d.available;
	var running = !!d.running;
	var active = sqmActive(d);

	var pillClass = 'ns-pill';
	var pillText = _('Stopped');
	if (!available) {
		pillClass += ' err';
		pillText = _('Unavailable');
	} else if (active) {
		pillClass += ' live';
		if (sqm.game_active) {
			pillClass += ' game';
			pillText = _('Game Protection Active');
		} else if (sqm.congested) {
			pillClass += ' warn';
			pillText = _('Congestion Control');
		} else {
			pillClass += ' ok';
			pillText = _('Idle Full Speed');
		}
	}

	state.root.classList.toggle('ns-paused', state.paused);

	// Header
	dom.content(state.header, [
		el('div', { class: 'ns-group' }, [
			el('h2', { class: 'ns-title' }, _('NPU Hardware SQM')),
			el('span', { class: pillClass }, pillText),
			el('span', { class: 'ns-chip' }, _('Zero ARM64 Data Plane · Core 4/5/6')),
		]),
		el('div', { class: 'ns-group' }, [
			el('div', { class: 'ns-group ns-rate-group' },
				[1, 2, 5].map(function (rate) {
					return el('button', {
						class: 'ns-btn' + (state.pollRate === rate ? ' ns-btn-primary' : ''),
						type: 'button',
						'aria-pressed': String(state.pollRate === rate),
						click: function () { setPollRate(rate); },
					}, rate + 's');
				})),
			el('button', {
				class: 'ns-btn',
				type: 'button',
				click: function () {
					state.paused = !state.paused;
					state.sampleGap = true;
					resetLiveSamples();
					state.refreshId++;
					render();
					if (!state.paused) refresh(true);
				},
			}, state.paused ? _('Resume') : _('Pause')),
			el('button', {
				class: 'ns-btn',
				type: 'button',
				click: function () { refresh(true); },
			}, _('Refresh now')),
		]),
	]);
	renderSettings();

	state.notice.hidden = available && running;
	if (!state.notice.hidden) state.notice.textContent = available
		? _('The NPU Audit engine is stopped. Enabling SQM starts NPU Cores 4/5/6 automatically.')
		: d.issue ? diagnostics.describe({ error: d.issue, detail: d.detail })
		: _('ABI v4 NPU Hardware SQM is not available on this board. Ensure airoha-npu-audit ABI v4 firmware is installed and running.');
	state.kpis.node.hidden = state.queueCard.hidden = state.lowerGrid.hidden = state.regs.hidden = !available;
	state.grid.hidden = !available && state.history.length < 2;
	state.grid.classList.toggle('ns-history-only', !available);
	if (!available) { state.queues.plot.resize(); return; }

	var flows = queueCounters(sqm.class_flows);
	state.kpis.update(d, flows);
	state.queues.update(d, flows);
	state.buckets.update(d);
	state.feed.update(d);

	// Hardware QDMA Registers & Diagnostics Card
	var regsText = (d.qos_regs || '').split('|').filter(Boolean).join('\n');
	dom.content(state.regs, [
		el('div', { class: 'ns-card-hdr' }, [
			el('h3', { class: 'ns-title' }, _('QDMA Hardware QoS Registers')),
			el('span', { class: 'ns-muted ns-mono' },
				_('FOE Fail') + ': ' + reading(sqm.foe_rewrites_fail) +
				' · ' + _('FOE Restored') + ': ' + reading(sqm.foe_restored) +
				' · ' + _('Writes') + ': ' + reading(sqm.meter_writes_ok) +
				' · ' + _('Meter Fail') + ': ' + reading(sqm.meter_writes_fail)),
		]),
		el('div', { class: 'ns-regs' }, regsText || _('(debugfs /sys/kernel/debug/ppe/npu_sqm_qos unavailable)')),
	]);
}

function sampleTelemetry(data) {
	state.sampleTime = trendTime();
	pushHistory(data, state.sampleTime);
	recordQueueHits(data, state.sampleTime);
	recordQueueCounters(data, state.sampleTime);
	recordAdjustment(data, state.sampleTime);
	state.chart.update(data);
}

function refresh(force) {
	if (state.paused && !force) return Promise.resolve();
	var id = ++state.refreshId;
	return callSqmStatus().then(function (res) {
		if (id !== state.refreshId || (state.paused && !force)) return;
		state.connectionNotice.hidden = true;
		state.data = res || {};
		syncFormFromConfig(state.data.config, state.savedForm);
		sampleTelemetry(state.data);
		render();
	}).catch(function (err) {
		if (id !== state.refreshId || (state.paused && !force)) return;
		sampleTelemetry({});
		render();
		state.connectionNotice.textContent = diagnostics.describe({ error: 'transport', detail: err && err.message });
		state.connectionNotice.hidden = false;
	});
}

function pollRefresh() {
	return state.saving ? Promise.resolve() : refresh(false);
}

function setPollRate(rate) {
	state.pollRate = rate;
	poll.remove(pollRefresh);
	poll.add(pollRefresh, state.pollRate);
	render();
	refresh(true);
}

function watchView(root, plot) {
	var mounted = false;
	var observer = new MutationObserver(check);
	function check(changes) {
		if (!root.isConnected) {
			if (mounted) dispose();
			return;
		}
		if (!mounted || changes.some(function (change) { return change.type === 'childList'; })) {
			observer.disconnect();
			for (var parent = root.parentElement; parent; parent = parent.parentElement)
				observer.observe(parent, { childList: true, attributes: true, attributeFilter: ['class', 'style', 'data-darkmode', 'data-argon-mode'] });
		}
		if (!mounted) {
			mounted = true;
			poll.add(pollRefresh, state.pollRate);
		}
		plot.resize();
	}
	function hide(ev) {
		if (!ev.persisted) { dispose(); return; }
		storeSeries(trendKey, state.history);
		state.refreshId++;
		state.sampleGap = true;
		resetLiveSamples();
		plot.suspend(true);
	}
	function show(ev) {
		if (ev.persisted && state.data.available)
			state.queues.update(state.data, queueCounters((state.data.sqm || {}).class_flows));
		plot.suspend(false);
		plot.resize();
	}
	function dispose() {
		storeSeries(trendKey, state.history);
		observer.disconnect();
		plot.dispose();
		poll.remove(pollRefresh);
		state.refreshId++;
		window.removeEventListener('pagehide', hide);
		window.removeEventListener('pageshow', show);
		state.dispose = null;
	}
	window.addEventListener('pagehide', hide);
	window.addEventListener('pageshow', show);
	observer.observe(document.documentElement, { childList: true, subtree: true });
	check([]);
	return dispose;
}

return view.extend({
	load: function () {
		return callSqmStatus().catch(function (err) { return { issue: 'transport', detail: err && err.message }; });
	},
	render: function (initial) {
		if (state.dispose) state.dispose();
		state.data = initial || {};
		state.dirty = false;
		state.drawer = null;
		state.form = null;
		state.savedForm = null;
		restoreHistory();
		restoreEvents();
		resetLiveSamples();
		state.sampleGap = state.history.length > 0;
		state.refreshId++;
		syncFormFromConfig(state.data.config);
		var style = E('style', {}, CSS);
		state.connectionNotice = el('div', { class: 'ns-notice', hidden: '' });
		state.notice = el('div', { class: 'ns-notice' });
		state.chart = buildTrendChart();
		var trendCard = el('div', { class: 'ns-card' }, [
			cardHead(_('Throughput, rate buckets and suppression (60s)'), state.chart.note, 10),
			state.chart.node,
		]);
		state.header = el('div', { class: 'ns-header' });
		state.settings = buildSettings();
		state.kpis = buildKpis();
		state.queues = buildQueueCard();
		state.queueCard = state.queues.node;
		state.grid = el('div', { class: 'ns-grid' }, [state.queueCard, trendCard]);
		state.buckets = buildBuckets();
		state.feed = buildEventFeed();
		state.lowerGrid = el('div', { class: 'ns-grid' }, [state.buckets.node, state.feed.node]);
		state.regs = el('div', { class: 'ns-card' });
		state.root = el('div', { class: 'ns-root cbi-map' }, [
			state.header, state.settings.node, state.connectionNotice, state.notice, state.kpis.node, state.grid, state.lowerGrid, state.regs,
		]);
		sampleTelemetry(state.data);
		render();
		state.dispose = watchView(state.root, state.queues.plot);
		return E('div', {}, [ style, state.root ]);
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
