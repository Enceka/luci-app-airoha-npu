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
	'.ns-root *{box-sizing:border-box}.ns-panels{display:contents}',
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
	'.ns-kpi{padding:12px 14px;border-top:3px solid var(--ns-accent,var(--ns-primary));gap:4px}',
	'.ns-kpi h3{margin:0!important;font-size:11.5px;font-weight:600;color:var(--ns-muted);border:0!important;padding:0!important;background:none!important;box-shadow:none!important}',
	'.ns-kpi strong{display:block;font-size:19px;margin:2px 0;font-variant-numeric:tabular-nums;line-height:1.2}',
	'.ns-kpi small{display:block;font-size:11px;color:var(--ns-muted);line-height:1.4;font-variant-numeric:tabular-nums}',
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
	'.ns-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:12px;align-items:stretch}',
	'.ns-root table.ns-queues{width:100%;table-layout:fixed;border-collapse:collapse;margin:0;font-size:12px;color:var(--ns-fg)}',
	'.ns-root table.ns-queues th,.ns-root table.ns-queues td{width:33.333%;padding:5px 4px;text-align:end;vertical-align:middle;border:0;border-bottom:1px solid var(--ns-border-low);overflow-wrap:anywhere}',
	'.ns-queues thead th{color:var(--ns-muted);font-size:11px}.ns-root table.ns-queues th:first-child{text-align:start}',
	'.ns-qname{display:flex;align-items:center;gap:5px}.ns-qcount{display:block;font-size:12px;line-height:1.4}.ns-queues .ns-qtrack{height:4px;margin-top:2px}',
	'.ns-qdot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}',
	'.ns-qtrack{height:7px;border-radius:999px;background:var(--ns-track);overflow:hidden}',
	'.ns-qfill{height:100%;border-radius:999px;transition:width .25s ease}',
	'.ns-meter-box{background:var(--ns-sub);border:1px solid var(--ns-border-low);border-radius:8px;padding:9px 11px;display:flex;flex-direction:column;gap:8px}',
	'.ns-meter-head{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;margin-bottom:4px}',
	'.ns-chart-wrap{position:relative;display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;grid-template-rows:minmax(0,1fr) auto;gap:6px;padding:16px 8px 6px;width:100%;height:230px;border-radius:8px;border:1px solid var(--ns-border-low);background:var(--ns-sub);overflow:hidden}',
	'.ns-chart-wrap svg{display:block;width:100%;height:100%;min-width:0;min-height:0}.ns-chart-wrap svg *{vector-effect:non-scaling-stroke}',
	'.ns-tooltip{position:absolute;pointer-events:none;z-index:10;background:rgba(15,23,42,.94);color:#f8fafc;border:1px solid rgba(148,163,184,.3);border-radius:8px;padding:6px 9px;font-size:11px;line-height:1.5;box-shadow:0 8px 20px rgba(0,0,0,.35);display:none;min-width:136px}',
	'.ns-chart-grid{stroke:var(--ns-border);stroke-dasharray:3 4;stroke-width:1}',
	'.ns-plot{position:relative;min-width:0;min-height:0}.ns-ref-label{position:absolute;pointer-events:none;padding:0 3px;border-radius:3px;background:var(--ns-sub);font-size:10px;line-height:14px}.ns-ref-limit{left:0;color:var(--ns-primary)}.ns-ref-load{right:0;color:var(--ns-warn)}',
	'.ns-axis,.ns-time-axis{display:flex;color:var(--ns-muted);font-size:11px;line-height:14px;font-variant-numeric:tabular-nums;justify-content:space-between}.ns-axis{flex-direction:column;margin-block:-7px}.ns-axis:first-child{text-align:end}.ns-time-axis{grid-column:2}.ns-chart-empty{display:flex;align-items:center;justify-content:center;text-align:center;color:var(--ns-muted);font-size:12px}',
	'.ns-legend{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:11px;color:var(--ns-muted)}',
	'.ns-legend span{display:inline-flex;align-items:center;gap:5px}',
	'.ns-swatch{width:10px;height:3px;border-radius:2px;display:inline-block}',
	'.ns-regs{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;background:var(--ns-sub);border:1px solid var(--ns-border-low);border-radius:7px;padding:9px 11px;overflow-x:auto;white-space:pre;line-height:1.55}',
	'.ns-dirty{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:rgba(217,119,6,.15);color:#d97706;font-size:11px;font-weight:700}',
	'.ns-notice{padding:12px 15px;border-left:4px solid var(--ns-primary);background:var(--ns-sub);border-radius:8px;font-size:12.5px}',
	'@container (max-width:1050px){.ns-features{grid-template-columns:repeat(3,minmax(0,1fr))}}',
	'@container (max-width:860px){.ns-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-grid{grid-template-columns:1fr}}',
	'@container (max-width:640px){.ns-policy,.ns-summary{flex-wrap:wrap}.ns-summary{flex-basis:100%}.ns-summary-text{white-space:normal;overflow-wrap:anywhere}.ns-features{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-feature{padding:8px;gap:5px}.ns-feature-icon{display:none}}@media(max-width:640px){.ns-drawer{width:100vw}}',
	'@container (max-width:560px){.ns-root{--ns-ctrl-h:38px;--ns-ctrl-h-sm:34px}.ns-card{padding:12px}.ns-chart-wrap{height:190px}.ns-kpi strong{font-size:17px}}',
	'@container (max-width:390px){.ns-form-grid{grid-template-columns:1fr}}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-track:var(--surface-contrast,var(--background-color-medium,#3c3c3c));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545);--ns-border-low:var(--border-muted,#333)}}',
	':root[data-argon-mode="dark"] .ns-root,[data-darkmode="true"] .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-track:var(--surface-contrast,var(--background-color-medium,#3c3c3c));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545);--ns-border-low:var(--border-muted,#333)}',
].join('');

