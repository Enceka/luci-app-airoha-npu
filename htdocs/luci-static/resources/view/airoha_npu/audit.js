'use strict';
'require view';
'require poll';
'require rpc';
'require ui';

var callSnapshot = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'getAuditSnapshot',
});
var callConfig = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'setAuditConfig',
	params: [
		'enabled',
		'dpi_mode',
		'port_scan_thresh',
		'fanout_thresh',
		'flow_flood_thresh',
		'max_sample_pkts',
	],
});
var callRules = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'setAuditRules',
	params: ['rules'],
});

var css = [
	'.na-root{--na-bg:var(--surface-color,var(--background-color-high,#fff));--na-sub:var(--surface-muted,var(--background-color-medium,#f5f7fa));--na-fg:var(--text-color-highest,#172033);--na-muted:var(--text-color-medium,#64748b);--na-border:var(--border-color,#d8dee9);--na-primary:var(--primary-color-high,#2563eb);display:flex;flex-direction:column;gap:14px;color:var(--na-fg)}',
	'.na-root *{box-sizing:border-box}.na-card{background:var(--na-bg);border:1px solid var(--na-border);border-radius:12px;padding:16px;min-width:0;box-shadow:0 6px 22px rgba(15,23,42,.04)}.na-title{font-size:15px;font-weight:700;margin:0}.na-subtitle,.na-muted,.na-connection{font-size:11px;color:var(--na-muted)}.na-subtitle{margin:4px 0 0}.na-toolbar,.na-header,.na-header-main,.na-toolbar-group{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.na-toolbar,.na-header{justify-content:space-between}.na-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}',
	'.na-controls{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;align-items:end;margin-top:15px}.na-field{display:flex;flex-direction:column;gap:5px;font-size:11px;color:var(--na-muted);min-width:0}.na-field input,.na-field select,.na-toolbar input,.na-toolbar select{height:32px;min-width:0;margin:0;padding:0 8px;background:var(--na-bg);color:var(--na-fg);border:1px solid var(--na-border);border-radius:6px}.na-field input[type=checkbox]{width:18px;height:18px}.na-btn{height:32px;padding:0 11px;border:1px solid var(--na-border);border-radius:6px;background:var(--na-bg);color:var(--na-fg);cursor:pointer;white-space:nowrap}.na-btn:hover{border-color:var(--na-primary)}.na-btn-primary{background:var(--na-primary);border-color:var(--na-primary);color:#fff}.na-btn:disabled{opacity:.55;cursor:wait}.na-dirty{color:#b45309;font-size:11px;font-weight:600}',
	'.na-status{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#64748b;color:#fff}.na-status:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}.na-status.na-ok{background:#15803d}.na-status.na-warn{background:#b45309}.na-status.na-err{background:#b91c1c}',
	'.na-pipeline{overflow:hidden;border:1px solid var(--na-border);border-radius:10px;background:linear-gradient(135deg,rgba(37,99,235,.04),rgba(124,58,237,.04))}.na-pipeline svg,.na-chart svg{display:block;width:100%;height:auto}.na-flow{stroke:#2563eb;stroke-width:2;fill:none;opacity:.35}.na-flow-active{opacity:1;stroke-dasharray:8 7;animation:na-flow 1.1s linear infinite}@keyframes na-flow{to{stroke-dashoffset:-30}}.na-pipeline-label{font-size:11px;font-weight:700;fill:var(--na-fg)}.na-pipeline-value{font-size:12px;font-weight:700;fill:#2563eb}.na-pipeline-meta{font-size:9px;fill:var(--na-muted)}.na-svg-pill{font-size:9px;font-weight:700}.na-core-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.na-core{padding:12px;border:1px solid var(--na-border);border-radius:9px;background:var(--na-sub)}.na-core h3{margin:0 0 8px;font-size:13px}.na-core-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.na-metric{padding:7px 8px;border-radius:7px;background:var(--na-bg);border:1px solid var(--na-border)}.na-metric-label{display:block;color:var(--na-muted);font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.na-metric-value{display:block;font-size:15px;font-weight:700;margin-top:2px}.na-pulse{display:inline-block;width:8px;height:8px;margin-right:5px;border-radius:50%;background:#94a3b8;vertical-align:1px}.na-pulse.na-running{background:#16a34a;box-shadow:0 0 0 0 rgba(22,163,74,.6);animation:na-pulse 1.6s infinite}@keyframes na-pulse{70%{box-shadow:0 0 0 7px rgba(22,163,74,0)}}',
	'.na-chart{min-height:250px}.na-chart-head{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;justify-content:space-between;margin-bottom:8px}.na-kpis,.na-legend,.na-tags,.na-filter-bar{display:flex;flex-wrap:wrap;gap:6px}.na-kpi{display:inline-flex;gap:5px;align-items:baseline;padding:5px 8px;background:var(--na-sub);border:1px solid var(--na-border);border-radius:7px;font-size:11px}.na-kpi strong{font-size:14px}.na-legend-item{display:inline-flex;align-items:center;gap:5px;border:1px solid transparent;border-radius:6px;padding:3px 5px;background:transparent;color:var(--na-fg);font-size:11px;cursor:pointer}.na-legend-item:hover,.na-legend-item.na-selected{border-color:var(--na-border);background:var(--na-sub)}.na-swatch{width:8px;height:8px;border-radius:50%;display:inline-block}.na-chart-text{font-size:10px;fill:var(--na-muted)}.na-chart-grid{stroke:var(--na-border);stroke-dasharray:3 5;stroke-width:1}.na-chart-area{fill:url(#na-area-gradient);opacity:.55}.na-chart-line{fill:none;stroke:#2563eb;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.na-chart-line.secondary{stroke:#7c3aed;stroke-width:2}.na-chart-line.tertiary{stroke:#0d9488;stroke-width:2}.na-empty{padding:22px;text-align:center;color:var(--na-muted);font-size:12px}.na-donut-wrap{display:grid;grid-template-columns:minmax(180px,1fr) minmax(140px,1fr);align-items:center;gap:8px}.na-donut svg{display:block;width:100%;height:auto}.na-donut-center{font-size:20px;font-weight:700;fill:var(--na-fg)}.na-donut-caption{font-size:9px;fill:var(--na-muted)}',
	'.na-bar-list{display:flex;flex-direction:column;gap:9px}.na-bar-row{display:grid;grid-template-columns:minmax(90px,1fr) minmax(100px,2fr) auto;gap:8px;align-items:center;padding:4px;border-radius:6px;cursor:pointer}.na-bar-row:hover{background:var(--na-sub)}.na-bar-host{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.na-bar-track{height:8px;border-radius:99px;background:var(--na-border);overflow:hidden}.na-bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#2563eb,#7c3aed)}.na-bar-count{font-size:11px;color:var(--na-muted)}.na-client-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.na-client{border:1px solid var(--na-border);border-radius:9px;padding:11px;background:var(--na-sub);cursor:pointer;transition:transform .15s,border-color .15s}.na-client:hover{transform:translateY(-2px);border-color:var(--na-primary)}.na-client.na-selected{border-color:var(--na-primary);box-shadow:0 0 0 2px rgba(37,99,235,.15)}.na-client-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.na-client-ip{font-weight:700;font-size:13px}.na-client-body{display:flex;gap:10px;align-items:center;margin-top:9px}.na-gauge{width:62px;height:62px;flex:0 0 62px}.na-gauge-track{stroke:var(--na-border);stroke-width:7;fill:none}.na-gauge-value{stroke-width:7;fill:none;stroke-linecap:round;transform:rotate(-90deg);transform-origin:50% 50%}.na-gauge-text{font-size:14px;font-weight:700;fill:var(--na-fg);text-anchor:middle;dominant-baseline:middle}.na-client-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;flex:1}.na-stat{font-size:10px;color:var(--na-muted)}.na-stat strong{display:block;color:var(--na-fg);font-size:13px}.na-tag{display:inline-flex;padding:3px 6px;border-radius:999px;background:rgba(217,119,6,.14);color:#b45309;font-size:10px;font-weight:700}.na-tag.red{background:rgba(220,38,38,.14);color:#b91c1c}.na-filter-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 8px;background:rgba(37,99,235,.12);color:var(--na-primary);font-size:11px}.na-filter-chip button{border:0;background:transparent;color:inherit;cursor:pointer;font-weight:700;padding:0}',
	'.na-table{overflow:auto;border:1px solid var(--na-border);border-radius:8px}.na-table table{width:100%;border-collapse:collapse;min-width:760px;font-size:12px;margin:0;background:var(--na-bg);color:var(--na-fg)}.na-table th,.na-table td{text-align:left;padding:8px;border-bottom:1px solid var(--na-border);white-space:nowrap}.na-table th{background:var(--na-sub);color:var(--na-muted);font-weight:600}.na-table tr:last-child td{border-bottom:0}.na-table .na-host{white-space:normal;overflow-wrap:anywhere;min-width:160px}.na-badge{display:inline-block;padding:3px 7px;border-radius:999px;font-size:10px;font-weight:700;background:#64748b;color:#fff}.na-badge.ok{background:#15803d}.na-badge.warn{background:#b45309}.na-badge.err{background:#b91c1c}.na-badge.quic{background:#7c3aed}.na-rule-row input,.na-rule-row select{height:29px;margin:0}.na-rule-row td{vertical-align:middle}.na-notice{padding:18px;border-left:4px solid var(--na-primary);background:var(--na-sub);border-radius:8px}.na-alert-title{font-size:13px;margin:0 0 8px}',
	'@media(max-width:1100px){.na-controls{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:800px){.na-grid{grid-template-columns:1fr}.na-core-grid{grid-template-columns:1fr 1fr}.na-donut-wrap{grid-template-columns:1fr}}@media(max-width:560px){.na-controls,.na-core-grid{grid-template-columns:1fr}.na-card{padding:12px}.na-header-main{align-items:flex-start;flex-direction:column;gap:5px}}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}}:root[data-argon-mode="dark"] .na-root,[data-darkmode="true"] .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}',
	'.na-core-live{animation:na-core-live 1.6s ease-in-out infinite}@keyframes na-core-live{50%{opacity:.4}}.na-pipeline{overflow:auto}.na-pipeline svg{min-width:760px}.na-card{border-radius:8px}.na-root .na-table tr,.na-root .na-table td{background:transparent;color:inherit}.na-bar-fill{display:block}.na-donut svg{max-height:180px}.na-alert-title{margin-top:12px}.na-bar-row:focus-visible,.na-client:focus-visible{outline:2px solid var(--na-primary)}@media(prefers-reduced-motion:reduce){.na-flow-active,.na-core-live{animation:none}.na-client{transition:none}}',
	'.na-root,.na-grid>*{min-width:0}.na-root .na-table{max-width:100%}.na-root .na-table table{width:100%}.na-bar-row{width:100%;text-align:left;background:transparent;color:var(--na-fg);border:0}.na-bar-row[aria-pressed="true"]{background:var(--na-sub)}.na-toolbar-group,.na-toolbar-group input{max-width:100%}@media(max-width:560px){.na-bar-row{grid-template-columns:minmax(0,1fr) minmax(24px,1fr) auto}}',
].join('');

