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

var callSqmConfig = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'setSqmConfig',
	params: [
		'enabled',
		'ul_kbps',
		'dl_kbps',
		'wan_port',
		'sched_mode',
		'wred',
		'bucket_kib',
		'bulk_pct_idle',
		'bulk_pct_game',
		'bt_pct_idle',
		'bt_pct_game',
		'load_thresh_pct',
		'game_hold_ms',
		'auto_demote',
		'demote_age_ms',
		'rtt_base_ms',
		'rtt_thresh_ms',
	],
});

var CSS = [
	'.ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#fff));--ns-sub:var(--surface-muted,var(--background-color-medium,#f5f7fa));--ns-fg:var(--text-color-highest,#172033);--ns-muted:var(--text-color-medium,#64748b);--ns-border:var(--border-color,#d8dee9);--ns-primary:var(--primary-color-high,#2563eb);display:flex;flex-direction:column;gap:12px;color:var(--ns-fg);container-type:inline-size;width:100%;max-width:100%}',
	'.ns-root *{box-sizing:border-box}',
	'.ns-card{background:var(--ns-bg);border:1px solid var(--ns-border);border-radius:10px;padding:14px 16px;min-width:0;box-shadow:0 4px 16px rgba(15,23,42,.04)}',
	'.ns-header,.ns-toolbar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}',
	'.ns-group{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
	'.ns-title{font-size:15px;font-weight:700;margin:0;padding:0;border:0;background:none;color:inherit;line-height:1.3}',
	'.ns-header .ns-title{font-size:17px}',
	'.ns-muted{font-size:11.5px;color:var(--ns-muted)}',
	'.ns-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#64748b;color:#fff;font-variant-numeric:tabular-nums}',
	'.ns-pill:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}',
	'.ns-pill.ok{background:#15803d}.ns-pill.game{background:#7c3aed}.ns-pill.warn{background:#b45309}.ns-pill.err{background:#b91c1c}',
	'.ns-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border:1px solid var(--ns-border);border-radius:999px;background:var(--ns-sub);font-size:11px;color:var(--ns-muted);font-variant-numeric:tabular-nums}',
	'.ns-btn{height:32px;padding:0 12px;border:1px solid var(--ns-border);border-radius:6px;background:var(--ns-bg);color:var(--ns-fg);cursor:pointer;font-size:12px;white-space:nowrap}',
	'.ns-btn:hover{border-color:var(--ns-primary)}',
	'.ns-btn-primary{background:var(--ns-primary);border-color:var(--ns-primary);color:#fff}',
	'.ns-btn:disabled{opacity:.55;cursor:wait}',
	'.ns-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
	'.ns-kpi{padding:11px 13px;border-top:3px solid var(--ns-accent,var(--ns-primary))}',
	'.ns-kpi h3{margin:0;font-size:11px;font-weight:600;color:var(--ns-muted);border:0;padding:0;background:none}',
	'.ns-kpi strong{display:block;font-size:18px;margin:3px 0;font-variant-numeric:tabular-nums}',
	'.ns-kpi small{display:block;font-size:11px;color:var(--ns-muted);line-height:1.4;font-variant-numeric:tabular-nums}',
	'.ns-form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;align-items:end;margin-top:10px}',
	'.ns-field{display:flex;flex-direction:column;gap:4px;font-size:11px;color:var(--ns-muted);min-width:0}',
	'.ns-field input,.ns-field select{height:32px;width:100%;max-width:100%;min-width:0;margin:0;padding:0 8px;background:var(--ns-bg);color:var(--ns-fg);border:1px solid var(--ns-border);border-radius:6px;font-size:12px}',
	'.ns-check{display:flex;align-items:center;gap:6px;height:32px;font-size:12px;color:var(--ns-fg);cursor:pointer}',
	'.ns-check input{width:16px;height:16px;margin:0}',
	'.ns-details{margin-top:12px;border-top:1px solid var(--ns-border);padding-top:10px}',
	'.ns-details summary{cursor:pointer;font-size:12px;font-weight:600;color:var(--ns-primary);user-select:none}',
	'.ns-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1.25fr);gap:12px;align-items:stretch}',
	'.ns-qlist{display:flex;flex-direction:column;gap:7px;margin-top:10px}',
	'.ns-qrow{display:grid;grid-template-columns:126px minmax(80px,1fr) 128px;gap:8px;align-items:center;padding:5px 7px;border-radius:6px;background:var(--ns-sub);font-size:11.5px}',
	'.ns-qname{display:flex;align-items:center;gap:6px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
	'.ns-qdot{width:8px;height:8px;border-radius:50%;flex:0 0 8px}',
	'.ns-qtrack{height:8px;border-radius:999px;background:var(--ns-border);overflow:hidden}',
	'.ns-qfill{height:100%;border-radius:999px;transition:width .25s ease}',
	'.ns-qmeta{text-align:right;font-size:11px;color:var(--ns-muted);font-variant-numeric:tabular-nums;white-space:nowrap}',
	'.ns-chart-wrap{margin-top:8px;width:100%}',
	'.ns-chart-wrap svg{display:block;width:100%;height:190px}',
	'.ns-chart-grid{stroke:var(--ns-border);stroke-dasharray:3 4;stroke-width:1}',
	'.ns-chart-text{font-size:10px;fill:var(--ns-muted);font-variant-numeric:tabular-nums}',
	'.ns-legend{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:6px;font-size:11px;color:var(--ns-muted)}',
	'.ns-legend span{display:inline-flex;align-items:center;gap:5px}',
	'.ns-swatch{width:10px;height:3px;border-radius:2px;display:inline-block}',
	'.ns-regs{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;background:var(--ns-sub);border:1px solid var(--ns-border);border-radius:6px;padding:8px 10px;margin-top:8px;overflow-x:auto;white-space:pre;line-height:1.5}',
	'.ns-dirty{color:#b45309;font-size:11.5px;font-weight:600}',
	'.ns-notice{padding:14px 16px;border-left:4px solid var(--ns-primary);background:var(--ns-sub);border-radius:8px;font-size:12.5px}',
	'@container (max-width:760px){.ns-strip{grid-template-columns:repeat(2,minmax(0,1fr))}.ns-grid{grid-template-columns:1fr}}',
	'@container (max-width:480px){.ns-qrow{grid-template-columns:105px minmax(40px,1fr) 98px}}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545)}}',
	':root[data-argon-mode="dark"] .ns-root,[data-darkmode="true"] .ns-root{--ns-bg:var(--surface-color,var(--background-color-high,#252526));--ns-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--ns-fg:var(--text-color-highest,#e6e6e6);--ns-muted:var(--text-color-medium,#adb5bd);--ns-border:var(--border-color,#454545)}',
].join('');

