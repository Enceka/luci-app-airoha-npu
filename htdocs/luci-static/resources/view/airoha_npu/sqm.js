'use strict';
'require view';
'require poll';
'require rpc';
'require ui';

var callSqmStatus = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'getSqmStatus',
});

var callSetSqmConfig = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'setSqmConfig',
	params: [
		'enabled', 'preset', 'ul_kbps', 'dl_kbps',
		'bulk_pct_idle', 'bulk_pct_game', 'bt_pct_idle', 'bt_pct_game',
		'bucket_kib', 'auto_demote', 'auto_demote_sec', 'game_hold_ms',
		'wred', 'rtt_probe', 'rtt_target', 'rtt_thresh_ms', 'dscp_mark', 'wan_if', 'ifc_auto', 'preserve_ecn',
	],
});

var PRESETS = {
	gaming: { bulk_pct_idle: 90, bulk_pct_game: 50, bt_pct_idle: 60, bt_pct_game: 20, bucket_kib: 128, auto_demote: 0, wred: 1 },
	balanced: { bulk_pct_idle: 95, bulk_pct_game: 60, bt_pct_idle: 70, bt_pct_game: 25, bucket_kib: 128, auto_demote: 0, wred: 1 },
	speed: { bulk_pct_idle: 98, bulk_pct_game: 75, bt_pct_idle: 85, bt_pct_game: 45, bucket_kib: 256, auto_demote: 0, wred: 1 },
};

var QUEUES = [
	{ qid: 7, tag: 'Q7 · @game', label: 'SP 最高 · 游戏', color: 'pur' },
	{ qid: 6, tag: 'Q6 · @q0', label: 'SP 次高 · 通话/DNS', color: 'teal' },
	{ qid: 5, tag: 'Q5 · @q1', label: 'WRR 32 · 办公协作', color: 'pri' },
	{ qid: 4, tag: 'Q4 · @q2', label: 'WRR 24 · 社交通讯', color: 'ind' },
	{ qid: 3, tag: 'Q3 · @q3', label: 'WRR 16 · 网页默认', color: 'ok' },
	{ qid: 2, tag: 'Q2 · @q4', label: 'WRR 10 · 影音流媒', color: 'pink' },
	{ qid: 1, tag: 'Q1 · @bulk', label: 'WRR 4 · 大流/下载', color: 'warn' },
	{ qid: 0, tag: 'Q0 · @bt', label: 'WRR 1 · BT / 未绑定默认', color: 'err' },
];

var CSS = [
	'.ns-root{--bg:#eef1f6;--card:#ffffff;--sub:#f3f5f9;--bd:#dce1ea;--fg:#151924;--fg2:#3b4356;--muted:#6b7386;--pri:#2a78d6;--ind:#6250d6;--ok:#008300;--warn:#eda100;--err:#e34948;--pur:#6250d6;--teal:#1baf7a;--pink:#e87ba4;--grid:#000000;--ga:.07;--r:12px;--mono:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;--sans:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;gap:14px;color:var(--fg)}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .ns-root{--bg:#14161b;--card:#1c1f26;--sub:#242832;--bd:#2d323d;--fg:#e8eaf0;--fg2:#b6bccb;--muted:#7a8294;--pri:#3987e5;--ind:#9085e9;--ok:#0ca30c;--warn:#c98500;--err:#e66767;--pur:#d55181;--teal:#199e70;--pink:#e66767;--grid:#ffffff;--ga:.06}}',
	':root[data-argon-mode="dark"] .ns-root,[data-darkmode="true"] .ns-root{--bg:#14161b;--card:#1c1f26;--sub:#242832;--bd:#2d323d;--fg:#e8eaf0;--fg2:#b6bccb;--muted:#7a8294;--pri:#3987e5;--ind:#9085e9;--ok:#0ca30c;--warn:#c98500;--err:#e66767;--pur:#d55181;--teal:#199e70;--pink:#e66767;--grid:#ffffff;--ga:.06}',
	'.ns-root *{box-sizing:border-box}',
	'.ns-root h2,.ns-root h3{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;color:inherit!important;line-height:1.35;text-transform:none!important;width:auto!important;flex:0 0 auto}',
	'.ns-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}',
	'.ns-head-l,.ns-head-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
	'.ns-head h2{margin:0;font-size:18px;font-weight:700;border:0;padding:0}',
	'.ns-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11px;font-family:var(--mono);background:var(--sub);border:1px solid var(--bd);color:var(--muted)}',
	'.ns-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;background:var(--sub);border:1px solid var(--bd);color:var(--muted);white-space:nowrap;flex-shrink:0}',
	'.ns-badge::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex-shrink:0}',
	'.ns-badge.ok{background:#15803d;border-color:#15803d;color:#fff}',
	'.ns-badge.warn{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 40%,var(--bd))}',
	'.ns-badge.pri{color:var(--pri);border-color:color-mix(in srgb,var(--pri) 40%,var(--bd))}',
	'.ns-badge.err{color:var(--err);border-color:color-mix(in srgb,var(--err) 40%,var(--bd))}',
	'.ns-sbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 14px;background:var(--card);border:1px solid var(--bd);border-radius:var(--r)}',
	'.ns-summary{flex:1;min-width:220px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12.5px}',
	'.ns-summary strong{font-weight:700}',
	'.ns-summary span{color:var(--fg2);font-family:var(--mono);font-size:12px}',
	'.ns-presets{display:inline-flex;gap:4px;padding:3px;background:var(--sub);border:1px solid var(--bd);border-radius:8px}',
	'.ns-btn{height:30px;padding:0 12px;border:1px solid var(--bd);border-radius:7px;background:var(--card);color:var(--fg);font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}',
	'.ns-btn:hover{border-color:var(--pri)}',
	'.ns-btn:disabled{opacity:.55;cursor:not-allowed}',
	'.ns-btn.pri{background:var(--pri);border-color:var(--pri);color:#fff}',
	'.ns-presets .ns-btn{height:26px;border:0;background:transparent;color:var(--muted);padding:0 10px}',
	'.ns-presets .ns-btn.on{background:var(--pri);color:#fff}',
	'.ns-fstrip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}',
	'.ns-feat{--acc:var(--pri);position:relative;display:flex;align-items:center;gap:10px;min-width:0;width:100%;margin:0;padding:10px 12px;border:1px solid var(--bd);border-radius:10px;background:var(--card);color:var(--fg);text-align:start;font:inherit;cursor:pointer;transition:border-color .15s,opacity .15s}',
	'.ns-feat:hover,.ns-feat:focus-within{border-color:var(--acc)}',
	'.ns-feat.off{opacity:.72}',
	'.ns-feat-ic{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:8px;color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,var(--card))}',
	'.ns-feat-ic svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
	'.ns-feat-cp{display:grid;flex:1;min-width:0;line-height:1.35}',
	'.ns-feat-cp strong{font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.ns-feat-cp small{font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.ns-feat-arr{color:var(--muted);font-size:18px;line-height:1;flex:none}',
	'.ns-sw{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden;clip-path:inset(50%);opacity:0}',
	'.ns-sw-track{position:relative;width:36px;height:20px;flex:0 0 36px;background:var(--bd);border:1px solid var(--bd);border-radius:999px;pointer-events:none;transition:background .2s,border-color .2s}',
	'.ns-sw-track::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .2s}',
	'.ns-sw:checked + .ns-sw-track{background:#16a34a;border-color:#16a34a}',
	'.ns-sw:checked + .ns-sw-track::after{transform:translateX(16px)}',
	'.ns-sw:focus-visible + .ns-sw-track{outline:2px solid var(--pri);outline-offset:2px}',
	'.ns-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}',
	'.ns-c3{grid-column:span 3}.ns-c6{grid-column:span 6}.ns-c12{grid-column:span 12}',
	'.ns-card{background:var(--card);border:1px solid var(--bd);border-radius:var(--r);padding:14px 16px;min-width:0}',
	'.ns-card h3{margin:0 0 10px;font-size:14px;font-weight:700;display:flex;align-items:center;gap:8px;border:0;padding:0}',
	'.ns-card h3 .note{margin-left:auto;font-weight:400;font-size:12px;color:var(--muted)}',
	'.ns-kpi{border-top:3px solid var(--ac);padding-top:12px}',
	'.ns-kpi .lbl{color:var(--muted);font-size:12px;display:flex;justify-content:space-between;gap:8px}',
	'.ns-kpi .st b{color:var(--ok);font-weight:500}',
	'.ns-kpi .val{font:600 24px/1.2 var(--mono);margin:4px 0 2px;font-variant-numeric:tabular-nums}',
	'.ns-kpi .val small{font-size:12px;color:var(--muted);font-weight:400;margin-left:6px;font-family:var(--sans)}',
	'.ns-kpi .sub{color:var(--fg2);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
	'.ns-kpi canvas{width:100%;height:42px;display:block;margin-top:6px}',
	'.ns-root canvas{display:block;width:100%}',
	'.ns-gauge{width:124px;height:46px;display:block;margin-top:4px}',
	'.ns-gauge .gt{fill:none;stroke:var(--sub);stroke-width:10;stroke-linecap:round}',
	'.ns-gauge .ga{fill:none;stroke:var(--pur);stroke-width:10;stroke-linecap:round;transition:stroke-dasharray .6s}',
	'.ns-gauge text{fill:var(--fg);font:600 13px var(--mono);text-anchor:middle}',
	'.ns-leg{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--fg2);margin-top:8px}',
	'.ns-leg i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}',
	'.ns-leg b{font-family:var(--mono);font-weight:500;color:var(--fg);margin-left:4px}',
	'.ns-bl{margin:8px 0 18px}',
	'.ns-bh{display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;gap:8px}',
	'.ns-bh em{font-style:normal;font-family:var(--mono);color:var(--fg2)}',
	'.ns-bt{position:relative;height:12px;border-radius:6px;background:var(--sub)}',
	'.ns-bt b{position:absolute;left:0;top:0;bottom:0;border-radius:6px;transition:width .6s}',
	'.ns-feed{display:flex;flex-direction:column;gap:2px;height:210px;overflow:auto}',
	'.ns-ev{display:grid;grid-template-columns:66px minmax(0,1fr);gap:10px;align-items:center;padding:5px 8px;border-radius:6px;font-size:12px}',
	'.ns-ev:nth-child(odd){background:var(--sub)}',
	'.ns-ev .t{font-family:var(--mono);color:var(--muted)}',
	'.ns-scrim{position:fixed;inset:0;background:rgba(0,0,0,.48);z-index:998;opacity:0;pointer-events:none;transition:opacity .2s}',
	'.ns-scrim.open{opacity:1;pointer-events:auto}',
	'.ns-drawer{position:fixed;top:0;right:0;height:100dvh;width:min(460px,100vw);background:var(--card);border-left:1px solid var(--bd);box-shadow:-16px 0 48px rgba(0,0,0,.32);z-index:999;transform:translateX(104%);transition:transform .24s ease;display:flex;flex-direction:column}',
	'.ns-drawer.open{transform:translateX(0)}',
	'.ns-dhead,.ns-dfoot{padding:14px 18px;border-bottom:1px solid var(--bd);display:flex;align-items:center;justify-content:space-between;gap:10px}',
	'.ns-dhead h3{margin:0;font-size:16px;font-weight:700;border:0;padding:0}',
	'.ns-dfoot{border-bottom:0;border-top:1px solid var(--bd);justify-content:flex-end}',
	'.ns-dbody{padding:16px 18px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:14px}',
	'.ns-sec{display:flex;flex-direction:column;gap:10px;padding-top:12px;border-top:1px solid var(--bd)}',
	'.ns-sec:first-child{border-top:0;padding-top:0}',
	'.ns-sec-t{font-size:12.5px;font-weight:700;color:var(--fg)}',
	'.ns-fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
	'.ns-field{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--muted)}',
	'.ns-field input[type=number],.ns-field input[type=text]{height:32px;padding:0 9px;border:1px solid var(--bd);border-radius:7px;background:var(--sub);color:var(--fg);font-family:var(--mono);font-size:12.5px;width:100%}',
	'.ns-swrow{position:relative;display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:var(--sub);border:1px solid var(--bd);border-radius:8px;font-size:12.5px;font-weight:600;cursor:pointer;user-select:none}',
	'.ns-swrow:hover{border-color:var(--pri)}',
	'.ns-det{border:1px solid var(--bd);border-radius:8px;padding:10px 12px;background:var(--sub)}',
	'.ns-det summary{cursor:pointer;font-size:12.5px;font-weight:700;color:var(--fg);user-select:none}',
	'.ns-det-body{display:flex;flex-direction:column;gap:10px;margin-top:12px}',
	'@media(max-width:1100px){.ns-c3{grid-column:span 6}.ns-c6{grid-column:span 12}.ns-fstrip{grid-template-columns:repeat(3,minmax(0,1fr))}}',
	'@media(max-width:640px){.ns-fstrip{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}',
].join('\n');

var MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';
var SANS = '-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';

function fmtMbps(kbps) {
	var n = Number(kbps) || 0;
	return (n / 1000).toFixed(n >= 100000 ? 0 : 1);
}

function fmtRate(kbps) {
	var n = Number(kbps) || 0;
	if (n >= 1000) return (n / 1000).toFixed(1) + ' Mbps';
	return n + ' kbps';
}

// The firmware exports programmed caps and aggregate WAN rates. It does
// not count bytes per meter. Scale each cap against its own active line.
function runtimeLimits(sqm, cfg, active, pending) {
	var line = active ? sqm : cfg;
	function value(key) {
		var n = line[key];
		return !pending && Number.isFinite(n) && n > 0 ? n : null;
	}
	var dl = value('dl_kbps'), ul = value('ul_kbps');
	var bulk = value('bulk_pct_idle'), bt = value('bt_pct_idle');
	return {
		dl: dl, ul: ul, bucket: value('bucket_kib'),
		idleBulk: dl && bulk ? dl * bulk / 100000 : null,
		idleBt: dl && bt ? dl * bt / 100000 : null,
		util: active && dl && Number.isFinite(sqm.wan_rx_kbps) ?
			clamp(Math.round(100 * sqm.wan_rx_kbps / dl), 0, 100) : null,
	};
}

function bucketSummary(sqm, requested, active, pending) {
	function pair(label, down, up) {
		var dl = Number.isFinite(down) && down > 0 ? down : null;
		var ul = Number.isFinite(up) && up > 0 ? up : null;
		return dl || ul ? ' · ' + label + ' ↓' + (dl || '—') + ' ↑' + (ul || '—') + ' KiB' : '';
	}
	var text = _('Requested bucket') + ' ' + (requested ? requested + ' KiB' : '—');
	if (!active || pending) return text;
	return text + pair(_('Egress bucket'), sqm.dl_egress_bucket_kib, sqm.ul_egress_bucket_kib) +
		pair(_('Bulk meter bucket'), sqm.dl_bucket_kib, sqm.ul_bucket_kib);
}

function rateAxis(limits, history) {
	return Math.ceil(Math.max(10, limits.dl / 1000, limits.ul / 1000,
		amax(history.rx), amax(history.tx), amax(history.cap)));
}

function meterLimits(sqm, active, pending) {
	function limit(name, kbps, line, color) {
		var valid = active && !pending && Number.isFinite(kbps) && kbps > 0;
		var pct = valid && Number.isFinite(line) && line > 0 ? 100 * kbps / line : null;
		return { name: name, color: color, pct: pct,
			label: valid ? fmtRate(kbps) + (pct == null ? '' : ' (' + Math.round(pct) + '%)') : '—' };
	}
	return [
		limit(_('Download @bulk (Q1 · Meter 64)'), sqm.qdma0_bulk_kbps, sqm.dl_kbps, 'warn'),
		limit(_('Download @bt (Q0 · Meter 65)'), sqm.qdma0_bt_kbps, sqm.dl_kbps, 'err'),
		limit(_('Upload @bulk (Q1 · Meter 66)'), sqm.ul_bulk_kbps, sqm.ul_kbps, 'pri'),
		limit(_('Upload @bt (Q0 · Meter 67)'), sqm.ul_bt_kbps, sqm.ul_kbps, 'teal'),
	];
}

var WINDOW_MS = 60000;

function appendHistory(h, now, rx, tx, cap, sup) {
	h.time.push(now); h.rx.push(rx); h.tx.push(tx); h.cap.push(cap); h.sup.push(sup);
	while (now - h.time[0] > WINDOW_MS) {
		h.time.shift(); h.rx.shift(); h.tx.shift(); h.cap.shift(); h.sup.shift();
	}
}

function timeFraction(times, i) {
	return 1 - (times[times.length - 1] - times[i]) / WINDOW_MS;
}

function queueSample(sqm, now, prev) {
	var banks = [], zeros = function() { return Array(8).fill(0); };
	var result = { now: now, gen: sqm.active_gen, banks: banks, total: zeros(), tx: zeros(), drop: zeros(), seconds: 0 };
	var valid = function(v) { return Number.isInteger(v) && v >= 0 && v <= 0xffffffff; };
	for (var b = 0; b < 2; b++) {
		if (!sqm.queue_armed || !sqm.queue_armed[b]) continue;
		var tx = sqm.queue_tx && sqm.queue_tx[b], drop = sqm.queue_drop && sqm.queue_drop[b];
		if (!sqm.queue_chan || !valid(sqm.queue_chan[b]) || sqm.queue_chan[b] >= 32 ||
			!Array.isArray(tx) || !Array.isArray(drop) ||
			tx.length !== 8 || drop.length !== 8 || !tx.every(valid) || !drop.every(valid)) return null;
		banks.push({ id: b, chan: sqm.queue_chan[b], tx: tx, drop: drop });
		for (var q = 0; q < 8; q++) result.total[q] += tx[q];
	}
	if (!banks.length) return null;
	if (!prev || prev.gen !== result.gen || prev.banks.length !== banks.length ||
		now <= prev.now || now - prev.now > 10000) return result;
	for (var i = 0; i < banks.length; i++) {
		var cur = banks[i], old = prev.banks[i];
		if (cur.id !== old.id || cur.chan !== old.chan) return result;
		for (var j = 0; j < 8; j++) {
			if (cur.tx[j] < old.tx[j] || cur.drop[j] < old.drop[j]) return result;
			result.tx[j] += cur.tx[j] - old.tx[j];
			result.drop[j] += cur.drop[j] - old.drop[j];
		}
	}
	result.seconds = (now - prev.now) / 1000;
	return result;
}