var state = {
	data: {},
	root: null,
	configDirty: false,
	rulesDirty: false,
	configRevision: 0,
	rulesRevision: 0,
	filter: '',
	protocol: 'ALL',
	client: '',
	domain: '',
	clientTable: false,
	history: [],
	counters: {},
	initializedCounters: false,
	lastTime: 0,
	uptime: 0,
	running: false,
	pending: null,
	ruleSignature: null,
};

function el(tag, attrs, children) {
	attrs = Object.assign({}, attrs);
	['checked', 'selected'].forEach(function (attribute) {
		if (attrs[attribute] === false) delete attrs[attribute];
	});
	return E(
		tag,
		attrs,
		children == null
			? []
			: [].concat(children).map(function (child) {
					return typeof child === 'string'
						? document.createTextNode(child)
						: child;
				}),
	);
}
function svgEl(tag, attrs, children) {
	var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
	Object.keys(attrs || {}).forEach(function (key) {
		if (attrs[key] != null) node.setAttribute(key, text(attrs[key]));
	});
	(children || []).forEach(function (child) {
		node.appendChild(
			typeof child === 'string' ? document.createTextNode(child) : child,
		);
	});
	return node;
}
function svgText(value, attrs) {
	return svgEl('text', attrs, [text(value)]);
}
function text(value) {
	return value === undefined || value === null ? '' : String(value);
}
function n(value) {
	var result = Number(value);
	return isFinite(result) ? result : 0;
}
function num(value) {
	return n(value).toLocaleString();
}
function fixed(value, digits) {
	return n(value).toFixed(digits === undefined ? 1 : digits);
}
function clamp(value, min, max) {
	return Math.max(min, Math.min(max, n(value)));
}
function find(id) {
	return state.root && state.root.querySelector('#' + id);
}
function clear(node) {
	while (node && node.firstChild) node.removeChild(node.firstChild);
}
function setText(id, value) {
	var node = find(id);
	if (node) node.textContent = text(value);
}
function cell(value, cls) {
	return el('td', cls ? { class: cls } : {}, text(value));
}
function badge(value, cls) {
	return el('span', { class: 'na-badge ' + (cls || '') }, text(value));
}
function notify(message, type) {
	ui.addNotification(null, el('p', {}, message), type || 'info');
}
function configEdited() {
	state.configDirty = true;
	state.configRevision++;
	setText('na-config-state', _('Unsaved changes'));
}
function rulesEdited() {
	state.rulesDirty = true;
	state.rulesRevision++;
	setText('na-rules-state', _('Unsaved changes'));
}
function deltaCounter(name, current) {
	if (current === null || current === undefined) return 0;
	current = n(current) >>> 0;
	if (!state.initializedCounters || state.counters[name] === undefined) {
		state.counters[name] = current;
		return 0;
	}
	var delta = (current - state.counters[name]) >>> 0;
	state.counters[name] = current;
	return delta;
}
function stats(data) {
	return data.stats || {};
}
function recordSample(data) {
	var values = stats(data);
	var now = Date.now();
	var uptime = n(values.uptime_ms);
	var reset = data.running !== state.running || uptime < state.uptime;
	if (reset) {
		state.counters = {};
		state.initializedCounters = false;
	}
	var elapsed = state.lastTime ? (now - state.lastTime) / 1000 : 0;
	if (!reset && elapsed < 0.5 && state.initializedCounters) return;
	var bytes = 0;
	['gdm_rx_bytes', 'gdm_tx_bytes'].forEach(function (key) {
		var counters = values[key];
		if (!Array.isArray(counters)) counters = counters == null ? [] : [counters];
		counters.forEach(function (counter, index) {
			bytes += deltaCounter(key + index, counter);
		});
	});
	var rx = deltaCounter('rx16_pkts', values.rx16_pkts);
	var dpiPackets = deltaCounter('rx16_crsn_dpi', values.rx16_crsn_dpi);
	var dpi = deltaCounter('dpi_clears_ok', values.dpi_clears_ok);
	var scans = deltaCounter('core4_scans', (data.hdr || {}).core4_scans);
	var divisor = elapsed > 0 && data.running === true ? elapsed : Infinity;
	state.history.push({
		throughput: (bytes * 8) / 1000000 / divisor,
		rx16Rate: rx / divisor,
		dpiPacketRate: dpiPackets / divisor,
		dpiRate: dpi / divisor,
		scanRate: scans / divisor,
		foeBound: n(values.foe_bound_total),
		time: now,
	});
	if (state.history.length > 60) state.history.shift();
	state.history = state.history.filter(function (sample) {
		return now - sample.time <= 120000;
	});
	state.initializedCounters = true;
	state.lastTime = now;
	state.uptime = uptime;
	state.running = data.running;
}
function statusCode(data) {
	return data.available !== true ? 0 : data.running === true ? 2 : 3;
}
function statusBadge(value) {
	value = n(value);
	return el(
		'span',
		{
			class:
				'na-status ' +
				(value === 2 ? 'na-ok' : value === 3 ? 'na-warn' : 'na-err'),
		},
		value === 2 ? _('RUNNING') : value === 3 ? _('STOPPED') : _('UNAVAILABLE'),
	);
}
function protocolLabel(value) {
	return (
		{
			TLS_SNI: _('TLS SNI'),
			QUIC_SNI: _('QUIC SNI'),
			QUIC_INIT: _('QUIC Initial'),
			HTTP_HOST: _('HTTP Host'),
			DNS_QUERY: _('DNS'),
			SAMPLE: _('Packet sample'),
			NONE: _('Not decoded'),
		}[value] || _('Unknown')
	);
}
function protocolClass(value) {
	return value === 'QUIC_SNI' || value === 'QUIC_INIT' ? 'quic' : '';
}
function table(headers, rows) {
	if (!rows.length)
		rows = [
			el('tr', {}, [
				el(
					'td',
					{ colspan: headers.length, class: 'na-empty' },
					_('No matching records'),
				),
			]),
		];
	return el('div', { class: 'na-table' }, [
		el('table', {}, [
			el('thead', {}, [
				el(
					'tr',
					{},
					headers.map(function (header) {
						return el('th', {}, header);
					}),
				),
			]),
			el('tbody', {}, rows),
		]),
	]);
}
function option(value, label, selected) {
	return el('option', { value: value, selected: selected }, label);
}
function controlInput(id, label, value, range) {
	return el('label', { class: 'na-field' }, [
		label,
		el('input', {
			id: id,
			type: 'number',
			value: text(value),
			min: range[0],
			max: range[1],
			step: 1,
			required: true,
			input: configEdited,
			change: configEdited,
		}),
	]);
}
function readConfig() {
	return {
		enabled: find('na-enabled').checked ? 1 : 0,
		dpi_mode: n(find('na-dpi').value),
		port_scan_thresh: n(find('na-port').value),
		fanout_thresh: n(find('na-fanout').value),
		flow_flood_thresh: n(find('na-flood').value),
		max_sample_pkts: n(find('na-samples').value),
	};
}
function updateControls(config) {
	if (state.configDirty) return;
	var controls = state.root && state.root.querySelector('.na-controls');
	if (controls && controls.contains(document.activeElement)) return;
	config = config || {};
	var enabled = find('na-enabled');
	if (enabled) enabled.checked = n(config.enabled) === 1;
	[
		['na-dpi', config.dpi_mode],
		['na-port', config.port_scan_thresh],
		['na-fanout', config.fanout_thresh],
		['na-flood', config.flow_flood_thresh],
		['na-samples', config.max_sample_pkts],
	].forEach(function (pair) {
		var node = find(pair[0]);
		if (node && pair[1] !== undefined) node.value = pair[1];
	});
}
function renderStatus(data) {
	var node = find('na-status');
	if (node) {
		clear(node);
		node.appendChild(statusBadge(statusCode(data)));
	}
	var button = find('na-toggle');
	if (button) {
		button.textContent =
			data.running === true ? _('Stop Auditor') : _('Start Auditor');
		button.classList.toggle('na-btn-primary', data.running !== true);
	}
	setText(
		'na-connection',
		data.running === true ? _('Live · 2s') : _('Waiting for auditor'),
	);
}