var QUEUES = [
	{ idx: 7, tag: 'Q7 · @game', color: '#7c3aed' },
	{ idx: 6, tag: 'Q6 · @q0',   color: '#2563eb' },
	{ idx: 5, tag: 'Q5 · @q1',   color: '#0891b2' },
	{ idx: 4, tag: 'Q4 · @q2',   color: '#0d9488' },
	{ idx: 3, tag: _('Q3 · Default'), color: '#16a34a' },
	{ idx: 2, tag: 'Q2 · @q4',   color: '#65a30d' },
	{ idx: 1, tag: 'Q1 · @bulk', color: '#d97706' },
	{ idx: 0, tag: 'Q0 · @bt',   color: '#dc2626' },
];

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
	sampleGap: false,
	refreshId: 0,
	form: null,
	savedForm: null,
	pendingSwitch: null,
};

// Each bar uses the total of its own column. Keep partial readings visible,
// but only calculate shares when all eight counters are available.
function queueCounters(raw) {
	var values = Array.from({ length: QUEUES.length }, function (_, idx) {
		var v = Array.isArray(raw) ? raw[idx] : null;
		return Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? v : null;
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
			el('div', { class: 'ns-qfill', style: 'width:' + pct + '%;background:' + q.color })));
	}
	return el('td', {}, children);
}

function fmtMbps(kbps) {
	var v = Number(kbps || 0);
	if (v <= 0) return '0 Mbps';
	if (v < 1000) return v + ' kbps';
	return (v / 1000).toFixed(v >= 100000 ? 0 : 1) + ' Mbps';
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
	return !!(data.running && sqm && sqm.available && sqm.active && sqm.enabled);
}

// Use the same clock across page loads without letting wall-clock corrections
// evict the current window while the view is open.
function trendTime() {
	return performance.timeOrigin + performance.now();
}

var trendKey = 'airoha-npu.sqm-trend:' + location.pathname;
window.addEventListener('pagehide', function () {
	try {
		sessionStorage.setItem(trendKey, JSON.stringify(state.history));
	} catch (e) { /* The live chart also works with browser storage disabled. */ }
});

