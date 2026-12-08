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

var callUpload = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'uploadOafFile',
	params: ['target', 'mode', 'hex'],
});
var callRead = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'readOafFile',
	params: ['target', 'offset', 'length'],
});
var callCompile = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'compileOafDb',
});
var callClear = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'clearOafRules',
	params: ['target'],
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
	'.na-tabs{display:flex;gap:4px;overflow:auto;border-bottom:1px solid var(--na-border)}.na-tabs .na-btn{border:0;border-bottom:2px solid transparent;border-radius:0;height:41px;background:none}.na-tabs [aria-selected="true"]{color:var(--na-primary);border-bottom-color:currentColor;font-weight:700}.na-pane{display:grid;gap:14px;min-width:0}.na-pane[hidden]{display:none}.na-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.na-summary{padding:10px 12px;border-top:2px solid var(--na-accent);overflow-wrap:anywhere}.na-summary strong{display:block;font-size:19px;margin:4px 0;font-variant-numeric:tabular-nums}.na-summary small{display:block;color:var(--na-muted);line-height:1.55}.na-summary h3{margin:0;font-size:11px;color:var(--na-muted)}.na-chart-scroll{overflow:auto}.na-chart-scroll svg{display:block;width:100%;min-width:470px}.na-ribbon{opacity:.42}.na-sankey g[role=button]{cursor:pointer}.na-sankey g[role=button]:focus-visible text{fill:var(--na-primary);text-decoration:underline}.na-sankey.na-highlight .na-ribbon:not(.na-connected),.na-sankey.na-highlight .na-node:not(.na-connected){opacity:.14}.na-sankey .na-ribbon.na-connected{opacity:.85}.na-sankey text{fill:var(--na-fg);font-size:12px}.na-sankey .na-chart-text{fill:var(--na-muted);font-size:10px}',
	'.na-block{margin-top:12px}.na-stack{display:grid;gap:8px}.na-link{border:0;background:none;color:var(--na-primary);padding:2px 0;cursor:pointer;text-align:left}.na-link:hover{text-decoration:underline}.na-meta{display:block;font-size:11px;color:var(--na-muted);overflow-wrap:anywhere}.na-app{background:#0f766e}.na-category{background:#475569}.na-rule-editor{width:100%;min-height:180px;resize:vertical;padding:10px;background:var(--na-sub);color:var(--na-fg);border:1px solid var(--na-border);border-radius:6px;font-family:monospace}.na-file-actions{padding-top:10px}.na-file-actions .na-btn{height:auto;min-height:32px;white-space:normal}.na-file-actions input{max-width:100%;color:var(--na-fg)}.na-transfer{color:var(--na-muted);font-size:11px}.na-pill-line{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.na-domain{display:grid;grid-template-columns:minmax(0,1fr) minmax(30px,.5fr);width:100%;gap:8px;align-items:center}.na-domain span{overflow-wrap:anywhere}.na-domain .na-bar-count{display:block}.na-chart-legend{display:flex;gap:7px;flex-wrap:wrap;margin:5px 0}.na-bar-track.na-share{display:inline-block;width:70px;vertical-align:middle;margin-right:6px}',
	'.na-root h2.na-title,.na-root h3.na-title,.na-root .na-summary h3{padding:0;background:none;border:0;box-shadow:none;color:inherit}.na-root .na-summary h3{color:var(--na-muted)}.na-root .na-summary small.na-pill-line{display:flex}.na-root .na-header .na-title{font-size:17px}.na-category-legend{max-height:180px;overflow:auto}',
	'@media(max-width:1050px){.na-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.na-summary{padding:8px}}@media(prefers-reduced-motion:reduce){.na-pulse.na-running{animation:none}}',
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
	category: '',
	app: '',
	tab: 'overview',
	paused: false,
	fileBusy: false,
	cfgDirty: false,
	fileRevision: 0,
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
function button(label, action, attrs) {
	return el(
		'button',
		Object.assign({ type: 'button', class: 'na-btn', click: action }, attrs),
		label,
	);
}
function empty(label) {
	return el('div', { class: 'na-empty' }, label);
}
function dhcp(data, ip) {
	var hosts = data.dhcp_hosts || {};
	return Object.prototype.hasOwnProperty.call(hosts, ip) ? text(hosts[ip]) : '';
}
function clientIdentity(data, ip, address) {
	var host = dhcp(data, ip);
	return host
		? el('span', {}, [
				el('span', { class: 'na-pill-line' }, [host, badge(_('DHCP'), 'ok')]),
				el('span', { class: 'na-meta' }, address || ip),
			])
		: el('span', {}, address || ip);
}
function endpoint(ip, port) {
	return port
		? (text(ip).includes(':') ? '[' + ip + ']' : text(ip)) + ':' + port
		: text(ip);
}
function bytes(value) {
	var size = n(value);
	if (size >= 1073741824) return _('%s GiB').format(fixed(size / 1073741824));
	if (size >= 1048576) return _('%s MiB').format(fixed(size / 1048576));
	if (size >= 1024) return _('%s KiB').format(fixed(size / 1024));
	return _('%s B').format(num(size));
}
function appName(item) {
	return item.app_name || _('Regular web / Other');
}
function categoryKey(item) {
	return item.cat_name ? 'cat:' + (n(item.cat_id) || item.cat_name) : 'other';
}
function appKey(item) {
	return item.app_name ? 'app:' + (n(item.app_id) || item.app_name) : 'other';
}
function jumpToStream(key, value) {
	['client', 'domain', 'category', 'app', 'filter'].forEach(function (name) {
		state[name] = '';
	});
	state.protocol = 'ALL';
	state[key] = value;
	find('na-search').value = '';
	selectTab('stream', true);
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
	var labels = {
		TLS_SNI: _('TLS SNI'),
		QUIC_SNI: _('QUIC SNI'),
		QUIC_INIT: _('QUIC Initial'),
		HTTP_HOST: _('HTTP Host'),
		DNS_QUERY: _('DNS'),
		SAMPLE: _('Packet sample'),
		SIGNATURE: _('Signature'),
		NONE: _('Not decoded'),
	};
	return Object.prototype.hasOwnProperty.call(labels, value)
		? labels[value]
		: _('Unknown');
}
function engine(event) {
	return event.engine || event.l7 || 'NONE';
}
var engines = [
	['TLS_SNI', '#2563eb'],
	['QUIC_SNI', '#7c3aed'],
	['QUIC_INIT', '#5266cb'],
	['HTTP_HOST', '#0d9488'],
	['DNS_QUERY', '#b96b09'],
	['SIGNATURE', '#be4167'],
];
var categoryColors = [
	'#0d9488',
	'#5266cb',
	'#b96b09',
	'#be4167',
	'#2581a7',
	'#7c3aed',
	'#57933f',
	'#64748b',
];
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
		state.paused
			? _('Refresh paused')
			: data.running === true
				? _('Live · 2s')
				: _('Waiting for auditor'),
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
		viewBox: '0 0 920 328',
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
			[
				_('Active rules'),
				_('Rule hits'),
				_('Highest risk'),
				_('OAF classified events'),
			],
			[
				num(core6.rules_active),
				num(core6.rule_hits_total),
				num(highestRisk),
				num((data.oaf || {}).classified_events),
			],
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
				height: 136,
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
	var counts = Object.create(null);
	engines.forEach(function (item) {
		counts[item[0]] = 0;
	});
	(events || []).forEach(function (event) {
		var key = engine(event);
		if (counts[key] !== undefined) counts[key]++;
	});
	return counts;
}
function renderDonut(data) {
	var counts = protocolCounts(data.events || []);
	drawDonut(
		'na-donut',
		'na-protocol-legend',
		_('L7 protocol distribution'),
		engines.map(function (item) {
			var key = item[0];
			return {
				label: protocolLabel(key),
				hits: counts[key],
				color: item[1],
				action: function () {
					jumpToStream('protocol', key);
				},
			};
		}),
	);
}
function drawDonut(chartId, legendId, label, items) {
	var node = find(chartId),
		legend = find(legendId);
	clear(node);
	clear(legend);
	var total = items.reduce(function (sum, item) {
			return sum + n(item.hits);
		}, 0),
		circumference = 2 * Math.PI * 72,
		offset = 0;
	var totalBytes = items.reduce(function (sum, item) {
		return sum + n(item.bytes);
	}, 0);
	var svg = svgEl('svg', {
		viewBox: '0 0 220 220',
		role: 'img',
		'aria-label': label,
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
		var length = total ? (n(item.hits) / total) * circumference : 0;
		if (length) {
			svg.appendChild(
				svgEl(
					'circle',
					{
						cx: 110,
						cy: 110,
						r: 72,
						fill: 'none',
						stroke: item.color,
						'stroke-width': 22,
						'stroke-dasharray': length + ' ' + (circumference - length),
						'stroke-dashoffset': -offset,
						transform: 'rotate(-90 110 110)',
					},
					[svgEl('title', {}, [item.label + ' · ' + num(item.hits)])],
				),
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
		svgText(_('Events'), {
			x: 110,
			y: 123,
			class: 'na-donut-caption',
			'text-anchor': 'middle',
		}),
	);
	node.appendChild(svg);
	items.forEach(function (item) {
		var hits = num(item.hits) + ' · ' + share(item.hits, total);
		var traffic =
			item.bytes == null
				? ''
				: ' · ' +
					bytes(item.bytes) +
					' (' +
					share(item.bytes, totalBytes) +
					')';
		legend.appendChild(
			button(
				[
					el('span', { class: 'na-swatch', style: 'background:' + item.color }),
					el('span', {}, [
						item.label,
						el('small', { class: 'na-meta' }, hits + traffic),
					]),
				],
				item.action,
				{ class: 'na-legend-item' },
			),
		);
	});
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
			aggregate[host] = {
				count: 0,
				protocols: new Map(),
				apps: new Map(),
				clients: new Set(),
			};
		aggregate[host].count++;
		aggregate[host].clients.add(event.src_ip);
		countKey(aggregate[host].protocols, engine(event));
		if (event.app_name) countKey(aggregate[host].apps, event.app_name);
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
		var entry = aggregate[host],
			app = leading(entry.apps),
			dominant = leading(entry.protocols);
		var row = el(
			'button',
			{
				type: 'button',
				class: 'na-bar-row na-domain',
				title: _('Filter by domain'),
				'aria-pressed': String(state.domain === host),
			},
			[
				el('span', {}, [
					host,
					el('span', { class: 'na-bar-count' }, [
						badge(
							app || protocolLabel(dominant),
							app ? 'na-app' : protocolClass(dominant),
						),
						' · ' +
							_('%s hits · %s devices').format(
								num(entry.count),
								num(entry.clients.size),
							),
					]),
				]),
				el('span', { class: 'na-bar-track' }, [
					el('span', {
						class: 'na-bar-fill',
						style: 'width:' + (aggregate[host].count * 100) / maximum + '%',
					}),
				]),
			],
		);
		row.addEventListener('click', function () {
			jumpToStream('domain', host);
		});
		node.appendChild(row);
	});
}
function renderAnalytics(data) {
	renderCharts();
	renderDonut(data);
	renderDomains(data);
	renderCategories(data);
	renderSankey(data);
	renderTimeline(data);
}
function countKey(map, key) {
	map.set(key, (map.get(key) || 0) + 1);
}
function leading(map) {
	return Array.from(map.keys()).sort(function (first, second) {
		return map.get(second) - map.get(first);
	})[0];
}
function share(hits, total) {
	return fixed(total ? (n(hits) * 100) / total : 0) + '%';
}
function categoryRows(data) {
	var rows = (data.categories || []).map(function (category) {
		return Object.assign({}, category, { cat_name: category.name });
	});
	if ((data.oaf || {}).loaded || (data.events || []).length) {
		var unclassified = (data.events || []).filter(function (event) {
			return !event.cat_name;
		});
		rows.push({
			name: _('Regular web / Other'),
			hits: (data.oaf || {}).loaded
				? n(data.oaf.unclassified_events)
				: unclassified.length,
			bytes: null,
		});
	}
	return rows.sort(function (first, second) {
		return n(second.hits) - n(first.hits);
	});
}
function renderCategories(data) {
	var section = find('na-category-overview'),
		prompt = find('na-category-prompt');
	var loaded = (data.oaf || {}).loaded === true;
	section.hidden = !loaded;
	prompt.hidden = loaded;
	if (!loaded) return;
	drawDonut(
		'na-category-donut',
		'na-category-legend',
		_('OAF category distribution'),
		categoryRows(data).map(function (item, index) {
			return {
				label: item.name,
				hits: item.hits,
				bytes: item.bytes,
				color: categoryColors[index % categoryColors.length],
				action: function () {
					jumpToStream('category', categoryKey(item));
				},
			};
		}),
	);
}
function renderRankings(data) {
	var categories = categoryRows(data),
		oaf = data.oaf || {};
	var total = categories.reduce(function (sum, item) {
		return sum + n(item.hits);
	}, 0);
	function shareCell(hits, denominator) {
		var ratio = share(hits, denominator);
		return el('td', {}, [
			el('span', { class: 'na-bar-track na-share' }, [
				el('span', { class: 'na-bar-fill', style: 'width:' + ratio }),
			]),
			ratio,
		]);
	}
	var catNode = find('na-category-table'),
		appNode = find('na-app-table');
	clear(catNode);
	clear(appNode);
	catNode.appendChild(
		table(
			[_('Category'), _('Event hits'), _('Estimated traffic'), _('Share')],
			categories.map(function (item) {
				return el('tr', {}, [
					el('td', {}, [
						button(
							item.name,
							function () {
								jumpToStream('category', categoryKey(item));
							},
							{ class: 'na-link' },
						),
					]),
					cell(num(item.hits)),
					cell(item.bytes == null ? '—' : bytes(item.bytes)),
					shareCell(item.hits, total),
				]);
			}),
		),
	);
	appNode.appendChild(
		table(
			[
				_('Application'),
				_('Category'),
				_('Application ID'),
				_('Event hits'),
				_('Estimated traffic'),
				_('Share'),
			],
			(data.top_apps || []).map(function (item) {
				return el('tr', {}, [
					el('td', {}, [
						button(
							item.name,
							function () {
								jumpToStream(
									'app',
									appKey({ app_name: item.name, app_id: item.app_id }),
								);
							},
							{ class: 'na-link' },
						),
					]),
					cell(item.cat_name),
					cell(item.app_id),
					cell(num(item.hits)),
					cell(bytes(item.bytes)),
					shareCell(item.hits, oaf.classified_events),
				]);
			}),
		),
	);
}
function renderSankey(data) {
	var target = find('na-sankey');
	var edges = (data.sankey_edges || []).filter(function (item) {
		return item.client_ip && n(item.hits) > 0;
	});
	if (!edges.length) {
		var observed = new Map();
		(data.events || []).forEach(function (event) {
			if (!event.src_ip) return;
			var key = JSON.stringify([
				event.src_ip,
				appKey(event),
				categoryKey(event),
			]);
			var edge =
				observed.get(key) ||
				Object.assign({}, event, { client_ip: event.src_ip, hits: 0 });
			edge.hits++;
			observed.set(key, edge);
		});
		edges = Array.from(observed.values());
	}
	var signature = JSON.stringify([edges, data.dhcp_hosts || {}]);
	if (
		target.dataset.signature === signature ||
		target.contains(document.activeElement) ||
		target.matches(':hover')
	)
		return;
	target.dataset.signature = signature;
	clear(target);
	if (!edges.length) {
		target.appendChild(empty(_('No client flows yet')));
		return;
	}
	function rightKey(item) {
		return item.app_name ? appKey(item) : categoryKey(item);
	}
	function topKeys(items, keyFor) {
		var counts = new Map();
		items.forEach(function (item) {
			var key = keyFor(item);
			counts.set(key, (counts.get(key) || 0) + n(item.hits));
		});
		return Array.from(counts.keys())
			.sort(function (first, second) {
				return counts.get(second) - counts.get(first);
			})
			.slice(0, 8);
	}
	var leftKeys = topKeys(edges, function (item) {
		return item.client_ip;
	});
	var rightKeys = topKeys(edges, rightKey);
	var visible = edges.filter(function (item) {
		return (
			leftKeys.includes(item.client_ip) && rightKeys.includes(rightKey(item))
		);
	});
	var left = new Map(),
		right = new Map();
	function addNode(map, key, label, filter, hits) {
		if (!map.has(key))
			map.set(key, {
				key: key,
				label: label,
				filter: filter,
				hits: 0,
				used: 0,
			});
		map.get(key).hits += n(hits);
	}
	visible.forEach(function (item) {
		addNode(
			left,
			item.client_ip,
			dhcp(data, item.client_ip) || item.client_ip,
			'client',
			item.hits,
		);
		var label = item.app_name
			? item.app_name + (item.cat_name ? ' (' + item.cat_name + ')' : '')
			: item.cat_name || appName(item);
		addNode(
			right,
			rightKey(item),
			label,
			item.app_name ? 'app' : 'category',
			item.hits,
		);
	});
	var height = Math.max(168, Math.max(left.size, right.size) * 27 + 42);
	var total = visible.reduce(function (sum, item) {
		return sum + n(item.hits);
	}, 0);
	var gap = 14,
		scale = Math.min(
			46,
			(height - 44 - (Math.max(left.size, right.size) - 1) * gap) /
				Math.max(total, 1),
		);
	function position(map, keys) {
		var cursor = (height + 24 - total * scale - (map.size - 1) * gap) / 2;
		keys
			.filter(function (key) {
				return map.has(key);
			})
			.forEach(function (key, index) {
				var node = map.get(key);
				node.y = cursor;
				node.color = categoryColors[index % categoryColors.length];
				cursor += node.hits * scale + gap;
			});
	}
	position(left, leftKeys);
	position(right, rightKeys);
	var svg = svgEl('svg', {
		viewBox: '0 0 600 ' + height,
		class: 'na-sankey',
		role: 'group',
		'aria-label': _('Client to application Sankey'),
	});
	svg.appendChild(
		svgText(_('LAN client'), { x: 12, y: 15, class: 'na-chart-text' }),
	);
	svg.appendChild(
		svgText(_('Application / Category'), {
			x: 414,
			y: 15,
			class: 'na-chart-text',
		}),
	);
	var ribbons = visible.map(function (item) {
		var source = left.get(item.client_ip),
			dest = right.get(rightKey(item));
		var width = n(item.hits) * scale,
			start = source.y + source.used,
			end = dest.y + dest.used;
		source.used += width;
		dest.used += width;
		var path = svgEl(
			'path',
			{
				class: 'na-ribbon',
				fill: source.color,
				d:
					'M161 ' +
					start +
					' C242 ' +
					start +
					' 315 ' +
					end +
					' 396 ' +
					end +
					' V' +
					(end + width) +
					' C315 ' +
					(end + width) +
					' 242 ' +
					(start + width) +
					' 161 ' +
					(start + width) +
					' Z',
			},
			[
				svgEl('title', {}, [
					source.label +
						' → ' +
						dest.label +
						' · ' +
						_('%s hits').format(num(item.hits)) +
						' · ' +
						bytes(item.bytes),
				]),
			],
		);
		svg.appendChild(path);
		return { path: path, source: source, dest: dest };
	});
	function highlight(active) {
		var connected = new Set(active ? [active] : []);
		svg.classList.toggle('na-highlight', !!active);
		ribbons.forEach(function (item) {
			var match = active === item.source || active === item.dest;
			if (match) {
				connected.add(item.source);
				connected.add(item.dest);
			}
			item.path.classList.toggle('na-connected', match);
		});
		[left, right].forEach(function (map) {
			map.forEach(function (node) {
				node.element.classList.toggle('na-connected', connected.has(node));
			});
		});
	}
	[left, right].forEach(function (map, column) {
		map.forEach(function (node) {
			var title =
				node.label +
				(node.filter === 'client' && node.key !== node.label
					? ' · ' + node.key
					: '') +
				' · ' +
				_('%s hits').format(num(node.hits));
			var fullLabel = Array.from(node.label);
			var maxLabel = column ? 14 : 10;
			var label =
				fullLabel.length > maxLabel
					? fullLabel.slice(0, maxLabel - 1).join('') + '…'
					: node.label;
			var group = svgEl(
				'g',
				{ class: 'na-node', role: 'button', tabindex: 0, 'aria-label': title },
				[
					svgEl('title', {}, [title]),
					svgEl('rect', {
						x: column ? 396 : 153,
						y: node.y,
						width: 8,
						height: Math.max(1, node.hits * scale),
						rx: 2,
						fill: node.color,
					}),
					svgText(label, {
						x: column ? 414 : 143,
						y: node.y + (node.hits * scale) / 2,
						'text-anchor': column ? 'start' : 'end',
						'dominant-baseline': 'middle',
					}),
				],
			);
			node.element = group;
			group.addEventListener('mouseenter', function () {
				highlight(node);
			});
			group.addEventListener('mouseleave', function () {
				highlight(null);
			});
			group.addEventListener('focus', function () {
				highlight(node);
			});
			group.addEventListener('blur', function () {
				highlight(null);
			});
			group.addEventListener('click', function () {
				jumpToStream(node.filter, node.key);
			});
			group.addEventListener('keydown', function (event) {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					group.dispatchEvent(new Event('click'));
				}
			});
			svg.appendChild(group);
		});
	});
	target.appendChild(svg);
}
function renderTimeline(data) {
	var node = find('na-timeline');
	clear(node);
	var events = data.events || [],
		bucketMs = 10000,
		count = 12;
	var latest = Math.max(
		n(stats(data).uptime_ms),
		n(events.length && events[0].ts_ms),
	);
	var last = Math.floor(latest / bucketMs);
	var buckets = Array.from({ length: count }, function () {
		return protocolCounts([]);
	});
	events.forEach(function (event) {
		var bucket =
			buckets[Math.floor(n(event.ts_ms) / bucketMs) - last + count - 1];
		if (event.ts_ms != null && bucket && bucket[engine(event)] != null)
			bucket[engine(event)]++;
	});
	var maximum = Math.max.apply(
		null,
		[1].concat(
			buckets.map(function (bucket) {
				return engines.reduce(function (total, item) {
					return total + bucket[item[0]];
				}, 0);
			}),
		),
	);
	var svg = svgEl('svg', {
		viewBox: '0 0 480 128',
		role: 'img',
		'aria-label': _('Stacked event timeline'),
	});
	[17, 58, 99].forEach(function (top) {
		svg.appendChild(
			svgEl('line', {
				x1: 30,
				x2: 474,
				y1: top,
				y2: top,
				class: 'na-chart-grid',
			}),
		);
	});
	svg.appendChild(
		svgText(num(maximum), {
			x: 24,
			y: 20,
			'text-anchor': 'end',
			class: 'na-chart-text',
		}),
	);
	buckets.forEach(function (bucket, index) {
		var base = 99,
			x = 34 + index * 37;
		engines.forEach(function (item) {
			var hits = bucket[item[0]],
				height = (hits * 82) / maximum;
			if (!hits) return;
			base -= height;
			svg.appendChild(
				svgEl(
					'rect',
					{ x: x, y: base, height: height, width: 24, fill: item[1] },
					[svgEl('title', {}, [protocolLabel(item[0]) + ' · ' + num(hits)])],
				),
			);
		});
		if (index % 3 === 2)
			svg.appendChild(
				svgText(
					index === count - 1
						? _('Now')
						: _('−%s s').format((count - 1 - index) * 10),
					{
						x: x + 12,
						y: 118,
						class: 'na-chart-text',
						'text-anchor': 'middle',
					},
				),
			);
	});
	node.appendChild(svg);
}
function eventMatches(event) {
	var hay = [
		event.src_ip,
		event.dst_ip,
		event.host,
		event.app_name,
		event.cat_name,
		dhcp(state.data, event.src_ip),
	]
		.join(' ')
		.toLowerCase();
	return (
		(!state.filter || hay.includes(state.filter.trim().toLowerCase())) &&
		(!state.client || text(event.src_ip) === state.client) &&
		(!state.domain || text(event.host) === state.domain) &&
		(!state.category || categoryKey(event) === state.category) &&
		(!state.app || appKey(event) === state.app) &&
		(state.protocol === 'ALL' || engine(event) === state.protocol)
	);
}
function sortedEvents(data) {
	return (data.events || []).slice().sort(function (first, second) {
		return n(second.seq) - n(first.seq);
	});
}
function categoryOptions(data) {
	var options = new Map();
	categoryRows(data).forEach(function (item) {
		options.set(categoryKey(item), item.name);
	});
	(data.events || []).forEach(function (item) {
		if (item.cat_name) options.set(categoryKey(item), item.cat_name);
	});
	return options;
}
function updateFilterSelect(select, options, value, allLabel) {
	var signature = JSON.stringify(Array.from(options));
	if (select.dataset.signature !== signature) {
		clear(select);
		select.appendChild(option('', allLabel));
		options.forEach(function (label, key) {
			select.appendChild(option(key, label));
		});
		select.dataset.signature = signature;
	}
	select.value = value;
}
function renderFilters() {
	var node = find('na-filters');
	if (!node) return;
	clear(node);
	var filters = [];
	if (state.client)
		filters.push([
			_('Client'),
			dhcp(state.data, state.client) || state.client,
			'client',
		]);
	if (state.domain) filters.push([_('Domain'), state.domain, 'domain']);
	if (state.protocol !== 'ALL')
		filters.push([_('Protocol'), protocolLabel(state.protocol), 'protocol']);
	var protocol = find('na-protocol');
	if (protocol) protocol.value = state.protocol;
	var categories = categoryOptions(state.data);
	if (state.category)
		filters.push([
			_('Category'),
			categories.get(state.category) || state.category,
			'category',
		]);
	if (state.app) {
		var app = (state.data.events || []).find(function (event) {
			return appKey(event) === state.app;
		});
		var ranked = (state.data.top_apps || []).find(function (item) {
			return 'app:' + (n(item.app_id) || item.name) === state.app;
		});
		filters.push([
			_('Application'),
			app ? appName(app) : ranked ? ranked.name : state.app,
			'app',
		]);
	}
	if (state.category && !categories.has(state.category))
		categories.set(state.category, state.category);
	updateFilterSelect(
		find('na-category'),
		categories,
		state.category,
		_('All categories'),
	);
	var ips = new Set(
		(state.data.clients || []).map(function (item) {
			return item.ip;
		}),
	);
	(state.data.events || []).forEach(function (event) {
		if (event.src_ip) ips.add(event.src_ip);
	});
	if (state.client) ips.add(state.client);
	var clients = new Map(
		Array.from(ips)
			.sort()
			.map(function (ip) {
				var host = dhcp(state.data, ip);
				return [ip, host ? host + ' (' + ip + ')' : ip];
			}),
	);
	updateFilterSelect(
		find('na-client-filter'),
		clients,
		state.client,
		_('All clients'),
	);
	filters.forEach(function (item) {
		var chip = el('span', { class: 'na-filter-chip' }, [
			item[0] + ': ' + item[1],
			el('button', { type: 'button', 'aria-label': _('Clear filter') }, '×'),
		]);
		chip.querySelector('button').addEventListener('click', function () {
			state[item[2]] = item[2] === 'protocol' ? 'ALL' : '';
			renderEvents(state.data);
		});
		node.appendChild(chip);
	});
}
function eventTime(data, event) {
	if (event.ts_ms == null || !stats(data).uptime_ms) return '—';
	return new Date(
		state.lastTime - Math.max(0, n(stats(data).uptime_ms) - n(event.ts_ms)),
	).toLocaleTimeString();
}
function eventEngineLabel(event) {
	return event.sni_decrypted && engine(event) === 'QUIC_SNI'
		? _('QUIC SNI · decrypted')
		: protocolLabel(engine(event));
}
function eventHeaders() {
	return [
		_('Time / Sequence'),
		_('LAN client'),
		_('Application / Category'),
		_('Domain / Address'),
		_('Detection engine'),
		_('DPI state'),
	];
}
function renderEvents(data, preview) {
	var node = find(preview ? 'na-preview' : 'na-events');
	if (!node) return;
	if (!preview) renderFilters();
	var records = sortedEvents(data);
	var rows = (
		preview ? records.slice(0, 12) : records.filter(eventMatches)
	).map(function (event) {
		var identity = clientIdentity(
			data,
			event.src_ip,
			endpoint(event.src_ip, event.src_port),
		);
		var destination = endpoint(event.dst_ip, event.dst_port);
		return el('tr', {}, [
			el('td', {}, [
				eventTime(data, event),
				el('small', { class: 'na-meta' }, '#' + text(event.seq)),
			]),
			el('td', { class: 'na-host' }, [identity]),
			el('td', { class: 'na-host' }, [
				el('span', { class: 'na-pill-line' }, [
					badge(appName(event), event.app_name ? 'na-app' : ''),
					event.cat_name ? badge(event.cat_name, 'na-category') : null,
				]),
			]),
			el(
				'td',
				{ class: 'na-host' },
				event.host
					? [event.host, el('small', { class: 'na-meta' }, destination)]
					: destination,
			),
			el('td', {}, [
				badge(eventEngineLabel(event), protocolClass(engine(event))),
			]),
			el('td', {}, [
				badge(
					event.dpi_cleared ? _('DPI cleared') : _('DPI pending'),
					event.dpi_cleared ? 'ok' : 'warn',
				),
			]),
		]);
	});
	var left = node.firstChild ? node.firstChild.scrollLeft : 0;
	var body = table(eventHeaders(), rows);
	clear(node);
	node.appendChild(body);
	body.scrollLeft = left;
}
function saveDownload(filename, blob) {
	var url = URL.createObjectURL(blob);
	var link = el('a', { href: url, download: filename });
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.setTimeout(function () {
		URL.revokeObjectURL(url);
	}, 1000);
}
function exportCsv() {
	function csvCell(value) {
		var literal = text(value);
		if (/^[\x00-\x20]*[=+@-]|^[\t\r\n]/.test(literal)) literal = "'" + literal;
		return '"' + literal.replace(/"/g, '""') + '"';
	}
	var lines = [
		[
			_('Time'),
			_('Sequence'),
			_('DHCP hostname'),
			_('Client'),
			_('Application'),
			_('Category'),
			_('Domain'),
			_('Destination'),
			_('Detection engine'),
			_('DPI state'),
		],
	];
	sortedEvents(state.data)
		.filter(eventMatches)
		.forEach(function (event) {
			lines.push([
				eventTime(state.data, event),
				event.seq,
				dhcp(state.data, event.src_ip),
				endpoint(event.src_ip, event.src_port),
				appName(event),
				event.cat_name,
				event.host,
				endpoint(event.dst_ip, event.dst_port),
				eventEngineLabel(event),
				event.dpi_cleared ? _('DPI cleared') : _('DPI pending'),
			]);
		});
	saveDownload(
		'npu-audit-' + new Date().toISOString().slice(0, 10) + '.csv',
		new Blob(
			[
				'\uFEFF',
				lines
					.map(function (line) {
						return line.map(csvCell).join(',');
					})
					.join('\r\n') + '\r\n',
			],
			{ type: 'text/csv;charset=utf-8' },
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
	var clientTable = find('na-client-table');
	clear(node);
	clear(clientTable);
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
		jumpToStream('client', ip);
	}
	var topByClient = new Map();
	(data.sankey_edges || []).forEach(function (item) {
		if (
			!item.app_name ||
			(topByClient.has(item.client_ip) &&
				n(topByClient.get(item.client_ip).hits) >= n(item.hits))
		)
			return;
		topByClient.set(item.client_ip, item);
	});
	clientTable.appendChild(
		table(
			[
				_('LAN client'),
				_('Top application'),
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
							clientIdentity(data, client.ip),
						),
					]),
					cell(
						topByClient.has(client.ip)
							? appName(topByClient.get(client.ip))
							: '—',
					),
					cell(client.risk_score),
					cell(client.active_flows),
					cell(client.new_flows_win),
					cell(client.uniq_dports),
					cell(client.uniq_dips),
				]);
			}),
		),
	);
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
					el('span', { class: 'na-client-ip' }, [
						clientIdentity(data, client.ip),
					]),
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
				topByClient.has(client.ip)
					? badge(appName(topByClient.get(client.ip)), 'na-app')
					: null,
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
			return pollSnapshot(true);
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
			return pollSnapshot(true);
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
			return pollSnapshot(true);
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
var tabs = [
	['overview', _('Visual overview')],
	['rankings', _('Apps and categories')],
	['stream', _('Audit stream')],
	['clients', _('Client profiles')],
	['rules', _('Rule import and management')],
];