function renderPipeline(data) {
	var node = find('na-pipeline');
	if (!node) return;
	var scroll = node.scrollLeft;
	clear(node);
	var values = stats(data),
		header = data.hdr || {},
		core6 = data.core6 || {},
		running = data.running === true;
	var latest = state.history[state.history.length - 1] || {
		throughput: 0,
		dpiPacketRate: 0,
		scanRate: 0,
	};
	var decoded =
		n(values.l7_tls) + n(values.l7_http) + n(values.l7_quic) + n(values.l7_dns);
	var highestRisk = (data.clients || []).reduce(function (maximum, client) {
		return Math.max(maximum, n(client.risk_score));
	}, 0);
	var svg = svgEl('svg', {
		viewBox: '0 0 920 308',
		role: 'img',
		'aria-label': _('Real-time hardware pipeline'),
	});
	var blocks = [
		[
			16,
			_('GDM1–4 Hardware Ports'),
			_('Throughput: %s Mbps').format(fixed(latest.throughput)),
			_('Unsigned 32-bit byte delta'),
		],
		[
			244,
			_('PPE Hardware Flow Table'),
			_('Bound flows: %s').format(num(values.foe_bound_total)),
			_('IPv4 %s · IPv6 %s').format(
				num(values.foe_v4_bound),
				num(values.foe_v6_bound),
			),
		],
		[
			472,
			_('PCE Bypass Copy · CRSN 0x1b'),
			_('Sampling: %s pkt/s').format(fixed(latest.dpiPacketRate)),
			_('DPI auto-cleared: %s').format(num(values.dpi_clears_ok)),
		],
		[700, _('QDMA0/1 RX16 Exclusive Ring'), _('0 ARM IRQ'), ''],
	];
	blocks.forEach(function (block) {
		svg.appendChild(
			svgEl('rect', {
				x: block[0],
				y: 16,
				width: 204,
				height: 115,
				rx: 9,
				fill: 'var(--na-bg)',
				stroke: 'var(--na-border)',
			}),
		);
		svg.appendChild(
			svgText(block[1], {
				x: block[0] + 10,
				y: 39,
				class: 'na-pipeline-label',
			}),
		);
		if (block[0] === 700)
			svg.appendChild(
				svgEl('rect', {
					x: 710,
					y: 48,
					width: 112,
					height: 20,
					rx: 10,
					fill: '#15803d',
				}),
			);
		svg.appendChild(
			svgText(block[2], {
				x: block[0] + 10,
				y: 64,
				class: block[0] === 700 ? 'na-svg-pill' : 'na-pipeline-value',
				fill: block[0] === 700 ? '#fff' : undefined,
				'text-anchor': block[0] === 700 ? 'middle' : undefined,
				...(block[0] === 700 ? { x: 766, y: 61 } : {}),
			}),
		);
		svg.appendChild(
			svgText(block[3], { x: block[0] + 10, y: 83, class: 'na-pipeline-meta' }),
		);
	});
	for (var index = 0; index < blocks.length - 1; index++)
		svg.appendChild(
			svgEl('path', {
				d: 'M ' + (blocks[index][0] + 204) + ' 72 H ' + blocks[index + 1][0],
				class: 'na-flow ' + (running ? 'na-flow-active' : ''),
			}),
		);
	var marked = n(values.foe_dpi_marked);
	svg.appendChild(
		svgEl('rect', {
			x: 482,
			y: 93,
			width: 184,
			height: 24,
			rx: 12,
			fill: marked ? '#b45309' : '#15803d',
		}),
	);
	svg.appendChild(
		svgText(_('Residual marks: %s').format(num(marked)), {
			x: 574,
			y: 109,
			'text-anchor': 'middle',
			class: 'na-svg-pill',
			fill: '#fff',
		}),
	);
	[256, 128].forEach(function (size, ring) {
		var used =
			(((n(values['rx16_q' + ring + '_dma']) -
				n(values['rx16_q' + ring + '_cpu'])) %
				size) +
				size) %
			size;
		var top = 83 + ring * 25;
		svg.appendChild(
			svgText(_('QDMA %s · %s/%s').format(ring, used, size), {
				x: 710,
				y: top,
				class: 'na-pipeline-meta',
			}),
		);
		svg.appendChild(
			svgEl('rect', {
				x: 710,
				y: top + 4,
				width: 184,
				height: 5,
				rx: 3,
				fill: 'var(--na-border)',
			}),
		);
		svg.appendChild(
			svgEl('rect', {
				x: 710,
				y: top + 4,
				width: (used / size) * 184,
				height: 5,
				rx: 3,
				fill: '#0d9488',
			}),
		);
	});
	var cores = [
		[
			16,
			_('Core 4 · L3/L4 Behavior'),
			header.core4_state,
			[_('FOE scans/s'), _('Active clients'), _('Anomaly alerts')],
			[
				fixed(latest.scanRate),
				num(values.active_clients),
				num(values.alerts_total),
			],
		],
		[
			322,
			_('Core 5 · L7 + QUIC Decryption'),
			header.core5_state,
			[_('RX16 packets'), _('Decoded L7 flows'), _('Auto-clears')],
			[num(values.rx16_pkts), num(decoded), num(values.dpi_clears_ok)],
		],
		[
			628,
			_('Core 6 · Rules & Risk'),
			core6.state,
			[_('Active rules'), _('Rule hits'), _('Highest risk')],
			[num(core6.rules_active), num(core6.rule_hits_total), num(highestRisk)],
		],
	];
	cores.forEach(function (core) {
		svg.appendChild(
			svgEl('path', {
				d: 'M 802 131 V 153 H ' + (core[0] + 138) + ' V 175',
				class: 'na-flow ' + (running ? 'na-flow-active' : ''),
			}),
		);
		svg.appendChild(
			svgEl('rect', {
				x: core[0],
				y: 175,
				width: 276,
				height: 116,
				rx: 9,
				fill: 'var(--na-bg)',
				stroke: 'var(--na-border)',
			}),
		);
		svg.appendChild(
			svgEl('circle', {
				cx: core[0] + 16,
				cy: 196,
				r: 4,
				fill: n(core[2]) === 2 ? '#16a34a' : '#94a3b8',
				class: n(core[2]) === 2 ? 'na-core-live' : '',
			}),
		);
		svg.appendChild(
			svgText(core[1], { x: core[0] + 28, y: 200, class: 'na-pipeline-label' }),
		);
		core[3].forEach(function (label, metricIndex) {
			svg.appendChild(
				svgText(label, {
					x: core[0] + 14,
					y: 224 + metricIndex * 24,
					class: 'na-pipeline-meta',
				}),
			);
			svg.appendChild(
				svgText(core[4][metricIndex], {
					x: core[0] + 260,
					y: 224 + metricIndex * 24,
					'text-anchor': 'end',
					class: 'na-pipeline-value',
				}),
			);
		});
	});
	node.appendChild(svg);
	node.scrollLeft = scroll;
}