function restoreHistory() {
	if (state.history.length) return;
	try {
		var samples = JSON.parse(sessionStorage.getItem(trendKey));
		var now = trendTime();
		if (Array.isArray(samples)) {
			state.history = samples.filter(function (pt) {
				return pt && Number.isFinite(pt.stamp) && pt.stamp <= now && now - pt.stamp <= 60000 &&
					/^\d{2}:\d{2}:\d{2}$/.test(pt.ts) && [pt.rx, pt.tx, pt.bulkDl, pt.suppress].every(Number.isFinite);
			});
		}
	} catch (e) { /* No usable history for this tab. */ }
}

function pushHistory(data) {
	var sqm = data.sqm;
	var stamp = trendTime();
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
	var now = new Date();
	var ts = [now.getHours(), now.getMinutes(), now.getSeconds()]
		.map(function (v) { return (v < 10 ? '0' : '') + v; }).join(':');
	state.history.push({
		gap: state.sampleGap,
		stamp: stamp,
		ts: ts,
		tx: sqm.wan_tx_kbps / 1000,
		rx: sqm.wan_rx_kbps / 1000,
		bulkDl: sqm.bulk_rate_dl_kbps / 1000,
		suppress: sqm.suppress_level,
		game: !!sqm.game_active,
	});
	state.sampleGap = false;
}