function queueScope(sample) {
	return sample ? sample.banks.map(function(bank) {
		return 'QDMA' + bank.id + ' CH' + bank.chan;
	}).join(' + ') : _('Unavailable');
}

function observerReading(o, perGroup, persistent) {
	if (!o.decision || !Number.isFinite(o.kbps)) return _('Collecting samples');
	var label = (o.decision === 2 ? _('Large flow detected') : _('Normal')) + ' · ' + fmtRate(o.kbps);
	if (perGroup) label = (o.bounded ? _('TCP payload rate lower bound') : 'UDP') + ' · ' + label;
	if (o.migrated && Number.isInteger(o.qid)) label += ' · ' + _('Queue') + ' Q' + o.qid;
	if (persistent && o.migrated && o.decision === 2 && o.qid === 1) label += ' · ' + _('Rate-based demotion');
	return label;
}

function observerText(o, expected, pending) {
	if (pending && o && o.persistent && !o.isolated)
		return _('Persistent IFC scheduling') + ' · ' + _('Meter update pending');
	if (expected && !(o && o.persistent && (o.active || o.arming)) && !(o && o.isolated))
		return _('Persistent IFC scheduling') + ' · ' + _('Stopped');
	if (!o) return '';
	var calibration = o.tcp && !o.bounded;
	var perGroup = o.second && o.second.tcp != null;
	var label = o.isolated ? _('Counter isolated') : !o.ready ? _('Unavailable') :
		o.arming ? _('Checking both directions') : !o.active ? _('Idle') :
		calibration ? _('TCP calibration (read-only)') + ' · ' + _('Samples') + ' ' + o.samples :
		o.second ? '#1 ' + observerReading(o, perGroup, o.persistent) + '  /  #2 ' + observerReading(o.second, perGroup, o.persistent) :
		observerReading(o, false, o.persistent);
	var title = o.persistent ? _('Persistent IFC scheduling') :
		o.automatic ? _('IFC test flow (automatic selection)') : _('IFC test flow (observation only)');
	if (o.active && !perGroup && o.bounded) title += ' · ' + _('TCP payload rate lower bound');
	if ((o.active || o.arming) && o.direction != null && !(o.arming && o.scheduler === 3)) title += o.direction ? ' ↓' : ' ↑';
	if (o.scheduler && o.ready && !o.isolated) {
		if (o.retryms === 500) label = _('Meter update pending');
		else if (o.retryms) label = _('Candidate limit exceeded') + ' · ' + _('Retry interval') + ' ' + o.retryms / 1000 + ' s';
		else if (o.arming) label = o.eligible ? _('Checking both directions') : _('Waiting for pressure or candidates');
		label += ' · ' + _('Measured flows') + ' ' + o.measured + '/' + o.eligible +
			' · ' + _('Waiting flows') + ' ' + o.waiting + ' · ' + _('Longest wait') + ' ' +
			(o.maxwait / 1000).toFixed(1) + ' s · ' + _('Rotations') + ' ' + o.rotations;
	}
	if (o.overflow) label += ' · ' + (o.persistent != null ? _('Candidate overflows') + ' ' + o.overflow :
		_('Candidate limit exceeded'));
	if (o.rejected) label += ' · ' + _('Rejected leases') + ' ' + o.rejected;
	return title + ' · ' + label + ' · ' + _('Measurement failures') + ' ' + o.failures;
}