function chartPath(points) {
	if (!points.length) return '';
	var path = 'M ' + points[0][0] + ' ' + points[0][1];
	for (var index = 1; index < points.length; index++) {
		var previous = points[index - 1],
			current = points[index],
			middle = (previous[0] + current[0]) / 2;
		path +=
			' C ' +
			middle +
			' ' +
			previous[1] +
			' ' +
			middle +
			' ' +
			current[1] +
			' ' +
			current[0] +
			' ' +
			current[1];
	}
	return path;
}
function renderCharts() {
	var node = find('na-throughput-chart');
	if (!node) return;
	clear(node);
	var history = state.history;
	if (!history.length) {
		node.appendChild(
			el(
				'div',
				{ class: 'na-empty' },
				_('Collecting the first telemetry sample…'),
			),
		);
		return;
	}
	var width = 720,
		height = 300,
		left = 48,
		right = 48,
		top = 18,
		upperBottom = 166,
		lowerTop = 196,
		lowerBottom = 272,
		plot = width - left - right;
	var latest = history[history.length - 1];
	var max = Math.max(
		1,
		Math.max.apply(
			null,
			history.map(function (item) {
				return item.throughput;
			}),
		),
	);
	var secondary = Math.max(
		1,
		Math.max.apply(
			null,
			history.map(function (item) {
				return Math.max(item.rx16Rate, item.dpiRate);
			}),
		),
	);
	var flowMax = Math.max(
		1,
		Math.max.apply(
			null,
			history.map(function (item) {
				return item.foeBound;
			}),
		),
	);
	function x(index) {
		return (
			left +
			plot * clamp(1 - (latest.time - history[index].time) / 120000, 0, 1)
		);
	}
	function y(value, maximum, start, end) {
		return end - clamp(value / maximum, 0, 1) * (end - start);
	}
	var svg = svgEl('svg', {
		viewBox: '0 0 ' + width + ' ' + height,
		role: 'img',
		'aria-label': _('Real-time throughput and bypass sampling trend'),
	});
	var defs = svgEl('defs', {}),
		gradient = svgEl('linearGradient', {
			id: 'na-area-gradient',
			x1: '0',
			x2: '0',
			y1: '0',
			y2: '1',
		});
	gradient.appendChild(
		svgEl('stop', {
			offset: '0%',
			'stop-color': '#2563eb',
			'stop-opacity': '.42',
		}),
	);
	gradient.appendChild(
		svgEl('stop', {
			offset: '100%',
			'stop-color': '#2563eb',
			'stop-opacity': '.02',
		}),
	);
	defs.appendChild(gradient);
	svg.appendChild(defs);
	[0, 0.25, 0.5, 0.75, 1].forEach(function (ratio) {
		var upperY = y(max * ratio, max, top, upperBottom),
			lowerY = y(secondary * ratio, secondary, lowerTop, lowerBottom);
		svg.appendChild(
			svgEl('line', {
				x1: left,
				y1: upperY,
				x2: width - right,
				y2: upperY,
				class: 'na-chart-grid',
			}),
		);
		svg.appendChild(
			svgEl('line', {
				x1: left,
				y1: lowerY,
				x2: width - right,
				y2: lowerY,
				class: 'na-chart-grid',
			}),
		);
		if (ratio < 1) {
			svg.appendChild(
				svgText(fixed(max * ratio), {
					x: 4,
					y: upperY + 3,
					class: 'na-chart-text',
				}),
			);
			svg.appendChild(
				svgText(fixed(secondary * ratio, 0), {
					x: 4,
					y: lowerY + 3,
					class: 'na-chart-text',
				}),
			);
			svg.appendChild(
				svgText(fixed(flowMax * ratio, 0), {
					x: width - right + 6,
					y: lowerY + 3,
					class: 'na-chart-text',
				}),
			);
		}
	});
	var primary = history.map(function (item, index) {
		return [x(index), y(item.throughput, max, top, upperBottom)];
	});
	svg.appendChild(
		svgEl('path', {
			d:
				chartPath(primary) +
				' L ' +
				x(history.length - 1) +
				' ' +
				upperBottom +
				' L ' +
				x(0) +
				' ' +
				upperBottom +
				' Z',
			class: 'na-chart-area',
		}),
	);
	svg.appendChild(
		svgEl('path', { d: chartPath(primary), class: 'na-chart-line' }),
	);
	[
		['rx16Rate', secondary, '#7c3aed'],
		['dpiRate', secondary, '#0d9488'],
		['foeBound', flowMax, '#d97706'],
	].forEach(function (series) {
		var points = history.map(function (item, index) {
			return [x(index), y(item[series[0]], series[1], lowerTop, lowerBottom)];
		});
		svg.appendChild(
			svgEl('path', {
				d: chartPath(points),
				class: 'na-chart-line',
				style: 'stroke:' + series[2],
			}),
		);
	});
	[
		[0, _('−120s')],
		[0.5, _('−60s')],
		[1, _('Now')],
	].forEach(function (label) {
		svg.appendChild(
			svgText(label[1], {
				x: left + plot * label[0],
				y: height - 7,
				class: 'na-chart-text',
				'text-anchor':
					label[0] === 1 ? 'end' : label[0] === 0 ? 'start' : 'middle',
			}),
		);
	});
	svg.appendChild(
		svgText(_('Mbps'), { x: left, y: 12, class: 'na-chart-text' }),
	);
	svg.appendChild(
		svgText(_('Packets/s'), {
			x: left,
			y: lowerTop - 7,
			class: 'na-chart-text',
		}),
	);
	svg.appendChild(
		svgText(_('Flows'), {
			x: width - right,
			y: lowerTop - 7,
			'text-anchor': 'end',
			class: 'na-chart-text',
		}),
	);
	node.appendChild(svg);
	var kpis = find('na-throughput-kpis'),
		peak = Math.max.apply(
			null,
			history.map(function (item) {
				return item.throughput;
			}),
		);
	if (kpis) {
		clear(kpis);
		kpis.appendChild(
			el('span', { class: 'na-kpi' }, [
				_('Current'),
				el('strong', {}, _('%s Mbps').format(fixed(latest.throughput))),
			]),
		);
		kpis.appendChild(
			el('span', { class: 'na-kpi' }, [
				_('Peak'),
				el('strong', {}, _('%s Mbps').format(fixed(peak))),
			]),
		);
	}
	var legend = find('na-throughput-legend');
	if (legend) {
		clear(legend);
		[
			[
				_('Hardware forwarding throughput'),
				'#2563eb',
				_('%s Mbps').format(fixed(latest.throughput)),
			],
			[
				_('RX16 bypass sampling'),
				'#7c3aed',
				_('%s pkt/s').format(fixed(latest.rx16Rate)),
			],
			[
				_('DPI auto-clear rate'),
				'#0d9488',
				_('%s /s').format(fixed(latest.dpiRate)),
			],
			[_('PPE bound flows'), '#d97706', num(latest.foeBound)],
		].forEach(function (item) {
			legend.appendChild(
				el('span', { class: 'na-legend-item' }, [
					el('span', { class: 'na-swatch', style: 'background:' + item[1] }),
					item[0] + ' ' + item[2],
				]),
			);
		});
	}
}