function renderActiveTab(data) {
	switch (state.tab) {
		case 'overview':
			renderPipeline(data);
			renderAnalytics(data);
			renderEvents(data, true);
			break;
		case 'rankings':
			renderRankings(data);
			break;
		case 'stream':
			renderEvents(data);
			break;
		case 'clients':
			renderClients(data);
			renderAlerts(data);
			break;
		case 'rules':
			renderOafFiles(data);
			renderRules(data);
			break;
	}
}
function selectTab(name, focus) {
	state.tab = name;
	tabs.forEach(function (item) {
		var selected = item[0] === name,
			tab = find('na-tab-' + item[0]);
		tab.setAttribute('aria-selected', String(selected));
		tab.tabIndex = selected ? 0 : -1;
		find('na-pane-' + item[0]).hidden = !selected;
	});
	renderActiveTab(state.data);
	if (focus) find('na-tab-' + name).focus();
}
function makeTabs() {
	return el(
		'nav',
		{ class: 'na-tabs', role: 'tablist', 'aria-label': _('Audit views') },
		tabs.map(function (item, index) {
			return button(
				item[1],
				function () {
					selectTab(item[0]);
				},
				{
					id: 'na-tab-' + item[0],
					role: 'tab',
					'aria-controls': 'na-pane-' + item[0],
					keydown: function (event) {
						var next = {
							ArrowRight: index + 1,
							ArrowLeft: index - 1,
							Home: 0,
							End: tabs.length - 1,
						}[event.key];
						if (next == null) return;
						event.preventDefault();
						selectTab(tabs[(next + tabs.length) % tabs.length][0], true);
					},
				},
			);
		}),
	);
}
function pane(name, children) {
	return el(
		'section',
		{
			class: 'na-pane',
			id: 'na-pane-' + name,
			role: 'tabpanel',
			'aria-labelledby': 'na-tab-' + name,
		},
		children,
	);
}
function card(title, children) {
	return el(
		'section',
		{ class: 'na-card na-stack' },
		[el('h2', { class: 'na-title' }, title)].concat(children),
	);
}
function oafCounts(oaf) {
	return _('%s categories · %s apps · %s rules').format(
		num(oaf.cats),
		num(oaf.apps),
		num(oaf.rules),
	);
}
function renderOverviewStrip(data) {
	var values = stats(data),
		oaf = data.oaf || {},
		rings = data.rings || {};
	var latest = state.history[state.history.length - 1] || {};
	var events = data.events || [],
		clients = new Set(),
		hosts = new Set(),
		apps = new Set(),
		categories = new Set();
	events.forEach(function (item) {
		if (item.src_ip) clients.add(item.src_ip);
		if (item.host) hosts.add(item.host);
		if (item.app_name) apps.add(appKey(item));
		if (item.cat_name) categories.add(categoryKey(item));
	});
	function counter(key) {
		return [].concat(values[key] || []).reduce(function (sum, value) {
			return sum + n(value);
		}, 0);
	}
	setText('na-kpi-fe-value', _('%s Mbps').format(fixed(latest.throughput)));
	setText(
		'na-kpi-fe-detail',
		_('RX %s · %s packets').format(
			bytes(counter('gdm_rx_bytes')),
			num(counter('gdm_rx_pkts')),
		),
	);
	setText(
		'na-kpi-fe-extra',
		_('TX %s · %s packets').format(
			bytes(counter('gdm_tx_bytes')),
			num(counter('gdm_tx_pkts')),
		),
	);
	setText('na-kpi-ppe-value', num(values.foe_bound_total));
	setText(
		'na-kpi-ppe-detail',
		'IPv4 ' +
			num(values.foe_v4_bound) +
			' · IPv6 ' +
			num(values.foe_v6_bound) +
			' · ' +
			_('0% ARM DPI'),
	);
	var cores = find('na-kpi-ppe-extra'),
		header = data.hdr || {};
	clear(cores);
	[header.core4_state, header.core5_state, (data.core6 || {}).state].forEach(
		function (status, index) {
			var coreState =
				n(status) === 2
					? _('RUNNING')
					: data.available
						? _('STOPPED')
						: _('UNAVAILABLE');
			cores.appendChild(
				badge(
					_('Core %s').format(index + 4) + ' · ' + coreState,
					n(status) === 2 ? 'ok' : '',
				),
			);
		},
	);
	setText(
		'na-kpi-l7-value',
		_('%s captured events').format(
			num(rings.l7_write_idx == null ? events.length : rings.l7_write_idx),
		),
	);
	setText(
		'na-kpi-l7-detail',
		_('%s clients · %s domains').format(num(clients.size), num(hosts.size)),
	);
	setText(
		'na-kpi-l7-extra',
		'TLS ' +
			num(values.l7_tls) +
			' · QUIC ' +
			num(values.l7_quic) +
			' · HTTP ' +
			num(values.l7_http) +
			' · DNS ' +
			num(values.l7_dns),
	);
	setText(
		'na-kpi-l7-classified',
		_('%s identified apps · %s categories').format(
			num(apps.size),
			num(categories.size),
		),
	);
	setText('na-kpi-oaf-value', oaf.loaded ? _('Loaded') : _('Not imported'));
	setText(
		'na-kpi-oaf-detail',
		oaf.loaded ? oafCounts(oaf) : _('No external rules active'),
	);
	setText(
		'na-kpi-oaf-extra',
		[oaf.has_db ? 'oaf.db' : '', oaf.has_cfg ? 'custom_oaf.cfg' : '']
			.filter(Boolean)
			.join(' · '),
	);
}
function overviewStrip() {
	return el(
		'section',
		{ class: 'na-strip', 'aria-label': _('Hardware and audit summary') },
		[
			['fe', _('Hardware throughput and packets'), '#0d9488'],
			['ppe', _('PPE flows and core status'), '#5266cb'],
			['l7', _('Captured behavior events'), '#b96b09'],
			['oaf', _('Active external OAF rules'), '#be4167'],
		].map(function (item) {
			var prefix = 'na-kpi-' + item[0];
			return el(
				'article',
				{ class: 'na-card na-summary', style: '--na-accent:' + item[2] },
				[
					el('h3', {}, item[1]),
					el('strong', { id: prefix + '-value' }),
					el('small', { id: prefix + '-detail' }),
					el('small', {
						id: prefix + '-extra',
						class: item[0] === 'ppe' ? 'na-pill-line' : '',
					}),
					item[0] === 'l7' ? el('small', { id: prefix + '-classified' }) : null,
				],
			);
		}),
	);
}
function togglePolling() {
	state.paused = !state.paused;
	if (state.paused) poll.remove(pollSnapshot);
	else {
		poll.add(pollSnapshot, 2);
		pollSnapshot(true);
	}
	setText('na-pause', state.paused ? _('Resume refresh') : _('Pause refresh'));
	find('na-pause').setAttribute('aria-pressed', String(state.paused));
	renderStatus(state.data);
}
function pollSnapshot(force) {
	if (document.hidden || (state.paused && force !== true))
		return Promise.resolve();
	if (state.pending) return state.pending;
	state.pending = callSnapshot()
		.then(function (data) {
			state.data = data || {};
			updateControls(state.data.config);
			recordSample(state.data);
			renderStatus(state.data);
			renderOverviewStrip(state.data);
			renderActiveTab(state.data);
		})
		.catch(function () {
			setText(
				'na-connection',
				state.paused
					? _('Snapshot unavailable')
					: _('Snapshot unavailable. Retrying in 2 seconds…'),
			);
		})
		.finally(function () {
			state.pending = null;
		});
	return state.pending;
}