var QUEUES = [
	{ idx: 7, tag: 'Q7 · @game', role: 'SP', color: '#7c3aed' },
	{ idx: 6, tag: 'Q6 · @q0',   role: 'SP', color: '#2563eb' },
	{ idx: 5, tag: 'Q5 · @q1',   role: 'WRR', color: '#0891b2' },
	{ idx: 4, tag: 'Q4 · @q2',   role: 'WRR', color: '#0d9488' },
	{ idx: 3, tag: 'Q3 · Default', role: 'WRR', color: '#16a34a' },
	{ idx: 2, tag: 'Q2 · @q4',   role: 'WRR', color: '#65a30d' },
	{ idx: 1, tag: 'Q1 · @bulk', role: 'Meter', color: '#d97706' },
	{ idx: 0, tag: 'Q0 · @bt',   role: 'Meter', color: '#dc2626' },
];

var state = {
	data: null,
	root: null,
	dirty: false,
	saving: false,
	paused: false,
	history: [],
	form: null,
	advOpen: false,
};

function fmtMbps(kbps) {
	var v = Number(kbps || 0);
	if (v <= 0) return '0 Mbps';
	if (v < 1000) return v + ' kbps';
	return (v / 1000).toFixed(v >= 100000 ? 0 : 1) + ' Mbps';
}