function protocolCounts(events) {
	var counts = {
		TLS_SNI: 0,
		QUIC_SNI: 0,
		QUIC_INIT: 0,
		HTTP_HOST: 0,
		DNS_QUERY: 0,
	};
	(events || []).forEach(function (event) {
		if (counts[event.l7] !== undefined) counts[event.l7]++;
	});
	return counts;
}
function renderDonut(data) {
	var node = find('na-donut');
	if (!node) return;
	clear(node);
	var counts = protocolCounts(data.events || []),
		total = Object.keys(counts).reduce(function (sum, key) {
			return sum + counts[key];
		}, 0),
		circumference = 2 * Math.PI * 72,
		offset = 0;
	var items = [
		['TLS_SNI', _('TLS SNI'), '#2563eb'],
		['QUIC_SNI', _('QUIC SNI'), '#7c3aed'],
		['QUIC_INIT', _('QUIC Initial'), '#4f46e5'],
		['HTTP_HOST', _('HTTP Host'), '#0d9488'],
		['DNS_QUERY', _('DNS'), '#d97706'],
	];
	var svg = svgEl('svg', {
		viewBox: '0 0 220 220',
		role: 'img',
		'aria-label': _('L7 protocol distribution'),
	});
	svg.appendChild(
		svgEl('circle', {
			cx: 110,
			cy: 110,
			r: 72,
			stroke: 'var(--na-border)',
			'stroke-width': 22,
			fill: 'none',
		}),
	);
	items.forEach(function (item) {
		var length = total ? (counts[item[0]] / total) * circumference : 0;
		if (length) {
			svg.appendChild(
				svgEl('circle', {
					cx: 110,
					cy: 110,
					r: 72,
					fill: 'none',
					stroke: item[2],
					'stroke-width': 22,
					'stroke-dasharray': length + ' ' + (circumference - length),
					'stroke-dashoffset': -offset,
					transform: 'rotate(-90 110 110)',
				}),
			);
			offset += length;
		}
	});
	svg.appendChild(
		svgText(num(total), {
			x: 110,
			y: 106,
			class: 'na-donut-center',
			'text-anchor': 'middle',
		}),
	);
	svg.appendChild(
		svgText(_('decoded events'), {
			x: 110,
			y: 123,
			class: 'na-donut-caption',
			'text-anchor': 'middle',
		}),
	);
	node.appendChild(svg);
	var legend = find('na-protocol-legend');
	if (legend) {
		clear(legend);
		items.forEach(function (item) {
			var button = el(
				'button',
				{
					type: 'button',
					class:
						'na-legend-item ' +
						(state.protocol === item[0] ? 'na-selected' : ''),
				},
				[
					el('span', { class: 'na-swatch', style: 'background:' + item[2] }),
					item[1] + ' ' + num(counts[item[0]]),
				],
			);
			button.addEventListener('click', function () {
				state.protocol = state.protocol === item[0] ? 'ALL' : item[0];
				renderAnalytics(data);
				renderEvents(data);
			});
			legend.appendChild(button);
		});
	}
}
function renderDomains(data) {
	var node = find('na-domains');
	if (!node) return;
	clear(node);
	var aggregate = Object.create(null);
	(data.events || []).forEach(function (event) {
		if (
			!event.host ||
			event.l7 === 'QUIC_INIT' ||
			event.l7 === 'SAMPLE' ||
			event.l7 === 'NONE'
		)
			return;
		var host = text(event.host);
		if (!aggregate[host])
			aggregate[host] = { count: 0, protocols: Object.create(null) };
		aggregate[host].count++;
		aggregate[host].protocols[event.l7] =
			(aggregate[host].protocols[event.l7] || 0) + 1;
	});
	var hosts = Object.keys(aggregate)
		.sort(function (a, b) {
			return aggregate[b].count - aggregate[a].count;
		})
		.slice(0, 8);
	if (!hosts.length) {
		node.appendChild(
			el('div', { class: 'na-empty' }, _('No domains decoded yet')),
		);
		return;
	}
	var maximum = aggregate[hosts[0]].count;
	hosts.forEach(function (host) {
		var protocols = aggregate[host].protocols;
		var dominant = Object.keys(protocols).sort(function (a, b) {
			return protocols[b] - protocols[a];
		})[0];
		var row = el(
			'button',
			{
				type: 'button',
				class: 'na-bar-row',
				title: _('Filter by domain'),
				'aria-pressed': String(state.domain === host),
			},
			[
				el('span', { class: 'na-bar-host' }, host),
				el('span', { class: 'na-bar-track' }, [
					el('span', {
						class: 'na-bar-fill',
						style: 'width:' + (aggregate[host].count * 100) / maximum + '%',
					}),
				]),
				el('span', { class: 'na-bar-count' }, [
					num(aggregate[host].count),
					' ',
					badge(protocolLabel(dominant), protocolClass(dominant)),
				]),
			],
		);
		row.addEventListener('click', function () {
			state.domain = state.domain === host ? '' : host;
			renderAnalytics(data);
			renderEvents(data);
		});
		node.appendChild(row);
	});
}
function renderAnalytics(data) {
	renderCharts();
	renderDonut(data);
	renderDomains(data);
}
function eventMatches(event) {
	var hay = (
		text(event.src_ip) +
		' ' +
		text(event.dst_ip) +
		' ' +
		text(event.host)
	).toLowerCase();
	return (
		(!state.filter || hay.indexOf(state.filter.toLowerCase()) >= 0) &&
		(!state.client || text(event.src_ip) === state.client) &&
		(!state.domain || text(event.host) === state.domain) &&
		(state.protocol === 'ALL' || event.l7 === state.protocol)
	);
}
function renderFilters() {
	var node = find('na-filters');
	if (!node) return;
	clear(node);
	var filters = [];
	if (state.client) filters.push([_('Client'), state.client, 'client']);
	if (state.domain) filters.push([_('Domain'), state.domain, 'domain']);
	if (state.protocol !== 'ALL')
		filters.push([_('Protocol'), protocolLabel(state.protocol), 'protocol']);
	var protocol = find('na-protocol');
	if (protocol) protocol.value = state.protocol;
	filters.forEach(function (item) {
		var chip = el('span', { class: 'na-filter-chip' }, [
			item[0] + ': ' + item[1],
			el('button', { type: 'button', 'aria-label': _('Clear filter') }, '×'),
		]);
		chip.querySelector('button').addEventListener('click', function () {
			state[item[2]] = item[2] === 'protocol' ? 'ALL' : '';
			renderEvents(state.data);
			renderClients(state.data);
			renderAnalytics(state.data);
			renderAlerts(state.data);
		});
		node.appendChild(chip);
	});
}
function renderEvents(data) {
	var node = find('na-events');
	if (!node) return;
	clear(node);
	renderFilters();
	var rows = (data.events || [])
		.filter(eventMatches)
		.sort(function (a, b) {
			return n(b.seq) - n(a.seq);
		})
		.map(function (event) {
			return el('tr', {}, [
				cell(event.seq),
				cell(text(event.src_ip) + ':' + text(event.src_port)),
				cell(text(event.dst_ip) + ':' + text(event.dst_port)),
				el('td', {}, [
					badge(
						event.sni_decrypted
							? _('QUIC SNI · decrypted')
							: protocolLabel(event.l7),
						protocolClass(event.l7),
					),
				]),
				cell(event.host || '—', 'na-host'),
				el('td', {}, [
					badge(
						event.sni_decrypted ? _('Decrypted') : _('Observed'),
						event.sni_decrypted ? 'ok' : '',
					),
					' ',
					badge(
						event.dpi_cleared ? _('DPI cleared') : _('DPI pending'),
						event.dpi_cleared ? 'ok' : 'warn',
					),
				]),
			]);
		});
	node.appendChild(
		table(
			[
				_('Sequence'),
				_('Client'),
				_('Destination'),
				_('Protocol'),
				_('Domain / Host'),
				_('Inspection state'),
			],
			rows,
		),
	);
}
function riskColor(score) {
	return score >= 70 ? '#dc2626' : score >= 30 ? '#d97706' : '#16a34a';
}
function gauge(score) {
	var radius = 24,
		circumference = 2 * Math.PI * radius,
		svg = svgEl('svg', {
			class: 'na-gauge',
			viewBox: '0 0 62 62',
			role: 'img',
			'aria-label': _('Risk score'),
		});
	svg.appendChild(
		svgEl('circle', { cx: 31, cy: 31, r: radius, class: 'na-gauge-track' }),
	);
	svg.appendChild(
		svgEl('circle', {
			cx: 31,
			cy: 31,
			r: radius,
			class: 'na-gauge-value',
			stroke: riskColor(score),
			'stroke-dasharray': circumference,
			'stroke-dashoffset': circumference * (1 - clamp(score, 0, 100) / 100),
		}),
	);
	svg.appendChild(svgText(score, { x: 31, y: 31, class: 'na-gauge-text' }));
	return svg;
}
function renderClients(data) {
	var node = find('na-clients');
	if (!node) return;
	clear(node);
	var clients = (data.clients || []).slice().sort(function (a, b) {
		return (
			n(b.risk_score) - n(a.risk_score) || n(b.active_flows) - n(a.active_flows)
		);
	});
	if (!clients.length) {
		node.appendChild(
			el('div', { class: 'na-empty' }, _('No active LAN clients detected')),
		);
		return;
	}
	function selectClient(ip) {
		state.client = state.client === ip ? '' : ip;
		renderClients(data);
		renderEvents(data);
		renderAlerts(data);
	}
	if (state.clientTable) {
		node.appendChild(
			table(
				[
					_('Client IP'),
					_('Risk score'),
					_('Active flows'),
					_('5s new'),
					_('Unique ports'),
					_('Unique IPs'),
				],
				clients.map(function (client) {
					return el('tr', {}, [
						el('td', {}, [
							el(
								'button',
								{
									class: 'na-btn',
									type: 'button',
									click: function () {
										selectClient(client.ip);
									},
								},
								client.ip,
							),
						]),
						cell(client.risk_score),
						cell(client.active_flows),
						cell(client.new_flows_win),
						cell(client.uniq_dports),
						cell(client.uniq_dips),
					]);
				}),
			),
		);
		return;
	}
	var grid = el('div', { class: 'na-client-grid' });
	clients.forEach(function (client) {
		var score = clamp(client.risk_score, 0, 100),
			tags = [];
		if (n(client.port_scan_hits) > 0) tags.push([_('Port scan'), '']);
		if (n(client.high_fanout_hits) > 0) tags.push([_('High fanout'), '']);
		if (n(client.flow_flood_hits) > 0)
			tags.push([_('Connection flood'), 'red']);
		if (n(client.watch_hits) > 0) tags.push([_('Rule hit'), 'red']);
		var card = el(
			'article',
			{
				class: 'na-client ' + (state.client === client.ip ? 'na-selected' : ''),
			},
			[
				el('div', { class: 'na-client-head' }, [
					el('span', { class: 'na-client-ip' }, client.ip),
					badge(
						_('Risk %s').format(score),
						score >= 70 ? 'err' : score >= 30 ? 'warn' : 'ok',
					),
				]),
				el('div', { class: 'na-client-body' }, [
					gauge(score),
					el('div', { class: 'na-client-stats' }, [
						el('span', { class: 'na-stat' }, [
							_('Active flows'),
							el('strong', {}, num(client.active_flows)),
						]),
						el('span', { class: 'na-stat' }, [
							_('5s new'),
							el('strong', {}, num(client.new_flows_win)),
						]),
						el('span', { class: 'na-stat' }, [
							_('Unique ports'),
							el('strong', {}, num(client.uniq_dports)),
						]),
						el('span', { class: 'na-stat' }, [
							_('Unique IPs'),
							el('strong', {}, num(client.uniq_dips)),
						]),
					]),
				]),
				el(
					'div',
					{ class: 'na-tags' },
					tags.map(function (tag) {
						return el('span', { class: 'na-tag ' + tag[1] }, tag[0]);
					}),
				),
			],
		);
		card.setAttribute('tabindex', '0');
		card.setAttribute('role', 'button');
		card.addEventListener('click', function () {
			selectClient(client.ip);
		});
		card.addEventListener('keydown', function (event) {
			if (event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				selectClient(client.ip);
			}
		});
		grid.appendChild(card);
	});
	node.appendChild(grid);
	renderFilters();
}
function severityLabel(value) {
	return value === 3 ? _('High') : value === 2 ? _('Medium') : _('Low');
}
function alertLabel(value) {
	return (
		{
			PORT_SCAN: _('Port scan'),
			HIGH_FANOUT: _('High fanout'),
			FLOW_FLOOD: _('Connection flood'),
		}[value] || _('Unknown')
	);
}
function renderAlerts(data) {
	var alerts = find('na-alerts'),
		hits = find('na-hits');
	if (!alerts || !hits) return;
	clear(alerts);
	clear(hits);
	alerts.appendChild(
		table(
			[
				_('Sequence'),
				_('Alert type'),
				_('Client IP'),
				_('Metric / threshold'),
				_('Sample target'),
				_('Active flows'),
			],
			(data.alerts || [])
				.filter(function (item) {
					return !state.client || item.client_ip === state.client;
				})
				.map(function (item) {
					return el('tr', {}, [
						cell(item.seq),
						cell(alertLabel(item.type)),
						cell(item.client_ip),
						cell(text(item.metric) + ' / ' + text(item.threshold)),
						cell(text(item.sample_dst_ip) + ':' + text(item.sample_dst_port)),
						cell(item.active_flows),
					]);
				}),
		),
	);
	hits.appendChild(
		table(
			[
				_('Sequence'),
				_('Severity'),
				_('Client IP'),
				_('Matched host'),
				_('Destination'),
				_('Rule'),
			],
			(data.rule_hits || [])
				.filter(function (item) {
					return !state.client || item.client_ip === state.client;
				})
				.map(function (item) {
					return el('tr', {}, [
						cell(item.seq),
						el('td', {}, [
							badge(
								severityLabel(n(item.severity)),
								n(item.severity) === 3
									? 'err'
									: n(item.severity) === 2
										? 'warn'
										: 'ok',
							),
						]),
						cell(item.client_ip),
						cell(item.host, 'na-host'),
						cell(text(item.dst_ip) + ':' + text(item.dst_port)),
						cell('#' + text(item.rule_idx)),
					]);
				}),
		),
	);
}
function ruleRow(rule) {
	return el('tr', { class: 'na-rule-row' }, [
		el('td', {}, [
			el('input', {
				type: 'checkbox',
				class: 'na-rule-enabled',
				checked: n(rule.enabled) === 1,
				change: rulesEdited,
			}),
		]),
		el('td', {}, [
			el('select', { class: 'na-rule-type', change: rulesEdited }, [
				option('suffix', _('Domain suffix'), rule.type === 'suffix'),
				option('exact', _('Exact domain'), rule.type === 'exact'),
				option('ip', _('Client IP'), rule.type === 'ip'),
				option('port', _('Destination port'), rule.type === 'port'),
			]),
		]),
		el('td', {}, [
			el('select', { class: 'na-rule-severity', change: rulesEdited }, [
				option('low', _('Low'), rule.severity === 'low'),
				option('med', _('Medium'), rule.severity === 'med'),
				option('high', _('High'), rule.severity === 'high'),
			]),
		]),
		el('td', {}, [
			el('input', {
				class: 'na-rule-value',
				value: text(rule.value),
				maxlength: 80,
				input: rulesEdited,
				change: rulesEdited,
			}),
		]),
		el('td', { class: 'na-rule-matches' }, '—'),
		el('td', {}, [
			el(
				'button',
				{
					class: 'na-btn',
					type: 'button',
					click: function () {
						this.closest('tr').remove();
						rulesEdited();
					},
				},
				_('Delete'),
			),
		]),
	]);
}
function readRule(row) {
	return {
		enabled: row.querySelector('.na-rule-enabled').checked ? 1 : 0,
		type: row.querySelector('.na-rule-type').value,
		severity: row.querySelector('.na-rule-severity').value,
		value: row.querySelector('.na-rule-value').value,
	};
}
function readRules() {
	return Array.prototype.map.call(
		find('na-rules-body').querySelectorAll('tr'),
		readRule,
	);
}
function renderRules(data) {
	var body = find('na-rules-body');
	if (!body) return;
	var signature = JSON.stringify(data.uci_rules || []);
	if (
		!state.rulesDirty &&
		signature !== state.ruleSignature &&
		!body.contains(document.activeElement)
	) {
		clear(body);
		(data.uci_rules || []).forEach(function (rule) {
			body.appendChild(ruleRow(rule));
		});
		state.ruleSignature = signature;
	}
	var enabled = (data.uci_rules || []).filter(function (rule) {
		return n(rule.enabled) === 1;
	});
	Array.prototype.forEach.call(body.querySelectorAll('tr'), function (row) {
		var configured = readRule(row);
		var liveIndex = enabled.findIndex(function (rule) {
			return (
				configured.enabled &&
				rule.type === configured.type &&
				rule.severity === configured.severity &&
				rule.value === configured.value
			);
		});
		var live = liveIndex < 0 ? null : (data.rules || [])[liveIndex];
		var type = { suffix: 1, exact: 2, ip: 3, port: 4 }[configured.type];
		var same =
			live &&
			n(live.type) === type &&
			(type < 3
				? live.domain === configured.value
				: type === 4
					? String(live.port) === configured.value
					: live.ip === configured.value.split('/')[0]);
		row.querySelector('.na-rule-matches').textContent = same
			? num(live.match_count)
			: '—';
	});
}