function oafResult(result) {
	if (result && result.ok) return result;
	var messages = {
		'invalid oaf.db': _('Invalid oaf.db'),
		'invalid custom_oaf.cfg': _('Invalid custom_oaf.cfg'),
		'custom_oaf.cfg is missing': _('custom_oaf.cfg is missing'),
		'OAF file is too large': _('OAF file is too large'),
		'could not hot-reload OAF rules': _('Could not hot-reload OAF rules'),
		'audit configuration busy': _('Audit configuration is busy. Try again.'),
	};
	throw new Error(
		result && Object.prototype.hasOwnProperty.call(messages, result.error)
			? messages[result.error]
			: _('OAF operation failed'),
	);
}
function hexBytes(array) {
	return Array.from(array, function (value) {
		return value.toString(16).padStart(2, '0');
	}).join('');
}
async function uploadFile(target, array) {
	var maximum = target === 'db' ? 393216 : 262144,
		chunk = 24576;
	if (array.length > maximum) throw new Error(_('OAF file is too large'));
	for (var offset = 0; offset < array.length; offset += chunk) {
		var end = Math.min(offset + chunk, array.length);
		var result = oafResult(
			await callUpload(
				target,
				offset ? 'append' : 'start',
				hexBytes(array.subarray(offset, end)),
			),
		);
		if (result.size !== end)
			throw new Error(_('OAF transfer changed. Try again.'));
		setText(
			'na-transfer-' + target,
			_('Transferred %s / %s').format(bytes(end), bytes(array.length)),
		);
	}
	if (!array.length) oafResult(await callUpload(target, 'start', ''));
	return oafResult(await callUpload(target, 'commit', ''));
}
async function readFile(target) {
	var size,
		offset = 0,
		array;
	var maximum = target === 'db' ? 393216 : 262144;
	var length = 16384;
	while (true) {
		var result = oafResult(await callRead(target, offset, length));
		if (!result.exists) throw new Error(_('OAF file does not exist'));
		if (size === undefined) {
			size = result.size;
			if (!Number.isInteger(size) || size < 0 || size > maximum)
				throw new Error(_('OAF file is too large'));
			array = new Uint8Array(size);
		}
		var hex = result.hex;
		if (
			result.size !== size ||
			result.offset !== offset ||
			typeof hex !== 'string' ||
			!/^[0-9a-f]*$/i.test(hex) ||
			hex.length !== Math.min(length, size - offset) * 2
		)
			throw new Error(_('OAF transfer changed. Try again.'));
		for (var index = 0; index < hex.length; index += 2)
			array[offset++] = parseInt(hex.slice(index, index + 2), 16);
		setText(
			'na-transfer-' + target,
			_('Transferred %s / %s').format(bytes(offset), bytes(size)),
		);
		if (offset === size) return array;
		if (result.eof) throw new Error(_('OAF transfer changed. Try again.'));
	}
}
function updateFileButtons() {
	if (!state.root) return;
	var files = state.data.oaf_files || {};
	state.root
		.querySelectorAll('.na-file-actions .na-btn')
		.forEach(function (node) {
			var required = node.dataset.file;
			node.disabled =
				state.fileBusy || (required ? !files[required + '_exists'] : false);
		});
}
async function fileAction(target, action) {
	if (state.fileBusy) return;
	state.fileBusy = true;
	updateFileButtons();
	setText('na-transfer-' + target, _('Working…'));
	try {
		var completed = await action();
		setText('na-transfer-' + target, completed === false ? '' : _('Complete'));
		if (completed === false) return;
		await state.pending;
		await pollSnapshot(true);
	} catch (error) {
		setText('na-transfer-' + target, _('OAF operation failed'));
		notify(error.message || _('OAF operation failed'), 'error');
	} finally {
		state.fileBusy = false;
		updateFileButtons();
	}
}
function setCfg(value) {
	find('na-cfg-editor').value = value;
	state.cfgDirty = false;
	setText('na-cfg-dirty', '');
}
function canReplaceCfg() {
	return (
		!state.cfgDirty || window.confirm(_('Discard unsaved custom rule edits?'))
	);
}
function decodeCfg(raw) {
	try {
		return new TextDecoder('utf-8', { fatal: true }).decode(raw);
	} catch (error) {
		throw new Error(_('Custom rules must use UTF-8'));
	}
}
function renderOafFiles(data) {
	var files = data.oaf_files || {},
		oaf = data.oaf || {};
	setText(
		'na-db-status',
		!files.db_exists
			? _('Not imported')
			: oaf.has_db && oaf.loaded
				? _('Loaded: %s · %s').format(oafCounts(oaf), bytes(files.db_size))
				: _('On disk: %s').format(bytes(files.db_size)),
	);
	setText(
		'na-db-generation',
		oaf.has_db ? _('Active generation: %s').format(num(oaf.gen)) : '',
	);
	setText(
		'na-cfg-status',
		files.cfg_exists
			? (oaf.has_cfg ? _('Loaded: %s') : _('On disk: %s')).format(
					bytes(files.cfg_size),
				)
			: _('Not imported'),
	);
	updateFileButtons();
}
function ruleFileCard(target) {
	var database = target === 'db',
		filename = database ? 'oaf.db' : 'custom_oaf.cfg';
	var input = el('input', {
		type: 'file',
		accept: database ? '.db,.bin' : '.cfg,.txt',
		'aria-label': _('Select %s file').format(filename),
	});
	function action(label, task, required) {
		return button(
			label,
			function () {
				return fileAction(target, task);
			},
			required ? { 'data-file': required } : {},
		);
	}
	var upload = action(
		_('Upload and hot-load %s').format(filename),
		async function () {
			var file = input.files[0];
			if (!file) throw new Error(_('Select a file first'));
			if (file.size > (database ? 393216 : 262144))
				throw new Error(_('OAF file is too large'));
			if (!database && !canReplaceCfg()) return false;
			var revision = state.fileRevision;
			var raw = new Uint8Array(await file.arrayBuffer());
			var content = database ? '' : decodeCfg(raw);
			await uploadFile(target, raw);
			if (!database && revision === state.fileRevision) setCfg(content);
			input.value = '';
		},
	);
	var clearFile = action(
		_('Clear %s').format(filename),
		async function () {
			if (
				!window.confirm(
					_('Remove %s and hot-reload the remaining rules?').format(filename),
				) ||
				(!database && !canReplaceCfg())
			)
				return false;
			var revision = state.fileRevision;
			oafResult(await callClear(target));
			if (!database && revision === state.fileRevision) setCfg('');
		},
		target,
	);
	var controls = [input, upload];
	if (database)
		controls.push(
			action(
				_('Compile oaf.db from custom rules'),
				async function () {
					oafResult(await callCompile());
				},
				'cfg',
			),
			action(
				_('Download oaf.db'),
				async function () {
					saveDownload(
						filename,
						new Blob([await readFile(target)], {
							type: 'application/octet-stream',
						}),
					);
				},
				'db',
			),
		);
	controls.push(clearFile);
	var contents = [
		el('strong', { id: 'na-' + target + '-status' }),
		database ? el('span', { class: 'na-meta', id: 'na-db-generation' }) : null,
		el('div', { class: 'na-toolbar-group na-file-actions' }, controls),
		el('span', {
			class: 'na-transfer',
			id: 'na-transfer-' + target,
			role: 'status',
		}),
	];
	if (!database)
		contents.push(
			el('details', {}, [
				el('summary', {}, _('UTF-8 rule editor')),
				el('textarea', {
					class: 'na-rule-editor',
					id: 'na-cfg-editor',
					spellcheck: 'false',
					'aria-label': _('UTF-8 rule editor'),
					input: function () {
						state.cfgDirty = true;
						state.fileRevision++;
						setText('na-cfg-dirty', _('Unsaved changes'));
					},
				}),
				el('div', { class: 'na-toolbar-group na-file-actions' }, [
					action(
						_('Load current rules'),
						async function () {
							if (!canReplaceCfg()) return false;
							var revision = state.fileRevision;
							var content = decodeCfg(await readFile(target));
							if (revision === state.fileRevision) setCfg(content);
						},
						'cfg',
					),
					action(_('Save and hot-reload to NPU'), async function () {
						var revision = state.fileRevision,
							content = find('na-cfg-editor').value;
						await uploadFile(target, new TextEncoder().encode(content));
						if (revision === state.fileRevision) setCfg(content);
					}),
					el('span', { class: 'na-dirty', id: 'na-cfg-dirty' }),
				]),
			]),
		);
	return card(
		database
			? _('External compiled rules (oaf.db)')
			: _('Custom text rules (custom_oaf.cfg)'),
		contents,
	);
}