function fmtN(n) {
	n = Number(n) || 0;
	if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
	if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
	return n.toLocaleString();
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function amax(a) { var m = 0; for (var i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
function nowStamp() {
	var d = new Date(), p = function(v) { return (v < 10 ? '0' : '') + v; };
	return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}

function hexAlpha(hex, a) {
	hex = (hex || '#3987e5').trim();
	if (hex[0] === '#') {
		if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
		var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
		return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
	}
	return hex;
}

function rr(ctx, x, y, w, h, r) {
	if (w <= 0 || h <= 0) return false;
	r = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
	return true;
}

function fitCanvas(c) {
	var dpr = Math.min(window.devicePixelRatio || 1, 2);
	var w = c.clientWidth || 300, h = c.clientHeight || 42;
	if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
		c.width = Math.round(w * dpr);
		c.height = Math.round(h * dpr);
	}
	var ctx = c.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	return [ctx, w, h];
}

return view.extend({
	load: function() {
		return callSqmStatus().catch(function() { return null; });
	},

	render: function(initial) {
		var state = {
			data: initial || {},
			queues: null,
			qFlows: [0, 0, 0, 0, 0, 0, 0, 0],
			h: { time: [], rx: [], tx: [], cap: [], sup: [] },
			lastAdjustCount: -1,
			lastReason: null,
			events: [],
			saving: false,
			saveSeq: 0,
			paused: false,
			axisMbps: 300,
		};
		var lp = QUEUES.map(function() { return { acc: 0, p: [] }; });

		var root = E('div', { 'class': 'ns-root' });
		root.appendChild(E('style', {}, CSS));

		function getPal() {
			var cs = getComputedStyle(root);
			var p = {};
			['fg', 'fg2', 'muted', 'sub', 'bd', 'pri', 'ind', 'ok', 'warn', 'err', 'pur', 'teal', 'pink', 'grid'].forEach(function(k) {
				p[k] = cs.getPropertyValue('--' + k).trim();
			});
			p.ga = parseFloat(cs.getPropertyValue('--ga')) || 0.06;
			return p;
		}

		function svgIcon(d) {
			var ns = 'http://www.w3.org/2000/svg';
			var s = document.createElementNS(ns, 'svg');
			s.setAttribute('viewBox', '0 0 24 24');
			s.setAttribute('aria-hidden', 'true');
			var p = document.createElementNS(ns, 'path');
			p.setAttribute('d', d);
			s.appendChild(p);
			return s;
		}

		function makeSwitch(input) {
			input.className = 'ns-sw';
			return [input, E('span', { 'class': 'ns-sw-track', 'aria-hidden': 'true' })];
		}

		function featureCard(accent, title, pathD, onAction, isToggle) {
			var sub = E('small', {}, '--');
			var icon = E('span', { 'class': 'ns-feat-ic' }, [svgIcon(pathD)]);
			var copy = E('span', { 'class': 'ns-feat-cp' }, [E('strong', {}, title), sub]);
			if (isToggle) {
				var cb = E('input', { 'type': 'checkbox', 'class': 'ns-sw', 'change': function() { onAction(cb.checked); } });
				var card = E('label', { 'class': 'ns-feat', 'style': '--acc:' + accent }, [
					icon, copy, cb, E('span', { 'class': 'ns-sw-track', 'aria-hidden': 'true' }),
				]);
				return { el: card, sub: sub, cb: cb };
			}
			var btn = E('button', { 'type': 'button', 'class': 'ns-feat', 'style': '--acc:' + accent, 'click': onAction }, [
				icon, copy, E('span', { 'class': 'ns-feat-arr', 'aria-hidden': 'true' }, '›'),
			]);
			return { el: btn, sub: sub, cb: null };
		}

		// Header
		var statusBadge = E('span', { 'class': 'ns-badge' }, _('Checking...'));
		var modeBadge = E('span', { 'class': 'ns-badge' }, _('Idle'));
		var pauseBtn = E('button', {
			'type': 'button',
			'class': 'ns-btn',
			'click': function() {
				state.paused = !state.paused;
				state.queues = null;
				queueNote.textContent = queueScope(null);
				pauseBtn.textContent = state.paused ? _('Resume Refresh') : _('Pause Refresh');
			},
		}, _('Pause Refresh'));
		var refreshBtn = E('button', {
			'type': 'button',
			'class': 'ns-btn',
			'click': function() { callSqmStatus().then(updateView); },
		}, _('Refresh Now'));
		root.appendChild(E('div', { 'class': 'ns-head' }, [
			E('div', { 'class': 'ns-head-l' }, [E('h2', {}, _('NPU Hardware SQM')), statusBadge, modeBadge]),
			E('div', { 'class': 'ns-head-r' }, [E('span', { 'class': 'ns-pill' }, _('2s')), pauseBtn, refreshBtn]),
		]));

		// Top Policy Summary Bar
		var observer = E('span', { 'style': 'display:none' });
		var sumText = E('span', {}, '--');
		var dirtyTopBadge = E('span', { 'class': 'ns-badge warn', 'style': 'display:none' }, _('Unsaved changes'));
		var presetBtns = {};
		var presetBox = E('div', { 'class': 'ns-presets' });
		[['gaming', _('Gaming')], ['balanced', _('Balanced')], ['speed', _('Max Speed')]].forEach(function(item) {
			var b = E('button', { 'type': 'button', 'class': 'ns-btn', 'click': function() { applyPreset(item[0], true); } }, item[1]);
			presetBtns[item[0]] = b;
			presetBox.appendChild(b);
		});
		var editBtn = E('button', { 'type': 'button', 'class': 'ns-btn pri', 'click': openDrawer }, _('Edit'));
		root.appendChild(E('div', { 'class': 'ns-sbar' }, [
			E('div', { 'class': 'ns-summary' }, [E('strong', {}, _('Policy Summary')), sumText, observer, dirtyTopBadge]),
			presetBox,
			editBtn,
		]));

		// 5-Card Audit-Style Feature Toggle Strip
		function quickToggle(patch) {
			var cfg = Object.assign({}, state.data.config || {}, patch);
			fillForm(cfg);
			saveConfigObj(cfg);
		}
		var fcEngine = featureCard('#15835b', _('SQM Engine'), 'M2 12h5l3-8 4 16 3-8h5', function(on) { quickToggle({ enabled: on ? 1 : 0 }); }, true);
		var fcWred = featureCard('#3987e5', _('Hardware WRED'), 'M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z', function(on) { quickToggle({ wred: on ? 1 : 0 }); }, true);
		var fcDemote = featureCard('#b47916', _('Long Flow Demotion'), 'M3 7l6 6 4-4 8 8M17 17h4v-4', function(on) { quickToggle({ auto_demote: on ? 1 : 0 }); }, true);
		var fcRtt = featureCard('#188a91', _('RTT Probe'), 'M12 6v6l4 2M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20z', function(on) { quickToggle({ rtt_probe: on ? 1 : 0 }); }, true);
		var fcTune = featureCard('#9261d6', _('Bandwidth & Tuning'), 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M11 16v4', openDrawer, false);
		root.appendChild(E('div', { 'class': 'ns-fstrip' }, [fcEngine.el, fcWred.el, fcDemote.el, fcRtt.el, fcTune.el]));

		// 4 KPI Cards (Gauge + 3 Sparklines matching luci-npu-realtime-design.html)
		var svgNS = 'http://www.w3.org/2000/svg';
		var gSvg = document.createElementNS(svgNS, 'svg');
		gSvg.setAttribute('class', 'ns-gauge');
		gSvg.setAttribute('viewBox', '0 0 124 66');
		var gTrack = document.createElementNS(svgNS, 'path');
		gTrack.setAttribute('class', 'gt'); gTrack.setAttribute('d', 'M12,60 A50,50 0 0 1 112,60');
		var gArc = document.createElementNS(svgNS, 'path');
		gArc.setAttribute('class', 'ga'); gArc.setAttribute('d', 'M12,60 A50,50 0 0 1 112,60'); gArc.setAttribute('stroke-dasharray', '0 200');
		var gTx = document.createElementNS(svgNS, 'text');
		gTx.setAttribute('x', '62'); gTx.setAttribute('y', '56'); gTx.textContent = '0%';
		gSvg.appendChild(gTrack); gSvg.appendChild(gArc); gSvg.appendChild(gTx);

		var stEng = E('span', { 'class': 'st' }), vEng = E('div', { 'class': 'val', 'style': 'font-size:21px' }, '--'), sEng = E('div', { 'class': 'sub' }, '--');
		var stRx = E('span', { 'class': 'st' }), vRx = E('div', { 'class': 'val' }, '--'), sRx = E('div', { 'class': 'sub' }, '--'), scRx = E('canvas');
		var stTx = E('span', { 'class': 'st' }), vTx = E('div', { 'class': 'val' }, '--'), sTx = E('div', { 'class': 'sub' }, '--'), scTx = E('canvas');
		var stCap = E('span', { 'class': 'st' }), vCap = E('div', { 'class': 'val' }, '--'), sCap = E('div', { 'class': 'sub' }, '--'), scCap = E('canvas');

		var lanesCanvas = E('canvas', { 'style': 'height:300px' });
		var queueNote = E('span', { 'class': 'note' }, queueScope(null));
		var chBCanvas = E('canvas', { 'style': 'height:268px' });
		var chBNote = E('span', { 'class': 'note' }, '--');
		var legB = E('div', { 'class': 'ns-leg' });
		var bulletsBox = E('div');
		var adjBox = E('div', { 'class': 'ns-feed' }, [
			E('div', { 'style': 'color:var(--muted);padding:40px 0;text-align:center' }, _('Waiting for rate adjustment events...')),
		]);

		root.appendChild(E('div', { 'class': 'ns-grid' }, [
			E('div', { 'class': 'ns-card ns-kpi ns-c3', 'style': '--ac:var(--ok)' }, [
				E('div', { 'class': 'lbl' }, [E('span', {}, _('SQM Engine')), stEng]), vEng, sEng, gSvg,
			]),
			E('div', { 'class': 'ns-card ns-kpi ns-c3', 'style': '--ac:var(--pri)' }, [
				E('div', { 'class': 'lbl' }, [E('span', {}, _('WAN Download')), stRx]), vRx, sRx, scRx,
			]),
			E('div', { 'class': 'ns-card ns-kpi ns-c3', 'style': '--ac:var(--teal)' }, [
				E('div', { 'class': 'lbl' }, [E('span', {}, _('WAN Upload / Game')), stTx]), vTx, sTx, scTx,
			]),
			E('div', { 'class': 'ns-card ns-kpi ns-c3', 'style': '--ac:var(--warn)' }, [
				E('div', { 'class': 'lbl' }, [E('span', {}, _('Dynamic Bulk Shaper')), stCap]), vCap, sCap, scCap,
			]),
			E('div', { 'class': 'ns-card ns-c6' }, [
				E('h3', { 'style': 'flex-wrap:wrap' }, [E('span', {}, _('8-Queue Hardware Scheduling')), queueNote]),
				E('div', { 'style': 'font-size:12px;color:var(--muted)' }, _('SP2 + WRR6 · TX and queue drops')),
				lanesCanvas,
			]),
			E('div', { 'class': 'ns-card ns-c6' }, [
				E('h3', {}, [E('span', {}, _('Throughput, Shaper & Suppression (60s)')), chBNote]),
				chBCanvas,
				legB,
			]),
			E('div', { 'class': 'ns-card ns-c6' }, [
				E('h3', {}, [E('span', {}, _('Dynamic Meter Limits')), E('span', { 'class': 'note' }, _('Share of each direction’s line rate'))]),
				bulletsBox,
			]),
			E('div', { 'class': 'ns-card ns-c6' }, [
				E('h3', {}, [E('span', {}, _('Rate Adjustment Events')), E('span', { 'class': 'note' }, _('Recorded automatically on NPU state transitions'))]),
				adjBox,
			]),
		]));

		// Right-hand SQM Policy Drawer
		var scrim = E('div', { 'class': 'ns-scrim', 'click': closeDrawer });
		var dPresetBtns = {};
		var dPresetBox = E('div', { 'class': 'ns-presets' });
		[['gaming', _('Gaming')], ['balanced', _('Balanced')], ['speed', _('Max Speed')]].forEach(function(item) {
			var b = E('button', { 'type': 'button', 'class': 'ns-btn', 'click': function() { applyPreset(item[0], false); } }, item[1]);
			dPresetBtns[item[0]] = b;
			dPresetBox.appendChild(b);
		});

		var fEnabled = E('input', { 'type': 'checkbox' });
		var fDlMbps = E('input', { 'type': 'number', 'min': '0', 'max': '10000', 'step': '0.001', 'required': 'required' });
		var fUlMbps = E('input', { 'type': 'number', 'min': '0', 'max': '10000', 'step': '0.001', 'required': 'required' });
		var fBucket = E('input', { 'type': 'number', 'min': '4', 'max': '1024', 'step': '1' });
		var fWred = E('input', { 'type': 'checkbox' });
		var fPreserveEcn = E('input', { 'type': 'checkbox' });
		var ecnRow = E('label', { 'class': 'ns-swrow' }, [
			E('span', {}, [ _('Preserve ECN'), E('br'),
				E('small', {}, _('Off by default for full PPE hardware offload. Turn on to keep changing ECN marks on the software fast path for ECN-marked flows.')) ])
		].concat(makeSwitch(fPreserveEcn)));
		var fWanIf = E('input', { 'type': 'text', 'placeholder': _('Auto-detect') });
		var fBulkIdle = E('input', { 'type': 'number', 'min': '10', 'max': '100' });
		var fBulkGame = E('input', { 'type': 'number', 'min': '10', 'max': '100' });
		var fBtIdle = E('input', { 'type': 'number', 'min': '5', 'max': '100' });
		var fBtGame = E('input', { 'type': 'number', 'min': '5', 'max': '100' });
		var fAutoDemote = E('input', { 'type': 'checkbox' });
		var fIfcAuto = E('input', { 'type': 'checkbox' });
		var ifcRow = E('label', { 'class': 'ns-swrow' }, [
			E('span', {}, _('Measure eligible wired IPv4 flows and Wi-Fi uploads with IFC instead of using flow age'))
		].concat(makeSwitch(fIfcAuto)));
		fIfcAuto.addEventListener('change', function() {
			if (fIfcAuto.checked) fAutoDemote.checked = false;
		});
		fAutoDemote.addEventListener('change', function() {
			if (fAutoDemote.checked) fIfcAuto.checked = false;
		});
		var fDemoteSec = E('input', { 'type': 'number', 'min': '1', 'max': '15' });
		var fGameHold = E('input', { 'type': 'number', 'min': '500', 'max': '30000', 'step': '1' });
		var fRttProbe = E('input', { 'type': 'checkbox' });
		var fRttTarget = E('input', { 'type': 'text', 'placeholder': '223.5.5.5' });
		var fRttThresh = E('input', { 'type': 'number', 'min': '1', 'max': '1000' });
		var currentPreset = 'balanced';
		var draftPreset = 'balanced';
		var dirtyDrawerBadge = E('span', { 'class': 'ns-badge warn', 'style': 'display:none' }, _('Unsaved changes'));
		var saveBtn = E('button', { 'type': 'button', 'class': 'ns-btn pri', 'click': saveDrawer }, _('Save & Apply'));

		var drawer = E('aside', { 'class': 'ns-drawer', 'aria-hidden': 'true' }, [
			E('div', { 'class': 'ns-dhead' }, [
				E('div', { 'style': 'display:flex;align-items:center;gap:8px' }, [
					E('h3', {}, _('SQM Policy')),
					dirtyDrawerBadge,
				]),
				E('button', { 'type': 'button', 'class': 'ns-btn', 'click': closeDrawer }, _('Close')),
			]),
			E('div', { 'class': 'ns-dbody' }, [
				E('div', { 'class': 'ns-sec' }, [
					dPresetBox,
					E('label', { 'class': 'ns-swrow' }, [E('span', {}, _('Enable NPU Hardware SQM'))].concat(makeSwitch(fEnabled))),
				]),
				E('div', { 'class': 'ns-sec' }, [
					E('div', { 'class': 'ns-sec-t' }, _('Bandwidth & Hardware QoS')),
					E('div', { 'class': 'ns-fgrid' }, [
						E('label', { 'class': 'ns-field' }, [E('span', {}, _('Download Bandwidth (Mbps)')), fDlMbps]),
						E('label', { 'class': 'ns-field' }, [E('span', {}, _('Upload Bandwidth (Mbps)')), fUlMbps]),
						E('label', { 'class': 'ns-field' }, [E('span', {}, _('Token Bucket Size (KiB)')), fBucket]),
						E('label', { 'class': 'ns-field' }, [E('span', {}, _('WAN Interface (Optional)')), fWanIf]),
					]),
					E('label', { 'class': 'ns-swrow' }, [E('span', {}, _('Enable Hardware WRED'))].concat(makeSwitch(fWred))),
					ecnRow,
				]),
				E('details', { 'class': 'ns-det' }, [
					E('summary', {}, _('Advanced Tuning')),
					E('div', { 'class': 'ns-det-body' }, [
						E('div', { 'class': 'ns-fgrid' }, [
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('@bulk Idle Limit (%)')), fBulkIdle]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('@bulk Game Limit (%)')), fBulkGame]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('@bt Idle Limit (%)')), fBtIdle]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('@bt Game Limit (%)')), fBtGame]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('Minimum Flow Age (s)')), fDemoteSec]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('Game Hold Hysteresis (ms)')), fGameHold]),
						]),
						E('label', { 'class': 'ns-swrow' }, [E('span', {}, _('Demote unclassified long connections during congestion or protection'))].concat(makeSwitch(fAutoDemote))),
						ifcRow,
						E('label', { 'class': 'ns-swrow' }, [E('span', {}, _('Optional 1Hz ICMP RTT Probe'))].concat(makeSwitch(fRttProbe))),
						E('div', { 'class': 'ns-fgrid' }, [
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('RTT Probe Target')), fRttTarget]),
							E('label', { 'class': 'ns-field' }, [E('span', {}, _('RTT Spike Threshold (ms)')), fRttThresh]),
						]),
					]),
				]),
			]),
			E('div', { 'class': 'ns-dfoot' }, [
				E('button', { 'type': 'button', 'class': 'ns-btn', 'click': closeDrawer }, _('Cancel')),
				saveBtn,
			]),
		]);
		root.appendChild(scrim);
		root.appendChild(drawer);

		function drawSpark(c, arr, colorKey, floor) {
			var pal = getPal(), f = fitCanvas(c), ctx = f[0], w = f[1], h = f[2];
			var n = arr.length;
			if (n < 2) return;
			var mx = Math.max(floor, amax(arr)), cc = pal[colorKey] || pal.pri;
			var X = function(i) { return timeFraction(state.h.time, i) * (w - 4) + 1; };
			var Y = function(v) { return h - 3 - (v / mx) * (h - 8); };
			ctx.beginPath();
			for (var i = 0; i < n; i++) i ? ctx.lineTo(X(i), Y(arr[i])) : ctx.moveTo(X(i), Y(arr[i]));
			ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.stroke();
			ctx.lineTo(X(n - 1), h); ctx.lineTo(X(0), h); ctx.closePath();
			var g = ctx.createLinearGradient(0, 0, 0, h);
			g.addColorStop(0, hexAlpha(cc, 0.32)); g.addColorStop(1, hexAlpha(cc, 0));
			ctx.fillStyle = g; ctx.fill();
			ctx.beginPath(); ctx.arc(X(n - 1), Y(arr[n - 1]), 2.6, 0, 7); ctx.fillStyle = cc; ctx.fill();
		}

		function drawDualChart() {
			var pal = getPal(), f = fitCanvas(chBCanvas), ctx = f[0], w = f[1], h = f[2];
			var pl = 46, pr = 46, pt = 12, pb = 24, cw = w - pl - pr, ch = h - pt - pb;
			var mx0 = state.axisMbps, mx1 = 100;
			var gc = hexAlpha(pal.grid, pal.ga);
			ctx.font = '11px ' + MONO; ctx.textBaseline = 'middle';
			for (var i = 0; i <= 4; i++) {
				var y = pt + ch * i / 4;
				ctx.strokeStyle = gc; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
				ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + cw, y); ctx.stroke(); ctx.setLineDash([]);
				ctx.fillStyle = pal.muted; ctx.textAlign = 'right';
				ctx.fillText(Math.round(mx0 * (1 - i / 4)) + 'M', pl - 6, y);
				ctx.textAlign = 'left';
				ctx.fillText(Math.round(mx1 * (1 - i / 4)) + '%', pl + cw + 6, y);
			}
			ctx.textAlign = 'center'; ctx.textBaseline = 'top';
			[-60, -45, -30, -15, 0].forEach(function(s) {
				ctx.fillText(s ? (s + 's') : _('Now'), pl + cw * (1 + s * 1000 / WINDOW_MS), pt + ch + 7);
			});
			var X = function(idx) { return pl + cw * timeFraction(state.h.time, idx); };
			var series = [
				{ d: state.h.rx, c: 'pri', area: 0.28, lw: 2, peak: 1, ax: 0 },
				{ d: state.h.tx, c: 'teal', lw: 1.6, ax: 0 },
				{ d: state.h.cap, c: 'warn', dash: 1, lw: 1.5, ax: 0 },
				{ d: state.h.sup, c: 'pur', area: 0.18, lw: 1.2, ax: 1 },
			];
			series.forEach(function(s) {
				var d = s.d;
				if (d.length < 2) return;
				var m = s.ax ? mx1 : mx0, cc = pal[s.c] || pal.pri;
				var Y = function(v) { return pt + ch - (Math.min(v, m) / m) * ch; };
				ctx.beginPath();
				for (var j = 0; j < d.length; j++) j ? ctx.lineTo(X(j), Y(d[j])) : ctx.moveTo(X(j), Y(d[j]));
				ctx.strokeStyle = cc; ctx.lineWidth = s.lw || 1.6;
				if (s.dash) ctx.setLineDash([6, 4]);
				ctx.stroke(); ctx.setLineDash([]);
				if (s.area) {
					ctx.lineTo(X(d.length - 1), pt + ch); ctx.lineTo(X(0), pt + ch); ctx.closePath();
					var g = ctx.createLinearGradient(0, pt, 0, pt + ch);
					g.addColorStop(0, hexAlpha(cc, s.area)); g.addColorStop(1, hexAlpha(cc, 0));
					ctx.fillStyle = g; ctx.fill();
				}
				if (s.peak) {
					var pi = 0;
					for (var k = 1; k < d.length; k++) if (d[k] > d[pi]) pi = k;
					if (d[pi] > 0.1) {
						var px = X(pi), py = Y(d[pi]), rt = px > pl + cw - 80;
						ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 7); ctx.fill();
						ctx.font = '11px ' + MONO; ctx.textBaseline = 'bottom'; ctx.textAlign = rt ? 'right' : 'left';
						ctx.fillText(d[pi].toFixed(1) + 'M', px + (rt ? -6 : 6), py - 3);
					}
				}
				ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(X(d.length - 1), Y(d[d.length - 1]), 3, 0, 7); ctx.fill();
			});
		}

		function drawLanes(dt) {
			if (!lanesCanvas.isConnected) return;
			var pal = getPal(), f = fitCanvas(lanesCanvas), ctx = f[0], w = f[1], h = f[2];
			var lh = h / 8, L0 = Math.min(164, w * 0.36), R0 = w - Math.min(164, w * 0.34);
			var sample = state.queues, live = sample && sample.seconds > 0 && performance.now() - sample.now <= 6000;
			var maxD = live ? Math.max(1, amax(sample.tx)) : 1;
			QUEUES.forEach(function(q, i) {
				var qid = q.qid, cy = i * lh + lh / 2, cc = pal[q.color] || pal.pri;
				var dtx = live ? sample.tx[qid] : 0, ddr = live ? sample.drop[qid] : 0;
				var fl = state.qFlows[qid] || 0, tot = sample ? fmtN(sample.total[qid]) : '—';
				var laneCol = (qid === 0 && fl === 0 && ddr === 0) ? pal.muted : cc;

				ctx.fillStyle = laneCol; ctx.beginPath(); ctx.arc(6, cy - 5, 4, 0, 7); ctx.fill();
				ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
				ctx.fillStyle = pal.fg; ctx.font = '600 12px ' + SANS; ctx.fillText(q.tag, 16, cy - 5);
				ctx.fillStyle = pal.muted; ctx.font = '11px ' + SANS; ctx.fillText(q.label, 16, cy + 10);

				ctx.fillStyle = pal.sub;
				if (rr(ctx, L0, cy - 9, R0 - L0, 18, 9)) ctx.fill();
				var u = dtx > 0 ? clamp(dtx / maxD, 0.08, 1) : 0;
				if (u > 0) {
					ctx.fillStyle = hexAlpha(laneCol, 0.22);
					if (rr(ctx, L0, cy - 9, (R0 - L0) * u, 18, 9)) ctx.fill();
				}

				var laneP = lp[i];
				if (dtx > 0 || ddr > 0) laneP.acc += dt * clamp(1.5 + (dtx + ddr) / sample.seconds / 20, 1.5, 16);
				while (laneP.acc >= 1) {
					laneP.acc -= 1;
					var dropProb = ddr > 0 ? ddr / (dtx + ddr) : 0;
					laneP.p.push({ x: 0, dr: dropProb > 0 && Math.random() < dropProb });
				}
				var sp = i < 2 ? 0.65 : 0.38;
				for (var k = laneP.p.length - 1; k >= 0; k--) {
					var pt = laneP.p[k];
					pt.x += dt * sp;
					if (pt.x >= 1 || (pt.dr && pt.x > 0.8)) laneP.p.splice(k, 1);
				}
				if (laneP.p.length > 40) laneP.p.splice(0, laneP.p.length - 40);
				laneP.p.forEach(function(pt) {
					var px = L0 + 9 + pt.x * Math.max(0, R0 - L0 - 18);
					var a = 1, col = laneCol, dy = 0;
					if (pt.dr && pt.x > 0.5) {
						col = pal.err; a = clamp(1 - (pt.x - 0.5) * 3.3, 0, 1); dy = (pt.x - 0.5) * 28;
					}
					ctx.globalAlpha = a; ctx.fillStyle = col;
					ctx.beginPath(); ctx.arc(px, cy + dy, 3, 0, 7); ctx.fill();
				});
				ctx.globalAlpha = 1;

				ctx.textAlign = 'right';
				ctx.fillStyle = pal.fg; ctx.font = '600 12px ' + MONO; ctx.fillText(live ? fmtN(Math.round(dtx / sample.seconds)) + '/s' : '—', w - 74, cy - 5);
				ctx.fillStyle = pal.muted; ctx.font = '11px ' + SANS; ctx.fillText(fl + ' ' + _('flows'), w - 74, cy + 10);
				ctx.fillStyle = ddr > 0 ? pal.err : pal.fg2; ctx.font = '12px ' + MONO; ctx.fillText(tot, w - 2, cy - 5);
				ctx.fillStyle = pal.muted; ctx.font = '11px ' + SANS; ctx.fillText(ddr > 0 ? ('↓' + fmtN(ddr)) : _('TX pkts'), w - 2, cy + 10);
			});
		}

		function syncTopPresetButtons(name) {
			currentPreset = name || 'balanced';
			Object.keys(presetBtns).forEach(function(k) {
				presetBtns[k].classList.toggle('on', k === currentPreset);
			});
		}

		function syncDrawerPresetButtons(name) {
			draftPreset = name || 'balanced';
			Object.keys(dPresetBtns).forEach(function(k) {
				dPresetBtns[k].classList.toggle('on', k === draftPreset);
			});
		}

		function readDrawerConfig() {
			return {
				enabled: fEnabled.checked ? 1 : 0, preset: draftPreset,
				ul_kbps: Math.max(0, Math.round((Number(fUlMbps.value) || 0) * 1000)),
				dl_kbps: Math.max(0, Math.round((Number(fDlMbps.value) || 0) * 1000)),
				bulk_pct_idle: Number(fBulkIdle.value) || 95, bulk_pct_game: Number(fBulkGame.value) || 60,
				bt_pct_idle: Number(fBtIdle.value) || 70, bt_pct_game: Number(fBtGame.value) || 25,
				bucket_kib: Number(fBucket.value) || 128, auto_demote: fAutoDemote.checked ? 1 : 0,
				ifc_auto: fIfcAuto.checked ? 1 : 0,
				preserve_ecn: fPreserveEcn.checked ? 1 : 0,
				auto_demote_sec: Number(fDemoteSec.value) || 3, game_hold_ms: Number(fGameHold.value) || 3000,
				wred: fWred.checked ? 1 : 0, rtt_probe: fRttProbe.checked ? 1 : 0,
				rtt_target: (fRttTarget.value || '223.5.5.5').trim(), rtt_thresh_ms: Number(fRttThresh.value) || 15,
				dscp_mark: 0, wan_if: (fWanIf.value || '').trim(),
			};
		}

		function updateDirtyIndicator() {
			var cfg = (state.data && state.data.config) || {};
			var cur = readDrawerConfig();
			var dirty = drawer.classList.contains('open') && (
				cur.enabled !== (Number(cfg.enabled) === 1 ? 1 : 0) ||
				cur.preset !== (cfg.preset || 'balanced') ||
				cur.ul_kbps !== Number(cfg.ul_kbps == null ? 100000 : cfg.ul_kbps) ||
				cur.dl_kbps !== Number(cfg.dl_kbps == null ? 500000 : cfg.dl_kbps) ||
				cur.bulk_pct_idle !== (Number(cfg.bulk_pct_idle) || 95) ||
				cur.bulk_pct_game !== (Number(cfg.bulk_pct_game) || 60) ||
				cur.bt_pct_idle !== (Number(cfg.bt_pct_idle) || 70) ||
				cur.bt_pct_game !== (Number(cfg.bt_pct_game) || 25) ||
				cur.bucket_kib !== (Number(cfg.bucket_kib) || 128) ||
				cur.auto_demote !== (Number(cfg.auto_demote) !== 0 ? 1 : 0) ||
				cur.ifc_auto !== (Number(cfg.ifc_auto) === 1 ? 1 : 0) ||
				cur.preserve_ecn !== (Number(cfg.preserve_ecn) === 1 ? 1 : 0) ||
				cur.auto_demote_sec !== (Number(cfg.auto_demote_sec) || 3) ||
				cur.game_hold_ms !== (Number(cfg.game_hold_ms) || 3000) ||
				cur.wred !== (Number(cfg.wred) !== 0 ? 1 : 0) ||
				cur.rtt_probe !== (Number(cfg.rtt_probe) === 1 ? 1 : 0) ||
				cur.rtt_target !== String(cfg.rtt_target || '223.5.5.5').trim() ||
				cur.rtt_thresh_ms !== (Number(cfg.rtt_thresh_ms) || 15) ||
				cur.wan_if !== String(cfg.wan_if || '').trim()
			);
			dirtyDrawerBadge.style.display = dirty ? '' : 'none';
			dirtyTopBadge.style.display = dirty ? '' : 'none';
		}

		[fEnabled, fDlMbps, fUlMbps, fBucket, fWred, fPreserveEcn, fWanIf, fBulkIdle, fBulkGame, fBtIdle, fBtGame,
			fAutoDemote, fIfcAuto, fDemoteSec, fGameHold, fRttProbe, fRttTarget, fRttThresh].forEach(function(inp) {
			inp.addEventListener('input', updateDirtyIndicator);
			inp.addEventListener('change', updateDirtyIndicator);
		});

		function fillForm(cfg) {
			if (!cfg) return;
			syncTopPresetButtons(cfg.preset || 'balanced');
			syncDrawerPresetButtons(cfg.preset || 'balanced');
			fEnabled.checked = Number(cfg.enabled) === 1;
			fDlMbps.value = Number(cfg.dl_kbps == null ? 500000 : cfg.dl_kbps) / 1000;
			fUlMbps.value = Number(cfg.ul_kbps == null ? 100000 : cfg.ul_kbps) / 1000;
			fBucket.value = Number(cfg.bucket_kib) || 128;
			fWred.checked = Number(cfg.wred) !== 0;
			fWanIf.value = cfg.wan_if || '';
			fBulkIdle.value = Number(cfg.bulk_pct_idle) || 95;
			fBulkGame.value = Number(cfg.bulk_pct_game) || 60;
			fBtIdle.value = Number(cfg.bt_pct_idle) || 70;
			fBtGame.value = Number(cfg.bt_pct_game) || 25;
			fAutoDemote.checked = Number(cfg.auto_demote) !== 0;
			fIfcAuto.checked = Number(cfg.ifc_auto) === 1;
			fPreserveEcn.checked = Number(cfg.preserve_ecn) === 1;
			fDemoteSec.value = Number(cfg.auto_demote_sec) || 3;
			fGameHold.value = Number(cfg.game_hold_ms) || 3000;
			fRttProbe.checked = Number(cfg.rtt_probe) === 1;
			fRttTarget.value = cfg.rtt_target || '223.5.5.5';
			fRttThresh.value = Number(cfg.rtt_thresh_ms) || 15;
			updateDirtyIndicator();
		}

		function openDrawer() {
			fillForm(state.data.config);
			scrim.classList.add('open');
			drawer.classList.add('open');
			drawer.setAttribute('aria-hidden', 'false');
			updateDirtyIndicator();
		}

		function closeDrawer() {
			scrim.classList.remove('open');
			drawer.classList.remove('open');
			drawer.setAttribute('aria-hidden', 'true');
			if (!state.saving && state.data && state.data.config) fillForm(state.data.config);
			else updateDirtyIndicator();
		}

		function applyPreset(name, immediate) {
			var p = PRESETS[name];
			if (!p) return;
			if (immediate) {
				if (state.saving) return;
				var base = Object.assign({}, (state.data && state.data.config) || {}, {
					preset: name,
					bulk_pct_idle: p.bulk_pct_idle, bulk_pct_game: p.bulk_pct_game,
					bt_pct_idle: p.bt_pct_idle, bt_pct_game: p.bt_pct_game,
					bucket_kib: p.bucket_kib, auto_demote: p.auto_demote ? 1 : 0, wred: p.wred ? 1 : 0,
				});
				syncTopPresetButtons(name);
				saveConfigObj(base);
				return;
			}
			syncDrawerPresetButtons(name);
			fBulkIdle.value = p.bulk_pct_idle; fBulkGame.value = p.bulk_pct_game;
			fBtIdle.value = p.bt_pct_idle; fBtGame.value = p.bt_pct_game;
			fBucket.value = p.bucket_kib; fAutoDemote.checked = !!p.auto_demote; fWred.checked = !!p.wred;
			updateDirtyIndicator();
		}

		function setControlsDisabled(dis) {
			saveBtn.disabled = dis;
			[fcEngine, fcWred, fcRtt].forEach(function(fc) { fc.cb.disabled = dis; });
			fcDemote.cb.disabled = dis || Number((state.data.config || {}).ifc_auto) === 1;
			Object.keys(presetBtns).forEach(function(k) { presetBtns[k].disabled = dis; });
			Object.keys(dPresetBtns).forEach(function(k) { dPresetBtns[k].disabled = dis; });
		}

		function saveConfigObj(c) {
			if (state.saving) return;
			state.saving = true;
			state.saveSeq++;
			setControlsDisabled(true);
			callSetSqmConfig(
				Number(c.enabled) ? 1 : 0, c.preset || currentPreset || 'balanced',
				Number(c.ul_kbps) || 0, Number(c.dl_kbps) || 0,
				Number(c.bulk_pct_idle) || 95, Number(c.bulk_pct_game) || 60,
				Number(c.bt_pct_idle) || 70, Number(c.bt_pct_game) || 25,
				Number(c.bucket_kib) || 128, Number(c.auto_demote) ? 1 : 0,
				Number(c.auto_demote_sec) || 3, Number(c.game_hold_ms) || 3000,
				Number(c.wred) ? 1 : 0, Number(c.rtt_probe) ? 1 : 0,
				String(c.rtt_target || '223.5.5.5').trim(), Number(c.rtt_thresh_ms) || 15,
				0, String(c.wan_if || '').trim(), Number(c.ifc_auto) === 1 ? 1 : 0,
				Number(c.preserve_ecn) === 1 ? 1 : 0
			).then(function(res) {
				if (!res || !res.ok) {
					ui.addNotification(null, E('p', {}, _('Failed to apply SQM policy: %s').format((res && res.error) || _('unknown error'))), 'danger');
					if (state.data && state.data.config) fillForm(state.data.config);
				} else {
					state.saving = false;
					closeDrawer();
					return callSqmStatus().then(updateView);
				}
			}).catch(function(err) {
				ui.addNotification(null, E('p', {}, String(err)), 'danger');
				if (state.data && state.data.config) fillForm(state.data.config);
			}).finally(function() {
				state.saving = false;
				setControlsDisabled(false);
				updateDirtyIndicator();
			});
		}

		function saveDrawer() {
			var inputs = drawer.querySelectorAll('input[type="number"]');
			for (var index = 0; index < inputs.length; index++) {
				inputs[index].required = true;
				if (!inputs[index].reportValidity()) return;
			}
			saveConfigObj(readDrawerConfig());
		}

		function modeLabel(m) {
			if (m === 'game') return [_('Game Protect'), 'pri'];
			if (m === 'congestion') return [_('Congestion'), 'warn'];
			if (m === 'rtt') return [_('RTT Protect'), 'err'];
			return [_('Idle'), 'ok'];
		}

		function reasonLabel(r) {
			var map = {
				init: _('Initialized'), idle_recover: _('Idle Recovery'),
				game_active: _('Game Flow Active'), high_load: _('High Load'),
				rtt_spike: _('RTT Spike'), disabled: _('Disabled'),
			};
			return map[r] || r || _('None');
		}

		function updateView(resp) {
			if (!resp) return;
			state.data = resp;
			var st = resp.status || {}, sqm = st.sqm || {}, cfg = resp.config || {};
			var ifcConfigured = Number(cfg.ifc_auto) === 1;
			ifcRow.style.display = sqm.ifc_auto_supported || ifcConfigured ? '' : 'none';
			ecnRow.style.display = resp.preserve_ecn != null || Number(cfg.preserve_ecn) === 1 ? '' : 'none';
			if (!drawer.classList.contains('open') && !state.saving) fillForm(cfg);
			else if (!state.saving) syncTopPresetButtons(cfg.preset || 'balanced');

			var active = !!(st.running && sqm.active);
			var pending = active && (sqm.meter_pending || sqm.active_gen !== sqm.config_gen);
			observer.textContent = observerText(resp.ifc_observer, ifcConfigured && Number(cfg.enabled) === 1, pending);
			observer.style.display = observer.textContent ? '' : 'none';
			var hardwareWred = active && sqm.wred && sqm.wred[sqm.wan_bank];
			var wredLabel = !active || hardwareWred == null ? '—' : hardwareWred ? _('ON') : _('OFF');
			statusBadge.className = 'ns-badge ' + (active ? 'ok' : '');
			statusBadge.textContent = pending ? _('Meter update pending') : active ? _('Running') : _('Stopped');
			if (pending) statusBadge.className = 'ns-badge warn';
			var ml = modeLabel(sqm.mode_name || 'idle');
			modeBadge.className = 'ns-badge ' + (active ? ml[1] : '');
			modeBadge.textContent = ml[0];

			var presetNames = { gaming: _('Gaming'), balanced: _('Balanced'), speed: _('Max Speed') };
			var limits = runtimeLimits(sqm, cfg, active, pending);
			sumText.textContent = '↓' + (limits.dl ? fmtRate(limits.dl) : '—') +
				' / ↑' + (limits.ul ? fmtRate(limits.ul) : '—') +
				' · SP2+WRR6 · WRED ' + wredLabel +
				' · ' + _('Preset') + ': ' + (presetNames[cfg.preset] || cfg.preset || _('Balanced')) +
				' · ' + bucketSummary(sqm, limits.bucket, active, pending) +
				(active && !pending ? ' · ' + (resp.wan_device || cfg.wan_if || 'WAN') + ' QDMA' + sqm.wan_bank + ' CH' + sqm.wan_chan : '');

			var enCfg = Number(cfg.enabled) === 1, wredCfg = Number(cfg.wred) !== 0;
			var demCfg = Number(cfg.auto_demote) !== 0, rttCfg = Number(cfg.rtt_probe) === 1;
			fcEngine.cb.checked = enCfg; fcEngine.el.classList.toggle('off', !enCfg);
			fcEngine.sub.textContent = active ? _('Running') : (enCfg ? _('Starting...') : _('Stopped'));
			fcWred.cb.checked = wredCfg; fcWred.el.classList.toggle('off', !wredCfg);
			fcWred.sub.textContent = _('Hardware WRED') + ' · ' + wredLabel;
			fcDemote.cb.checked = demCfg; fcDemote.el.classList.toggle('off', !demCfg);
			fcDemote.cb.disabled = state.saving || ifcConfigured;
			fcDemote.sub.textContent = ifcConfigured ? _('Persistent IFC scheduling') :
				demCfg ? (_('Flow age ≥ %ds').format(Number(cfg.auto_demote_sec) || 3)) : _('Disabled');
			fcRtt.cb.checked = rttCfg; fcRtt.el.classList.toggle('off', !rttCfg);
			fcRtt.sub.textContent = rttCfg ? ((cfg.rtt_target || '223.5.5.5') + (sqm.rtt_ms ? (' · ' + sqm.rtt_ms + ' ms') : '')) : _('Disabled');
			fcTune.sub.textContent = '↓' + fmtRate(cfg.dl_kbps) + ' / ↑' + fmtRate(cfg.ul_kbps);

			// Compute metrics + history
			var dlMax = Math.max(10, limits.dl / 1000);
			var rxM = (Number(sqm.wan_rx_kbps) || 0) / 1000;
			var txM = (Number(sqm.wan_tx_kbps) || 0) / 1000;
			var capM = (Number(sqm.qdma0_bulk_kbps) || 0) / 1000;
			var btM = (Number(sqm.qdma0_bt_kbps) || 0) / 1000;
			var idleCapM = limits.idleBulk, idleBtM = limits.idleBt;
			var supPct = (active && idleCapM > 0 && capM > 0) ? clamp((1 - capM / idleCapM) * 100, 0, 100) : 0;
			var supLabel = active && idleCapM && capM ? Math.round(supPct) + '%' : '—';

			if (!pending) appendHistory(state.h, performance.now(), rxM, txM, capM, supPct);
			state.axisMbps = rateAxis(limits, state.h);

			// KPI 1: Engine + Gauge
			var throttling = active && supPct > 2;
			stEng.innerHTML = pending ? _('Meter update pending') : throttling ? '<b style="color:var(--warn)">● ' + _('Throttling') + '</b>' :
				(active ? '<b>● ' + _('Normal') + '</b>' : '<span style="color:var(--muted)">● ' + _('Stopped') + '</span>');
			vEng.textContent = pending ? '—' : !active ? _('Stopped') : (throttling ? ml[0] : (rxM > 1 ? _('Idle Full Speed') : _('Standby')));
			sEng.textContent = 'SP2+WRR6 · WRED ' + wredLabel + ' · ' + _('Suppression') + ' ' + supLabel;
			var GL = Math.PI * 50;
			gArc.setAttribute('stroke-dasharray', (GL * supPct / 100).toFixed(1) + ' 200');
			gTx.textContent = _('Suppress') + ' ' + supLabel;

			// KPI 2: WAN RX
			stRx.textContent = _('Util') + ' ' + (limits.util == null ? '—' : limits.util + '%');
			vRx.innerHTML = rxM.toFixed(1) + '<small>Mbps ↓</small>';
			sRx.textContent = _('60s Peak') + ' ' + amax(state.h.rx).toFixed(1) + ' · ' + _('Line') + ' ' + (limits.dl ? fmtRate(limits.dl) : '—');
			drawSpark(scRx, state.h.rx, 'pri', 10);

			// KPI 3: WAN TX / Game
			stTx.textContent = _('Game flows') + ' ' + (sqm.game_flows || 0);
			vTx.innerHTML = txM.toFixed(1) + '<small>Mbps ↑</small>';
			sTx.textContent = _('Demoted') + ' ' + fmtN(sqm.auto_demoted) + ' · ' + _('Rev Sync') + ' ' + fmtN(sqm.foe_rev_sync);
			drawSpark(scTx, state.h.tx, 'teal', 2);

			// KPI 4: Dynamic Bulk Cap
			stCap.textContent = 'FOE ' + fmtN(sqm.foe_rewrite_ok) + (sqm.meter_prog_fail ? ' · ' + _('Meter errors') + ' ' + fmtN(sqm.meter_prog_fail) : '');
			vCap.innerHTML = active && idleCapM && capM ? capM.toFixed(1) + '<small>/ ' + idleCapM.toFixed(1) + ' Mbps</small>' : '—';
			sCap.textContent = 'BT ' + (active && idleBtM && btM ? btM.toFixed(1) + ' / ' + idleBtM.toFixed(1) : '—') + ' · WED ' + fmtN(sqm.wed_qid_skipped);
			drawSpark(scCap, state.h.cap, 'warn', dlMax);

			// Queue hardware counters for animated Canvas lanes
			state.queues = active && !pending ? queueSample(sqm, performance.now(), state.queues) : null;
			queueNote.textContent = queueScope(state.queues);
			for (var q = 0; q < 8; q++)
				state.qFlows[q] = active && sqm.class_flows ? sqm.class_flows[q] : 0;

			// Chart B + Legend
			chBNote.textContent = _('Y-axis maximum %d Mbps').format(state.axisMbps);
			drawDualChart();
			legB.innerHTML =
				'<span><i style="background:var(--pri)"></i>' + _('WAN Download') + '<b>' + rxM.toFixed(1) + 'M</b></span>' +
				'<span><i style="background:var(--teal)"></i>' + _('WAN Upload') + '<b>' + txM.toFixed(1) + 'M</b></span>' +
				'<span><i style="background:var(--warn)"></i>' + _('Bulk Cap') + '<b>' + (active && !pending && capM ? capM.toFixed(1) + 'M' : '—') + '</b></span>' +
				'<span><i style="background:var(--pur)"></i>' + _('Suppression') + '<b>' + supLabel + '</b></span>';

			// Bullet charts
			var ulCapM = (Number(sqm.ul_bulk_kbps) || 0) / 1000;
			bulletsBox.innerHTML = '';
			meterLimits(sqm, active, pending).forEach(function(item) {
				var width = item.pct == null ? 0 : clamp(item.pct, 0, 100);
				bulletsBox.appendChild(E('div', { 'class': 'ns-bl' }, [
					E('div', { 'class': 'ns-bh' }, [
						E('span', {}, item.name), E('em', {}, item.label),
					]),
					E('div', { 'class': 'ns-bt' }, [
						E('b', { 'style': 'width:' + width.toFixed(1) + '%;background:var(--' + item.color + ')' }),
					]),
				]));
			});

			// Rate Adjustment Event Stream
			var adjCnt = Number(sqm.adjust_count) || 0, reason = sqm.reason_name || 'none';
			if (!pending && reason !== 'none' && (adjCnt !== state.lastAdjustCount || reason !== state.lastReason)) {
				state.lastAdjustCount = adjCnt; state.lastReason = reason;
				var col = reason === 'game_active' ? 'pri' : (reason === 'high_load' ? 'warn' : (reason === 'rtt_spike' ? 'err' : 'ok'));
				state.events.unshift({
					ts: nowStamp(),
					c: col,
					m: reasonLabel(reason) + ' · ↓@bulk ' + capM.toFixed(1) + 'M / ↓@bt ' + btM.toFixed(1) + 'M · ↑@bulk ' + ulCapM.toFixed(1) + 'M (WAN ↓' + rxM.toFixed(1) + 'M ↑' + txM.toFixed(1) + 'M)',
				});
				if (state.events.length > 16) state.events.length = 16;
				adjBox.innerHTML = '';
				state.events.forEach(function(ev) {
					adjBox.appendChild(E('div', { 'class': 'ns-ev' }, [
						E('span', { 'class': 't' }, ev.ts),
						E('span', { 'style': 'color:var(--' + ev.c + ')' }, ev.m),
					]));
				});
			}
		}

		updateView(state.data);

		var lastTs = 0;
		function anim(ts) {
			if (!root.isConnected) return;
			var dt = Math.min(0.1, lastTs ? (ts - lastTs) / 1000 : 0.016);
			lastTs = ts;
			drawLanes(dt);
			requestAnimationFrame(anim);
		}
		requestAnimationFrame(anim);

		poll.add(function() {
			if (state.paused || state.saving) return;
			var seq = state.saveSeq;
			return callSqmStatus().then(function(resp) {
				if (state.saving || seq !== state.saveSeq) return;
				updateView(resp);
			}).catch(function() {});
		}, 2);

		return root;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null,
});