function saveConfig(button) {
	var invalid = state.root.querySelector('.na-controls input:invalid');
	if (invalid) {
		invalid.reportValidity();
		return Promise.resolve();
	}
	var revision = state.configRevision,
		config = readConfig();
	button.disabled = true;
	return Promise.resolve(state.pending)
		.then(function () {
			return callConfig(
				config.enabled,
				config.dpi_mode,
				config.port_scan_thresh,
				config.fanout_thresh,
				config.flow_flood_thresh,
				config.max_sample_pkts,
			);
		})
		.then(function (result) {
			if (!result || !result.ok)
				throw new Error(
					_(
						'Could not apply settings. Check the auditor service and try again.',
					),
				);
			if (revision === state.configRevision) {
				state.configDirty = false;
				setText('na-config-state', '');
			}
			notify(_('Auditor settings applied'));
			return pollSnapshot();
		})
		.catch(function () {
			notify(
				_('Could not apply settings. Check the auditor service and try again.'),
				'error',
			);
		})
		.finally(function () {
			button.disabled = false;
		});
}
function toggleAuditor(button) {
	var config = Object.assign({}, state.data.config, {
		enabled: state.data.running === true ? 0 : 1,
	});
	button.disabled = true;
	return Promise.resolve(state.pending)
		.then(function () {
			return callConfig(
				config.enabled,
				config.dpi_mode,
				config.port_scan_thresh,
				config.fanout_thresh,
				config.flow_flood_thresh,
				config.max_sample_pkts,
			);
		})
		.then(function (result) {
			if (!result || !result.ok) throw new Error();
			return pollSnapshot();
		})
		.catch(function () {
			notify(_('Could not change auditor state. Please try again.'), 'error');
		})
		.finally(function () {
			button.disabled = false;
		});
}
function saveRules(button) {
	var revision = state.rulesRevision;
	button.disabled = true;
	var rules = readRules();
	return Promise.resolve(state.pending)
		.then(function () {
			return callRules(rules);
		})
		.then(function (result) {
			if (!result || !result.ok) throw new Error();
			if (revision === state.rulesRevision) {
				state.rulesDirty = false;
				state.ruleSignature = null;
				setText('na-rules-state', '');
			}
			notify(
				result.hot_reloaded
					? _('Rules saved and hot-reloaded')
					: _('Rules saved'),
			);
			return pollSnapshot();
		})
		.catch(function () {
			notify(
				_('Could not save rules. Check each rule value and try again.'),
				'error',
			);
		})
		.finally(function () {
			button.disabled = false;
		});
}
function pollSnapshot() {
	if (document.hidden) return Promise.resolve();
	if (state.pending) return state.pending;
	state.pending = callSnapshot()
		.then(function (data) {
			state.data = data || {};
			updateControls(state.data.config);
			recordSample(state.data);
			renderStatus(state.data);
			renderPipeline(state.data);
			renderAnalytics(state.data);
			renderEvents(state.data);
			renderClients(state.data);
			renderAlerts(state.data);
			renderRules(state.data);
		})
		.catch(function () {
			setText(
				'na-connection',
				_('Snapshot unavailable. Retrying in 2 seconds…'),
			);
		})
		.finally(function () {
			state.pending = null;
		});
	return state.pending;
}