function dashboard(data) {
	var cfg = data.config || {};
	return el('div', { class: 'cbi-map na-root' }, [
		el('style', {}, css),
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
				button(_('Pause refresh'), togglePolling, {
					id: 'na-pause',
					'aria-pressed': 'false',
				}),
				button(_('Refresh now'), function () {
					return pollSnapshot(true);
				}),
				button(_('Export CSV'), exportCsv),
			]),
		]),
		overviewStrip(),
		makeTabs(),
		pane('overview', [
			el('details', { class: 'na-card' }, [
				el('summary', { class: 'na-title' }, _('Auditor controls')),
				el('div', { class: 'na-toolbar na-block' }, [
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
					el('div', { id: 'na-category-overview' }, [
						el('h2', { class: 'na-title' }, _('OAF category distribution')),
						el('div', { class: 'na-donut-wrap' }, [
							el('div', { id: 'na-category-donut', class: 'na-donut' }),
							el('div', {
								id: 'na-category-legend',
								class: 'na-legend na-category-legend',
							}),
						]),
					]),
					el('div', { id: 'na-category-prompt' }, [
						button(
							_('No OAF rules imported · Open rule center'),
							function () {
								selectTab('rules', true);
							},
							{ class: 'na-legend-item na-selected' },
						),
					]),
					el(
						'h2',
						{ class: 'na-title na-block' },
						_('L7 protocol distribution'),
					),
					el('div', { class: 'na-donut-wrap' }, [
						el('div', { id: 'na-donut', class: 'na-donut' }),
						el('div', { id: 'na-protocol-legend', class: 'na-legend' }),
					]),
				]),
			]),
			el('section', { class: 'na-grid' }, [
				card(_('Client to application Sankey'), [
					el('div', { id: 'na-sankey', class: 'na-chart-scroll' }),
				]),
				card(_('Stacked event timeline'), [
					el('div', { id: 'na-timeline', class: 'na-chart-scroll' }),
					el(
						'div',
						{ class: 'na-chart-legend' },
						engines.map(function (item) {
							return el('span', { class: 'na-meta' }, [
								el('span', {
									class: 'na-swatch',
									style: 'background:' + item[1],
								}),
								' ' + protocolLabel(item[0]),
							]);
						}),
					),
					el('h3', { class: 'na-title' }, _('Top domains')),
					el('div', { id: 'na-domains', class: 'na-bar-list' }),
				]),
			]),
			card(_('Latest audit events'), [
				el('div', { class: 'na-toolbar-group' }, [
					button(_('Open audit stream'), function () {
						selectTab('stream', true);
					}),
					button(_('Export CSV'), exportCsv),
				]),
				el('div', { id: 'na-preview' }),
			]),
		]),
		pane('rankings', [
			card(_('Category breakdown'), [el('div', { id: 'na-category-table' })]),
			card(_('Top identified apps'), [el('div', { id: 'na-app-table' })]),
		]),
		pane('stream', [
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
							placeholder: _('Search client, domain or app'),
							'aria-label': _('Search client, domain or app'),
							input: function () {
								state.filter = this.value;
								renderEvents(state.data);
							},
						}),
						el(
							'select',
							{
								id: 'na-protocol',
								'aria-label': _('Detection engine'),
								change: function () {
									state.protocol = this.value;
									renderEvents(state.data);
								},
							},
							[option('ALL', _('All protocols'), true)].concat(
								engines.map(function (item) {
									return option(item[0], protocolLabel(item[0]));
								}),
							),
						),
						el('select', {
							id: 'na-category',
							'aria-label': _('Category'),
							change: function () {
								state.category = this.value;
								renderEvents(state.data);
							},
						}),
						el('select', {
							id: 'na-client-filter',
							'aria-label': _('LAN client'),
							change: function () {
								state.client = this.value;
								renderEvents(state.data);
							},
						}),
						button(_('Export CSV'), exportCsv),
					]),
				]),
				el('div', { id: 'na-filters', class: 'na-filter-bar' }),
				el('div', { id: 'na-events' }),
			]),
		]),
		pane('clients', [
			card(_('Active client risk profiles'), [
				el('div', { id: 'na-clients' }),
				el('h3', { class: 'na-title' }, _('Client details')),
				el('div', { id: 'na-client-table' }),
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
		]),
		pane('rules', [
			el(
				'div',
				{ class: 'na-notice' },
				_(
					'Firmware ships with no built-in rules. Import an external database or custom rules as needed.',
				),
			),
			el('div', { class: 'na-grid' }, [
				ruleFileCard('db'),
				ruleFileCard('cfg'),
			]),
			el('section', { class: 'na-card' }, [
				el('div', { class: 'na-toolbar' }, [
					el('div', {}, [
						el('h2', { class: 'na-title' }, _('Core 6 high-risk watchlist')),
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
		renderOverviewStrip(state.data);
		selectTab(state.tab);
		poll.remove(pollSnapshot);
		poll.add(pollSnapshot, 2);
		return state.root;
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