function buildTrendChart() {
	var W = 1000, H = 100;
	var hist = state.history;
	var endTime, pointerX;

	var ns = 'http://www.w3.org/2000/svg';
	var svg = document.createElementNS(ns, 'svg');
	svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
	svg.setAttribute('preserveAspectRatio', 'none');

	function svgEl(tag, attrs, text) {
		var node = document.createElementNS(ns, tag);
		Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
		if (text != null) node.textContent = text;
		return node;
	}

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
		el('div', { class: 'ns-time-axis' }, [el('span', {}, '-60s'), el('span', {}, _('Now'))]),
		tip,
	]);

	var empty = el('div', { class: 'ns-chart-wrap ns-chart-empty' });
	var node = el('div', {}, [empty, wrap]);
	function sampleX(i) {
		return W * (1 - (endTime - hist[i].stamp) / 60000);
	}

	function addPath(attrs) {
		var path = svgEl('path', attrs);
		svg.appendChild(path);
		return path;
	}
	var game = addPath({ fill: 'rgba(124,58,237,0.14)' });
	var area = addPath({ fill: 'rgba(37,99,235,0.10)' });
	var rx = addPath({ fill: 'none', stroke: '#2563eb', 'stroke-width': 2 });
	var tx = addPath({ fill: 'none', stroke: '#0d9488', 'stroke-width': 1.8 });
	var bulk = addPath({ fill: 'none', stroke: '#d97706', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' });
	var suppress = addPath({ fill: 'none', stroke: '#7c3aed', 'stroke-width': 1.8 });

	function pathFor(key, max, fill) {
		var path = '', start;
		hist.forEach(function (pt, i) {
			var x = sampleX(i).toFixed(1);
			var y = (H * (1 - Math.min(pt[key], max) / max)).toFixed(1);
			var first = i === 0 || pt.gap;
			if (first) start = x;
			path += (first ? 'M' : 'L') + x + ',' + y;
			if (fill && (i + 1 === hist.length || hist[i + 1].gap))
				path += 'V' + H + 'H' + start + 'Z';
		});
		return path;
	}

	function update() {
		// Both the SVG and its paths stay mounted while the window scrolls.
		wrap.style.display = hist.length < 2 ? 'none' : '';
		empty.style.display = hist.length < 2 ? '' : 'none';
		if (hist.length < 2) {
			empty.textContent = state.data.config && Number(state.data.config.enabled) === 0 && !sqmActive(state.data)
				? _('Enable SQM to see live traffic.') : _('Collecting NPU telemetry...');
			onLeave();
			return;
		}
		endTime = trendTime();
		var max = 10;
		var bands = '';
		hist.forEach(function (pt, i) {
			max = Math.max(max, pt.rx, pt.tx, pt.bulkDl);
			if (pt.game) {
				var x = sampleX(i);
				var left = i && !pt.gap ? (x + sampleX(i - 1)) / 2 : x;
				var right = i + 1 < hist.length && !hist[i + 1].gap ? (x + sampleX(i + 1)) / 2 : x;
				bands += 'M' + left.toFixed(1) + ',0H' + right.toFixed(1) + 'V' + H + 'H' + left.toFixed(1) + 'Z';
			}
		});
		max = Math.ceil(max / 10) * 10;
		var cfg = state.data.config || {};
		var limit = Number(cfg.enabled) ? Number(cfg.dl_kbps) / 1000 : 0;
		var load = limit * Number(cfg.load_thresh_pct) / 100;
		if (limit > max || load > max) max = Math.max(limit, load || 0) * 1.05;
		limitLine(limit, max, _('Limit %sM').format(limit));
		loadLine(load, max, _('Load threshold %s').format(cfg.load_thresh_pct + '%'));
		rates.forEach(function (rate, i) { rate.textContent = Math.round(max * (4 - i) / 4) + 'M'; });
		game.setAttribute('d', bands);
		area.setAttribute('d', pathFor('rx', max, true));
		rx.setAttribute('d', pathFor('rx', max));
		tx.setAttribute('d', pathFor('tx', max));
		bulk.setAttribute('d', pathFor('bulkDl', max));
		suppress.setAttribute('d', pathFor('suppress', 100));
		if (pointerX != null) showTip(pointerX);
	}

	var crosshair = svgEl('line', {
		x1: 0, y1: 0, x2: 0, y2: H,
		stroke: '#94a3b8', 'stroke-width': '1', 'stroke-dasharray': '2 3', visibility: 'hidden'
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
		dom.content(tip, [
			el('div', { style: 'color:#94a3b8' }, pt.ts + (pt.game ? (' · ' + _('Game Protection')) : '')),
			el('div', {}, 'RX: ' + pt.rx.toFixed(1) + 'M · TX: ' + pt.tx.toFixed(1) + 'M'),
			el('div', {}, 'Bulk: ' + pt.bulkDl.toFixed(1) + 'M · ' + _('Suppress') + ': ' + pt.suppress + '%'),
		]);
		tip.style.display = 'block';
		tip.style.left = Math.min(Math.max(8, cx - r.left + 12), Math.max(8, r.width - 175)) + 'px';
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

	return { node: node, update: update };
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

	var nodes = [];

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

	if (!available) {
		nodes.push(el('div', { class: 'ns-notice' },
			(d.issue ? document.createTextNode(diagnostics.describe({ error: d.issue, detail: d.detail })) : _('ABI v4 NPU Hardware SQM is not available on this board. Ensure airoha-npu-audit ABI v4 firmware is installed and running.'))));
		dom.content(state.panels, nodes);
		state.grid.style.display = state.history.length >= 2 ? '' : 'none';
		state.queueCard.style.display = 'none';
		state.regs.style.display = 'none';
		return;
	}

	if (!running) {
		nodes.push(el('div', { class: 'ns-notice' },
			_('The NPU Audit engine is stopped. Enabling SQM starts NPU Cores 4/5/6 automatically.')));
	}

	var f = state.form || {};

	// 4 KPI Cards
	var stateSummary = !active ? _('Bypassed') : (sqm.game_active ? _('Game Priority') : (sqm.congested ? _('Shaping Active') : _('Idle Full Speed')));
	var stateSub = active
		? (schedLabel(sqm.sched_mode) + ' · WRED ' + (sqm.wred_en ? _('Enabled') : _('Disabled')) + ' · ' + _('Suppress') + ': ' + (sqm.suppress_level || 0) + '%')
		: _('Enable SQM to activate QDMA hardware shaping and 8-queue QoS.');

	nodes.push(el('div', { class: 'ns-strip' }, [
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:' + (sqm.game_active ? '#7c3aed' : (active ? '#16a34a' : '#64748b')) }, [
			el('h3', {}, _('Engine State')),
			el('strong', {}, stateSummary),
			el('small', {}, stateSub),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#d97706' }, [
			el('h3', {}, _('Dynamic Bulk / BT Meters')),
			el('strong', { class: 'ns-mono' }, active ? (fmtMbps(sqm.bulk_rate_ul_kbps) + ' / ' + fmtMbps(sqm.bulk_rate_dl_kbps)) : '—'),
			el('small', { class: 'ns-mono' }, _('BT') + ': ' + (active ? (fmtMbps(sqm.bt_rate_ul_kbps) + ' / ' + fmtMbps(sqm.bt_rate_dl_kbps)) : '—') +
				' · ' + _('Writes') + ': ' + (sqm.meter_writes_ok || 0)),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#2563eb' }, [
			el('h3', {}, _('Hardware FOE Rewrites')),
			el('strong', { class: 'ns-mono' }, String(sqm.foe_rewrites_ok || 0)),
			el('small', { class: 'ns-mono' }, _('Rev-Sync') + ': ' + (sqm.foe_rev_synced || 0) +
				' · ' + _('Auto-Demote') + ': ' + (sqm.auto_demoted_flows || 0) +
				(d.wed_active === false ? '' : ' · ' + _('WED Safe') + ': ' + (sqm.wed_qid_skipped || 0))),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#0d9488' }, [
			el('h3', {}, _('WAN Load & Game Flows')),
			el('strong', { class: 'ns-mono' }, fmtMbps(sqm.wan_tx_kbps) + ' ↑ / ' + fmtMbps(sqm.wan_rx_kbps) + ' ↓'),
			el('small', { class: 'ns-mono' }, _('Active Game Flows') + ': ' + (sqm.game_flows || 0) +
				' · ' + _('Reason') + ': ' + reasonLabel(sqm.last_adjust_reason)),
		]),
	]));

	var flows = queueCounters(sqm.class_flows);
	var hits = queueCounters(sqm.class_hits);
	var qRows = QUEUES.map(function (q) {
		return el('tr', {}, [
			el('th', { scope: 'row' }, el('span', { class: 'ns-qname' }, [
				el('span', { class: 'ns-qdot', style: 'background:' + q.color }), q.tag,
			])),
			queueCell(flows, q),
			queueCell(hits, q),
		]);
	});

	var dlCapKbps = Math.max(1000, Number((d.config && d.config.dl_kbps) || (f.dl_mbps * 1000) || 1000000));
	var bulkDlKbps = Number(sqm.bulk_rate_dl_kbps || 0);
	var btDlKbps = Number(sqm.bt_rate_dl_kbps || 0);
	var bulkPct = active ? Math.min(100, Math.round((bulkDlKbps * 100) / dlCapKbps)) : 0;
	var btPct = active ? Math.min(100, Math.round((btDlKbps * 100) / dlCapKbps)) : 0;

	dom.content(state.panels, nodes);
	state.grid.style.display = '';
	state.queueCard.style.display = '';
	state.regs.style.display = '';
	dom.content(state.queueCard, [
		el('div', { class: 'ns-card-hdr' }, [
			el('h3', { class: 'ns-title' }, _('8-Queue Hardware Distribution')),
			el('span', { class: 'ns-chip ns-mono' }, (flows.total === null ? '—' : flows.total) + ' ' + _('flow entries')),
		]),
		el('table', { class: 'ns-queues', 'aria-label': _('8-Queue Hardware Distribution') }, [
			el('thead', {}, el('tr', {}, [_('Queue'), _('Current entries'), _('Cumulative hits')].map(function (label) {
				return el('th', { scope: 'col' }, label);
			}))),
			el('tbody', {}, qRows),
		]),
		el('div', { class: 'ns-muted' }, _('Entries come from the latest hardware flow table scan. Hits count classification events and persist after flows expire. Each bar shows the queue’s share of its column.')),
		el('div', { class: 'ns-meter-box' }, [
			el('div', {}, [
				el('div', { class: 'ns-meter-head' }, [
					el('strong', {}, _('Bulk DL Meter (Q1)')),
					el('span', { class: 'ns-mono', style: 'color:#d97706' }, active ? (fmtMbps(bulkDlKbps) + ' (' + bulkPct + '%)') : '—'),
				]),
				el('div', { class: 'ns-qtrack' }, [
					el('div', { class: 'ns-qfill', style: 'width:' + bulkPct + '%;background:#d97706' }),
				]),
			]),
			el('div', {}, [
				el('div', { class: 'ns-meter-head' }, [
					el('strong', {}, _('BT DL Meter (Q0)')),
					el('span', { class: 'ns-mono', style: 'color:#dc2626' }, active ? (fmtMbps(btDlKbps) + ' (' + btPct + '%)') : '—'),
				]),
				el('div', { class: 'ns-qtrack' }, [
					el('div', { class: 'ns-qfill', style: 'width:' + btPct + '%;background:#dc2626' }),
				]),
			]),
		]),
	]);

	// Hardware QDMA Registers & Diagnostics Card
	var regsText = (d.qos_regs || '').split('|').filter(Boolean).join('\n');
	dom.content(state.regs, [
		el('div', { class: 'ns-card-hdr' }, [
			el('h3', { class: 'ns-title' }, _('QDMA Hardware QoS Registers')),
			el('span', { class: 'ns-muted ns-mono' },
				_('FOE Fail') + ': ' + (sqm.foe_rewrites_fail || 0) +
				' · ' + _('FOE Restored') + ': ' + (sqm.foe_restored || 0) +
				' · ' + _('Meter Fail') + ': ' + (sqm.meter_writes_fail || 0)),
		]),
		el('div', { class: 'ns-regs' }, regsText || _('(debugfs /sys/kernel/debug/ppe/npu_sqm_qos unavailable)')),
	]);
}

function updateTrend(data) {
	pushHistory(data);
	state.chart.update();
	var sqm = data.sqm;
	state.trendBadge.textContent = _('Suppress') + ': ' +
		(sqmActive(data) && Number.isFinite(sqm.suppress_level) ? sqm.suppress_level + '%' : '—');
}

function refresh(force) {
	if (state.paused && !force) return Promise.resolve();
	var id = ++state.refreshId;
	return callSqmStatus().then(function (res) {
		if (id !== state.refreshId || (state.paused && !force)) return;
		state.connectionNotice.hidden = true;
		state.data = res || {};
		syncFormFromConfig(state.data.config, state.savedForm);
		updateTrend(state.data);
		render();
	}).catch(function (err) {
		if (id !== state.refreshId || (state.paused && !force)) return;
		updateTrend({});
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

return view.extend({
	load: function () {
		return callSqmStatus().catch(function (err) { return { issue: 'transport', detail: err && err.message }; });
	},
	render: function (initial) {
		state.data = initial || {};
		state.dirty = false;
		state.drawer = null;
		state.form = null;
		state.savedForm = null;
		restoreHistory();
		state.sampleGap = state.history.length > 0;
		state.refreshId++;
		syncFormFromConfig(state.data.config);
		var style = E('style', {}, CSS);
		state.connectionNotice = E('p', { class: 'ns-notice', hidden: '' });
		state.chart = buildTrendChart();
		state.trendBadge = el('span', { class: 'ns-chip ns-mono' });
		var trendCard = el('div', { class: 'ns-card' }, [
			el('div', { class: 'ns-card-hdr' }, [
				el('h3', { class: 'ns-title' }, _('Live Throughput & Suppression Trend (60s)')),
				state.trendBadge,
			]),
			state.chart.node,
			el('div', { class: 'ns-legend' }, [
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#2563eb' }), _('WAN RX (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#0d9488' }), _('WAN TX (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#d97706' }), _('Bulk DL Meter (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#7c3aed' }), _('Suppress Level (%)') ]),
			]),
		]);
		state.header = el('div', { class: 'ns-header' });
		state.settings = buildSettings();
		state.panels = el('div', { class: 'ns-panels' });
		state.queueCard = el('div', { class: 'ns-card' });
		state.grid = el('div', { class: 'ns-grid' }, [state.queueCard, trendCard]);
		state.regs = el('div', { class: 'ns-card' });
		state.root = el('div', { class: 'ns-root cbi-map' }, [state.header, state.settings.node, state.panels, state.grid, state.regs]);
		updateTrend(state.data);
		render();

		poll.add(pollRefresh, state.pollRate);
		return E('div', {}, [ style, state.connectionNotice, state.root ]);
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