function schedLabel(mode) {
	if (mode === 0 || mode === 'sp') return 'SP (8 Strict)';
	if (mode === 1 || mode === 'wrr') return 'WRR (Weighted)';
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

function syncFormFromConfig(cfg) {
	if (!cfg) return;
	state.form = {
		enabled: Number(cfg.enabled || 0) ? 1 : 0,
		ul_mbps: Number(cfg.ul_kbps || 0) / 1000,
		dl_mbps: Number(cfg.dl_kbps || 0) / 1000,
		wan_port: Number(cfg.wan_port || 2),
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
}

function pushHistory(sqm) {
	if (!sqm || !sqm.available) return;
	var stamp = Date.now();
	while (state.history.length && stamp - state.history[0].stamp > 60000)
		state.history.shift();
	state.history.push({
		stamp: stamp,
		tx: Number(sqm.wan_tx_kbps || 0) / 1000,
		rx: Number(sqm.wan_rx_kbps || 0) / 1000,
		bulkUl: Number(sqm.bulk_rate_ul_kbps || 0) / 1000,
		bulkDl: Number(sqm.bulk_rate_dl_kbps || 0) / 1000,
		suppress: Number(sqm.suppress_level || 0),
		game: !!sqm.game_active,
		rtt: Number(sqm.rtt_ms || 0),
	});
}

function buildTrendSvg() {
	var W = 560, H = 190, padL = 42, padR = 36, padT = 14, padB = 22;
	var plotW = W - padL - padR, plotH = H - padT - padB;
	var hist = state.history;
	var maxMbps = 10;
	hist.forEach(function (pt) {
		maxMbps = Math.max(maxMbps, pt.tx, pt.rx, pt.bulkUl, pt.bulkDl);
	});
	maxMbps = Math.ceil(maxMbps / 10) * 10;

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

	for (var g = 0; g <= 4; g++) {
		var gy = padT + (plotH * g) / 4;
		var val = Math.round(maxMbps * (4 - g) / 4);
		svg.appendChild(svgEl('line', { x1: padL, y1: gy, x2: W - padR, y2: gy, class: 'ns-chart-grid' }));
		svg.appendChild(svgEl('text', { x: padL - 5, y: gy + 3, 'text-anchor': 'end', class: 'ns-chart-text' }, val + 'M'));
		var pct = (4 - g) * 25;
		svg.appendChild(svgEl('text', { x: W - padR + 5, y: gy + 3, 'text-anchor': 'start', class: 'ns-chart-text' }, pct + '%'));
	}

	if (hist.length < 2) {
		svg.appendChild(svgEl('text', {
			x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'ns-chart-text'
		}, _('Collecting NPU telemetry...')));
		return svg;
	}

	var endTime = hist[hist.length - 1].stamp;
	function sampleX(i) {
		return padL + plotW * (1 - (endTime - hist[i].stamp) / 60000);
	}

	hist.forEach(function (pt, i) {
		if (pt.game) {
			var center = sampleX(i);
			var bx = i > 0 ? (sampleX(i - 1) + center) / 2 : center;
			var right = i + 1 < hist.length ? (center + sampleX(i + 1)) / 2 : center;
			svg.appendChild(svgEl('rect', {
				x: Math.max(padL, bx), y: padT,
				width: Math.max(1, right - bx), height: plotH,
				fill: 'rgba(124,58,237,0.12)',
			}));
		}
	});

	function pathFor(getter, maxVal) {
		return hist.map(function (pt, i) {
			var x = sampleX(i).toFixed(1);
			var y = (padT + plotH - (Math.min(getter(pt), maxVal) / maxVal) * plotH).toFixed(1);
			return (i === 0 ? 'M' : 'L') + x + ',' + y;
		}).join(' ');
	}

	svg.appendChild(svgEl('path', { d: pathFor(function (p) { return p.rx; }, maxMbps), fill: 'none', stroke: '#2563eb', 'stroke-width': '1.8' }));
	svg.appendChild(svgEl('path', { d: pathFor(function (p) { return p.tx; }, maxMbps), fill: 'none', stroke: '#0d9488', 'stroke-width': '1.8' }));
	svg.appendChild(svgEl('path', { d: pathFor(function (p) { return p.bulkDl; }, maxMbps), fill: 'none', stroke: '#d97706', 'stroke-width': '1.6', 'stroke-dasharray': '4 3' }));
	svg.appendChild(svgEl('path', { d: pathFor(function (p) { return p.suppress; }, 100), fill: 'none', stroke: '#7c3aed', 'stroke-width': '1.6' }));

	svg.appendChild(svgEl('text', { x: padL, y: H - 5, class: 'ns-chart-text' }, '-60s'));
	svg.appendChild(svgEl('text', { x: W - padR, y: H - 5, 'text-anchor': 'end', class: 'ns-chart-text' }, _('Now')));
	return svg;
}

function applyConfig() {
	var f = state.form;
	if (!f || state.saving) return;
	var invalid = state.root.querySelector('input:invalid');
	if (invalid) {
		var details = invalid.closest('details');
		if (details) details.open = true;
		invalid.reportValidity();
		return;
	}
	var submitted = Object.assign({}, f);
	state.saving = true;
	render();
	callSqmConfig(
		f.enabled ? 1 : 0,
		Math.max(0, Math.round(Number(f.ul_mbps || 0) * 1000)),
		Math.max(0, Math.round(Number(f.dl_mbps || 0) * 1000)),
		Number(f.wan_port || 2),
		String(f.sched_mode || 'sp2wrr6'),
		f.wred ? 1 : 0,
		Number(f.bucket_kib || 128),
		Number(f.bulk_pct_idle || 95),
		Number(f.bulk_pct_game || 55),
		Number(f.bt_pct_idle || 70),
		Number(f.bt_pct_game || 25),
		Number(f.load_thresh_pct || 75),
		Number(f.game_hold_ms || 3000),
		f.auto_demote ? 1 : 0,
		Number(f.demote_age_ms || 2000),
		Number(f.rtt_base_ms || 10),
		Number(f.rtt_thresh_ms || 20)
	).then(function (res) {
		state.saving = false;
		if (res && res.ok) {
			state.dirty = Object.keys(submitted).some(function (key) {
				return state.form[key] !== submitted[key];
			});
			render();
			ui.addNotification(null, E('p', {}, _('NPU Hardware SQM settings applied.')), 'info');
			return refresh(true);
		} else {
			ui.addNotification(null, E('p', {}, [document.createTextNode(diagnostics.describe(res))]), 'error');
			render();
		}
	}).catch(function (err) {
		state.saving = false;
		ui.addNotification(null, E('p', {}, [document.createTextNode(diagnostics.describe({ error: 'transport', detail: err && err.message }))]), 'error');
		render();
	});
}

function fieldNum(label, key, min, max) {
	return el('label', { class: 'ns-field' }, [
		label,
		el('input', {
			type: 'number',
			required: true,
			step: key === 'ul_mbps' || key === 'dl_mbps' ? '0.001' : '1',
			min: String(min),
			max: String(max),
			value: String(state.form[key]),
			change: function (ev) {
				state.form[key] = ev.target.value;
				state.dirty = true;
				renderDirty();
			},
			input: function (ev) {
				state.form[key] = ev.target.value;
				state.dirty = true;
				renderDirty();
			},
		}),
	]);
}

function renderDirty() {
	if (!state.root) return;
	var elDirty = state.root.querySelector('.ns-dirty-slot');
	if (elDirty) elDirty.textContent = state.dirty ? _('Unsaved changes') : '';
}

function render() {
	if (!state.root) return;
	var d = state.data || {};
	var sqm = d.sqm || {};
	var available = !!d.available;
	var running = !!d.running;
	var active = running && !!sqm.available && !!sqm.active && !!sqm.enabled;

	var pillClass = 'ns-pill';
	var pillText = _('Stopped');
	if (!available) {
		pillClass += ' err';
		pillText = _('Unavailable');
	} else if (active) {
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

	// Header Card
	nodes.push(el('div', { class: 'ns-card' }, [
		el('div', { class: 'ns-header' }, [
			el('div', { class: 'ns-group' }, [
				el('h2', { class: 'ns-title' }, _('NPU Hardware SQM')),
				el('span', { class: pillClass }, pillText),
				el('span', { class: 'ns-chip' }, _('Zero ARM64 Data Plane · Core 4/5/6')),
			]),
			el('div', { class: 'ns-group' }, [
				el('button', {
					class: 'ns-btn',
					type: 'button',
					click: function () { state.paused = !state.paused; render(); },
				}, state.paused ? _('Resume') : _('Pause')),
				el('button', {
					class: 'ns-btn',
					type: 'button',
					click: function () { refresh(true); },
				}, _('Refresh')),
			]),
		]),
	]));

	if (!available) {
		nodes.push(el('div', { class: 'ns-notice' },
			(d.issue ? document.createTextNode(diagnostics.describe({ error: d.issue, detail: d.detail })) : _('ABI v4 NPU Hardware SQM is not available on this board. Ensure airoha-npu-audit ABI v4 firmware is installed and running.'))));
		dom.content(state.root, nodes);
		return;
	}

	if (!running) {
		nodes.push(el('div', { class: 'ns-notice' },
			_('NPU Audit engine is currently stopped. Enable NPU SQM below and click Save & Apply to start NPU Cores 4/5/6 automatically.')));
	}

	// Top 4 KPI Cards
	var stateSummary = !active ? _('Bypassed') : (sqm.game_active ? _('Game Priority') : (sqm.congested ? _('Shaping Active') : _('Idle Full Speed')));
	var stateSub = active
		? (schedLabel(sqm.sched_mode) + ' · WRED ' + (sqm.wred_en ? _('ON') : _('OFF')) + ' · ' + _('Suppress') + ': ' + (sqm.suppress_level || 0) + '%')
		: _('Enable SQM to activate QDMA hardware shaping and 8-queue QoS.');

	nodes.push(el('div', { class: 'ns-strip' }, [
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:' + (sqm.game_active ? '#7c3aed' : (active ? '#15803d' : '#64748b')) }, [
			el('h3', {}, _('Engine State')),
			el('strong', {}, stateSummary),
			el('small', {}, stateSub),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#d97706' }, [
			el('h3', {}, _('Dynamic Bulk / BT Meters')),
			el('strong', {}, active ? (fmtMbps(sqm.bulk_rate_ul_kbps) + ' / ' + fmtMbps(sqm.bulk_rate_dl_kbps)) : '—'),
			el('small', {}, _('BT') + ': ' + (active ? (fmtMbps(sqm.bt_rate_ul_kbps) + ' / ' + fmtMbps(sqm.bt_rate_dl_kbps)) : '—') +
				' · ' + _('Writes') + ': ' + (sqm.meter_writes_ok || 0)),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#2563eb' }, [
			el('h3', {}, _('Hardware FOE Rewrites')),
			el('strong', {}, String(sqm.foe_rewrites_ok || 0)),
			el('small', {}, _('Rev-Sync') + ': ' + (sqm.foe_rev_synced || 0) +
				' · ' + _('Auto-Demote') + ': ' + (sqm.auto_demoted_flows || 0) +
				(d.wed_active === false ? '' : ' · ' + _('WED Safe') + ': ' + (sqm.wed_qid_skipped || 0))),
		]),
		el('div', { class: 'ns-card ns-kpi', style: '--ns-accent:#0d9488' }, [
			el('h3', {}, _('WAN Load & Game Flows')),
			el('strong', {}, fmtMbps(sqm.wan_tx_kbps) + ' ↑ / ' + fmtMbps(sqm.wan_rx_kbps) + ' ↓'),
			el('small', {}, _('Active Game Flows') + ': ' + (sqm.game_flows || 0) +
				' · ' + _('Reason') + ': ' + reasonLabel(sqm.last_adjust_reason)),
		]),
	]));

	// Config Card (only rebuild controls when not focused inside an input or rebuild cleanly from state.form)
	if (!state.form) syncFormFromConfig(d.config);
	var f = state.form;

	var advEl = el('details', {
		class: 'ns-details',
		open: state.advOpen ? '' : null,
		toggle: function (ev) { state.advOpen = !!ev.target.open; },
	}, [
		el('summary', {}, _('Advanced Tuning (Dynamic Suppression, WRED, Auto-Demotion & RTT)')),
		el('div', { class: 'ns-form-grid' }, [
			fieldNum(_('Bulk Idle (%)'), 'bulk_pct_idle', 10, 100),
			fieldNum(_('Bulk Game (%)'), 'bulk_pct_game', 10, 100),
			fieldNum(_('BT Idle (%)'), 'bt_pct_idle', 5, 100),
			fieldNum(_('BT Game (%)'), 'bt_pct_game', 5, 100),
			fieldNum(_('Load Threshold (%)'), 'load_thresh_pct', 10, 100),
			fieldNum(_('Game Hold (ms)'), 'game_hold_ms', 500, 30000),
			fieldNum(_('Demote Age (ms)'), 'demote_age_ms', 500, 30000),
			fieldNum(_('Token Bucket (KiB)'), 'bucket_kib', 16, 1024),
			fieldNum(_('RTT Base (ms)'), 'rtt_base_ms', 1, 500),
			fieldNum(_('RTT Threshold (ms)'), 'rtt_thresh_ms', 1, 500),
		]),
	]);

	nodes.push(el('div', { class: 'ns-card' }, [
		el('div', { class: 'ns-toolbar' }, [
			el('div', {}, [
				el('h3', { class: 'ns-title' }, _('Bandwidth & Hardware QoS Policy')),
				el('div', { class: 'ns-muted' }, _('All queue classification, bidirectional FOE rewrites and QDMA token buckets execute exclusively on NPU Cores 4/5/6.')),
			]),
			el('div', { class: 'ns-group' }, [
				el('span', { class: 'ns-dirty ns-dirty-slot' }, state.dirty ? _('Unsaved changes') : ''),
				el('button', {
					class: 'ns-btn ns-btn-primary',
					type: 'button',
					disabled: state.saving,
					click: applyConfig,
				}, state.saving ? _('Applying...') : _('Save & Apply')),
			]),
		]),
		el('div', { class: 'ns-form-grid' }, [
			el('label', { class: 'ns-check' }, [
				el('input', {
					type: 'checkbox',
					checked: !!f.enabled,
					change: function (ev) { f.enabled = ev.target.checked ? 1 : 0; state.dirty = true; renderDirty(); },
				}),
				_('Enable NPU SQM'),
			]),
			fieldNum(_('Upload Limit (Mbps)'), 'ul_mbps', 0, 10000),
			fieldNum(_('Download Limit (Mbps)'), 'dl_mbps', 0, 10000),
			el('label', { class: 'ns-field' }, [
				_('WAN PSE Port'),
				el('select', {
					change: function (ev) { f.wan_port = Number(ev.target.value); state.dirty = true; renderDirty(); },
				}, [
					el('option', { value: '1', selected: f.wan_port === 1 }, 'GDM1 (1 · Ethernet WAN)'),
					el('option', { value: '2', selected: f.wan_port === 2 }, 'GDM2 (2 · XPON / SFP)'),
					el('option', { value: '3', selected: f.wan_port === 3 }, d.has_wifi === false ? 'GDM3 (3)' : 'GDM3 (3 · Wi-Fi / Aux)'),
					el('option', { value: '9', selected: f.wan_port === 9 }, 'GDM4 (9 · 2.5G WAN)'),
				]),
			]),
			el('label', { class: 'ns-field' }, [
				_('Queue Scheduler'),
				el('select', {
					change: function (ev) { f.sched_mode = ev.target.value; state.dirty = true; renderDirty(); },
				}, [
					el('option', { value: 'sp2wrr6', selected: f.sched_mode === 'sp2wrr6' }, 'SP2+WRR6 (Recommended)'),
					el('option', { value: 'sp', selected: f.sched_mode === 'sp' }, 'SP (Strict Priority)'),
					el('option', { value: 'wrr', selected: f.sched_mode === 'wrr' }, 'WRR (Weighted RR)'),
				]),
			]),
			el('label', { class: 'ns-check' }, [
				el('input', {
					type: 'checkbox',
					checked: !!f.wred,
					change: function (ev) { f.wred = ev.target.checked ? 1 : 0; state.dirty = true; renderDirty(); },
				}),
				_('Hardware WRED'),
			]),
			el('label', { class: 'ns-check' }, [
				el('input', {
					type: 'checkbox',
					checked: !!f.auto_demote,
					change: function (ev) { f.auto_demote = ev.target.checked ? 1 : 0; state.dirty = true; renderDirty(); },
				}),
				_('Zero-Rule Auto-Demote'),
			]),
		]),
		advEl,
	]));

	// 2-Column Live Telemetry Grid
	var flows = Array.isArray(sqm.class_flows) ? sqm.class_flows : [0, 0, 0, 0, 0, 0, 0, 0];
	var hits = Array.isArray(sqm.class_hits) ? sqm.class_hits : [0, 0, 0, 0, 0, 0, 0, 0];
	var totalFlows = flows.reduce(function (a, b) { return a + Number(b || 0); }, 0);

	var qRows = QUEUES.map(function (q) {
		var cnt = Number(flows[q.idx] || 0);
		var h = Number(hits[q.idx] || 0);
		var pct = totalFlows > 0 ? Math.round((cnt * 100) / totalFlows) : 0;
		return el('div', { class: 'ns-qrow' }, [
			el('span', { class: 'ns-qname' }, [
				el('span', { class: 'ns-qdot', style: 'background:' + q.color }),
				q.tag,
			]),
			el('div', { class: 'ns-qtrack' }, [
				el('div', { class: 'ns-qfill', style: 'width:' + pct + '%;background:' + q.color }),
			]),
			el('span', { class: 'ns-qmeta' }, cnt + ' ' + _('flows') + ' · ' + h + ' ' + _('hits')),
		]);
	});

	nodes.push(el('div', { class: 'ns-grid' }, [
		el('div', { class: 'ns-card' }, [
			el('div', { class: 'ns-toolbar' }, [
				el('h3', { class: 'ns-title' }, _('8-Queue Hardware Distribution')),
				el('span', { class: 'ns-chip' }, totalFlows + ' ' + _('active flows')),
			]),
			el('div', { class: 'ns-qlist' }, qRows),
		]),
		el('div', { class: 'ns-card' }, [
			el('div', { class: 'ns-toolbar' }, [
				el('h3', { class: 'ns-title' }, _('Live Throughput & Suppression Trend (60s)')),
				el('span', { class: 'ns-chip' }, _('Suppress') + ': ' + (sqm.suppress_level || 0) + '%'),
			]),
			el('div', { class: 'ns-chart-wrap' }, [ buildTrendSvg() ]),
			el('div', { class: 'ns-legend' }, [
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#2563eb' }), _('WAN RX (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#0d9488' }), _('WAN TX (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#d97706' }), _('Bulk DL Meter (Mbps)') ]),
				el('span', {}, [ el('i', { class: 'ns-swatch', style: 'background:#7c3aed' }), _('Suppress Level (%)') ]),
			]),
		]),
	]));

	// Hardware QDMA Registers & Diagnostics Card
	var regsText = (d.qos_regs || '').split('|').filter(Boolean).join('\n');
	nodes.push(el('div', { class: 'ns-card' }, [
		el('div', { class: 'ns-toolbar' }, [
			el('h3', { class: 'ns-title' }, _('QDMA Hardware QoS Registers')),
			el('span', { class: 'ns-muted' },
				_('FOE Fail') + ': ' + (sqm.foe_rewrites_fail || 0) +
				' · ' + _('FOE Restored') + ': ' + (sqm.foe_restored || 0) +
				' · ' + _('Meter Fail') + ': ' + (sqm.meter_writes_fail || 0)),
		]),
		el('div', { class: 'ns-regs' }, regsText || _('(debugfs /sys/kernel/debug/ppe/npu_sqm_qos unavailable)')),
	]));

	dom.content(state.root, nodes);
}

function refresh(force) {
	if (state.paused && !force) return Promise.resolve();
	return callSqmStatus().then(function (res) {
		state.connectionNotice.hidden = true;
		state.data = res || {};
		if (!state.dirty || !state.form)
			syncFormFromConfig(state.data.config);
		pushHistory(state.data.sqm);
		// Avoid stealing focus while user is typing in an input
		var ae = document.activeElement;
		if (state.root && ae && state.root.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT') && !force)
			return;
		render();
	}).catch(function (err) {
		state.connectionNotice.textContent = diagnostics.describe({ error: 'transport', detail: err && err.message });
		state.connectionNotice.hidden = false;
	});
}

return view.extend({
	load: function () {
		return callSqmStatus().catch(function (err) { return { issue: 'transport', detail: err && err.message }; });
	},
	render: function (initial) {
		state.data = initial || {};
		state.dirty = false;
		state.history = [];
		syncFormFromConfig(state.data.config);
		pushHistory(state.data.sqm);

		var style = E('style', {}, CSS);
		state.connectionNotice = E('p', { class: 'ns-notice', role: 'status', hidden: '' });
		state.root = E('div', { class: 'ns-root cbi-map' });
		render();

		poll.add(function () { return refresh(false); }, 2);
		return E('div', {}, [ style, state.connectionNotice, state.root ]);
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