function dashboard(data) {
	var cfg = data.config || {};
	return el('div', { class: 'cbi-map na-root' }, [
		el('style', {}, css),
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-header' }, [
				el('div', { class: 'na-header-main' }, [
					el('h2', { class: 'na-title' }, _('NPU Traffic Behavior Audit')),
					el('span', { id: 'na-status' }, statusBadge(statusCode(data))),
				]),
				el('div', { class: 'na-toolbar-group' }, [
					el(
						'span',
						{ id: 'na-connection', class: 'na-connection' },
						_('Live · 2s'),
					),
					el(
						'button',
						{
							id: 'na-toggle',
							class: 'na-btn na-btn-primary',
							type: 'button',
							click: function () {
								return toggleAuditor(this);
							},
						},
						data.running === true ? _('Stop Auditor') : _('Start Auditor'),
					),
				]),
			]),
			el('div', { class: 'na-controls' }, [
				el('label', { class: 'na-field' }, [
					_('Enable Auditor'),
					el('input', {
						id: 'na-enabled',
						type: 'checkbox',
						checked: n(cfg.enabled) === 1,
						change: configEdited,
					}),
				]),
				el('label', { class: 'na-field' }, [
					_('DPI Mode'),
					el('select', { id: 'na-dpi', change: configEdited }, [
						option(
							'1',
							_('L7 ports: 53/80/443/8080/8443'),
							n(cfg.dpi_mode) === 1,
						),
						option('2', _('All bound flows'), n(cfg.dpi_mode) === 2),
						option('0', _('Off'), n(cfg.dpi_mode) === 0),
					]),
				]),
				controlInput(
					'na-port',
					_('Port scan threshold'),
					cfg.port_scan_thresh,
					[5, 255],
				),
				controlInput(
					'na-fanout',
					_('Fanout threshold'),
					cfg.fanout_thresh,
					[5, 255],
				),
				controlInput(
					'na-flood',
					_('Flow flood threshold'),
					cfg.flow_flood_thresh,
					[16, 4096],
				),
				controlInput(
					'na-samples',
					_('Maximum sample packets'),
					cfg.max_sample_pkts,
					[1, 64],
				),
				el(
					'button',
					{
						class: 'na-btn na-btn-primary',
						type: 'button',
						click: function () {
							return saveConfig(this);
						},
					},
					_('Save and apply'),
				),
			]),
			el('span', { id: 'na-config-state', class: 'na-dirty' }),
		]),
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-toolbar' }, [
				el('div', {}, [
					el('h2', { class: 'na-title' }, _('Real-time hardware pipeline')),
					el(
						'p',
						{ class: 'na-subtitle' },
						_('AN7581 pure-NPU three-core telemetry'),
					),
				]),
				el(
					'span',
					{ class: 'na-muted' },
					_('Animated flow indicates active processing'),
				),
			]),
			el('div', { id: 'na-pipeline', class: 'na-pipeline' }),
		]),
		el('section', { class: 'na-grid' }, [
			el('div', { class: 'na-card' }, [
				el('div', { class: 'na-chart-head' }, [
					el('div', {}, [
						el(
							'h2',
							{ class: 'na-title' },
							_('Real-time throughput and bypass sampling trend'),
						),
						el(
							'p',
							{ class: 'na-subtitle' },
							_('Rolling 60 samples · approximately two minutes'),
						),
					]),
					el('div', { id: 'na-throughput-kpis', class: 'na-kpis' }),
				]),
				el('div', { id: 'na-throughput-chart', class: 'na-chart' }),
				el('div', { id: 'na-throughput-legend', class: 'na-legend' }),
			]),
			el('div', { class: 'na-card' }, [
				el(
					'h2',
					{ class: 'na-title' },
					_('L7 protocol distribution and top domains'),
				),
				el(
					'p',
					{ class: 'na-subtitle' },
					_('Select a protocol or domain to filter the live stream'),
				),
				el('div', { class: 'na-donut-wrap' }, [
					el('div', { id: 'na-donut', class: 'na-donut' }),
					el('div', { id: 'na-protocol-legend', class: 'na-legend' }),
				]),
				el('div', { id: 'na-domains', class: 'na-bar-list' }),
			]),
		]),
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-toolbar' }, [
				el('div', {}, [
					el('h2', { class: 'na-title' }, _('Active client risk profiles')),
					el(
						'p',
						{ class: 'na-subtitle' },
						_('Click a client card to filter events and alerts'),
					),
				]),
				el(
					'button',
					{
						class: 'na-btn',
						type: 'button',
						'aria-pressed': String(state.clientTable),
						click: function () {
							state.clientTable = !state.clientTable;
							this.setAttribute('aria-pressed', String(state.clientTable));
							renderClients(state.data);
						},
					},
					_('Compact table'),
				),
			]),
			el('div', { id: 'na-clients' }),
		]),
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-toolbar' }, [
				el('div', {}, [
					el('h2', { class: 'na-title' }, _('Live L7 domain event stream')),
					el(
						'p',
						{ class: 'na-subtitle' },
						_('Search, filter, and inspect decoded traffic'),
					),
				]),
				el('div', { class: 'na-toolbar-group' }, [
					el('input', {
						id: 'na-search',
						placeholder: _('Search IP or domain'),
						input: function () {
							state.filter = this.value;
							renderEvents(state.data);
						},
					}),
					el(
						'select',
						{
							id: 'na-protocol',
							change: function () {
								state.protocol = this.value;
								renderEvents(state.data);
								renderAnalytics(state.data);
							},
						},
						[
							option('ALL', _('All protocols'), true),
							option('TLS_SNI', _('TLS SNI')),
							option('QUIC_SNI', _('QUIC SNI')),
							option('QUIC_INIT', _('QUIC Initial')),
							option('HTTP_HOST', _('HTTP Host')),
							option('DNS_QUERY', _('DNS')),
						],
					),
				]),
			]),
			el('div', { id: 'na-filters', class: 'na-filter-bar' }),
			el('div', { id: 'na-events' }),
		]),
		el('section', { class: 'na-card' }, [
			el('h2', { class: 'na-title' }, _('Security alerts and rule hits')),
			el('div', { class: 'na-grid' }, [
				el('div', {}, [
					el('h3', { class: 'na-alert-title' }, _('Core 6 rule hits')),
					el('div', { id: 'na-hits' }),
				]),
				el('div', {}, [
					el('h3', { class: 'na-alert-title' }, _('Core 4 anomaly alerts')),
					el('div', { id: 'na-alerts' }),
				]),
			]),
		]),
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-toolbar' }, [
				el('div', {}, [
					el('h2', { class: 'na-title' }, _('Hot-update monitoring rules')),
					el(
						'p',
						{ class: 'na-subtitle' },
						_('Core 6 match counts update with live telemetry'),
					),
				]),
				el('div', { class: 'na-toolbar-group' }, [
					el('span', { id: 'na-rules-state', class: 'na-dirty' }),
					el(
						'button',
						{
							class: 'na-btn',
							type: 'button',
							click: function () {
								if (readRules().length >= 64) {
									notify(_('Maximum 64 rules'), 'warning');
									return;
								}
								find('na-rules-body').appendChild(
									ruleRow({
										enabled: 1,
										type: 'suffix',
										severity: 'med',
										value: '',
									}),
								);
								rulesEdited();
							},
						},
						_('Add rule'),
					),
					el(
						'button',
						{
							class: 'na-btn na-btn-primary',
							type: 'button',
							click: function () {
								return saveRules(this);
							},
						},
						_('Save and hot-reload rules'),
					),
				]),
			]),
			el('div', { class: 'na-table' }, [
				el('table', {}, [
					el('thead', {}, [
						el(
							'tr',
							{},
							[
								_('Enabled'),
								_('Type'),
								_('Severity'),
								_('Value'),
								_('Matches'),
								_('Action'),
							].map(function (header) {
								return el('th', {}, header);
							}),
						),
					]),
					el('tbody', { id: 'na-rules-body' }),
				]),
			]),
		]),
	]);
}

return view.extend({
	load: function () {
		return L.resolveDefault(callSnapshot(), {
			available: false,
			running: false,
			config: {},
			uci_rules: [],
		});
	},
	render: function (data) {
		state.data = data || {};
		state.root = dashboard(state.data);
		if (state.data.available !== true) {
			clear(state.root);
			state.root.appendChild(el('style', {}, css));
			state.root.appendChild(
				el('div', { class: 'na-card na-notice' }, [
					el('h2', { class: 'na-title' }, _('NPU Traffic Behavior Audit')),
					el(
						'p',
						{},
						_(
							'This view requires the AN7581 AMP idle-core kernel and the airoha-npu-audit package.',
						),
					),
				]),
			);
			return state.root;
		}
		recordSample(state.data);
		renderStatus(state.data);
		renderPipeline(state.data);
		renderAnalytics(state.data);
		renderEvents(state.data);
		renderClients(state.data);
		renderAlerts(state.data);
		renderRules(state.data);
		poll.remove(pollSnapshot);
		poll.add(pollSnapshot, 2);
		return state.root;
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
