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

var css =
	'.na-root{--na-bg:var(--surface-color,#fff);--na-sub:var(--surface-muted,#f5f7fa);--na-fg:var(--text-color-highest,#172033);--na-muted:var(--text-color-medium,#64748b);--na-border:var(--border-color,#d8dee9);--na-primary:var(--primary-color-high,#2563eb);display:flex;flex-direction:column;gap:14px;color:var(--na-fg)}.na-card{background:var(--na-bg);border:1px solid var(--na-border);border-radius:10px;padding:14px;min-width:0}.na-title{font-size:15px;font-weight:700;margin:0 0 10px}.na-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.na-grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.na-core{padding:10px;border:1px solid var(--na-border);border-radius:8px;background:var(--na-sub)}.na-core h3{margin:0 0 7px;font-size:13px}.na-badge{display:inline-block;padding:2px 7px;border-radius:99px;font-size:11px;font-weight:700;background:#64748b;color:white}.na-ok{background:#16a34a}.na-warn{background:#d97706}.na-err{background:#dc2626}.na-kpi{font-size:18px;font-weight:700}.na-muted{color:var(--na-muted);font-size:12px}.na-controls{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;align-items:end}.na-field{display:flex;flex-direction:column;gap:4px;font-size:11px;color:var(--na-muted)}.na-field input,.na-field select{height:31px;min-width:0;margin:0;padding:0 7px;background:var(--na-bg);color:var(--na-fg);border:1px solid var(--na-border);border-radius:5px}.na-field input[type=checkbox]{height:18px;width:18px}.na-btn{height:31px;padding:0 11px;border:1px solid var(--na-border);border-radius:5px;background:var(--na-bg);color:var(--na-fg);cursor:pointer}.na-btn-primary{background:var(--na-primary);border-color:var(--na-primary);color:white}.na-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.na-toolbar input,.na-toolbar select{height:30px;margin:0}.na-table{overflow:auto;border:1px solid var(--na-border);border-radius:7px}.na-table table{width:100%;border-collapse:collapse;min-width:760px;font-size:12px}.na-table th,.na-table td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--na-border);white-space:nowrap}.na-table th{background:var(--na-sub);color:var(--na-muted);font-weight:600}.na-table tr:last-child td{border-bottom:0}.na-risk{display:flex;align-items:center;gap:6px;min-width:110px}.na-risk-track{height:7px;flex:1;background:var(--na-border);border-radius:5px;overflow:hidden}.na-risk-fill{height:100%}.na-rule-row input,.na-rule-row select{height:28px;margin:0}.na-rule-row td{vertical-align:middle}.na-notice{padding:15px;border-left:4px solid var(--na-primary);background:var(--na-sub);border-radius:6px}@media(max-width:900px){.na-grid,.na-grid4,.na-controls{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.na-grid,.na-grid4,.na-controls{grid-template-columns:1fr}}';

css +=
	'\
.na-root{min-width:0;--na-bg:var(--surface-color,var(--background-color-high,#fff));--na-sub:var(--surface-muted,var(--background-color-medium,#f5f7fa))}\
.na-root *{box-sizing:border-box}.na-root input,.na-root select{max-width:100%;background:var(--na-bg);color:var(--na-fg);border-color:var(--na-border)}\
.na-table table{margin:0;background:var(--na-bg);color:var(--na-fg)}.na-table tr,.na-table td{background:transparent;color:inherit}\
.na-risk-fill{display:block}.na-quic{background:#7e22ce}.na-ok{background:#15803d}.na-warn{background:#a85a05}.na-err{background:#b91c1c}.na-btn:disabled{opacity:.55;cursor:wait}\
.na-core{font-size:12px;line-height:1.7}.na-pills{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.na-table .na-host{white-space:normal;overflow-wrap:anywhere;min-width:160px}\
@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}}\
:root[data-argon-mode="dark"] .na-root,[data-darkmode="true"] .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}';

var state = {
	data: {},
	configDirty: false,
	rulesDirty: false,
	configRevision: 0,
	rulesRevision: 0,
	filter: '',
	protocol: 'ALL',
	root: null,
};
function configEdited() {
	state.configDirty = true;
	state.configRevision++;
}
function rulesEdited() {
	state.rulesDirty = true;
	state.rulesRevision++;
}
function notify(message, type) {
	ui.addNotification(null, E('p', {}, message), type || 'info');
}
function find(id) {
	return state.root && state.root.querySelector('#' + id);
}
function text(value) {
	return value === undefined || value === null ? '' : String(value);
}
function el(tag, attrs, children) {
	var node = E(tag, attrs || {}, children == null ? [] : children);
	return node;
}
function cell(value, cls) {
	return el('td', cls ? { class: cls } : {}, text(value));
}
function badge(value, cls) {
	return el('span', { class: 'na-badge ' + (cls || '') }, text(value));
}
function clear(node) {
	while (node.firstChild) node.removeChild(node.firstChild);
}
function setText(id, value) {
	var node = find(id);
	if (node) node.textContent = text(value);
}
function num(value) {
	return Number(value || 0).toLocaleString();
}
function statusBadge(stateValue) {
	return badge(
		Number(stateValue) === 2
			? _('RUNNING')
			: Number(stateValue) === 3
				? _('STOPPED')
				: _('STARTING'),
		Number(stateValue) === 2 ? 'na-ok' : 'na-warn',
	);
}
function table(headers, rows) {
	if (!rows.length)
		rows = [
			el('tr', {}, [
				el(
					'td',
					{ colspan: headers.length, class: 'na-muted' },
					_('No entries'),
				),
			]),
		];
	return el('div', { class: 'na-table' }, [
		el('table', {}, [
			el('thead', {}, [
				el(
					'tr',
					{},
					headers.map(function (h) {
						return el('th', {}, h);
					}),
				),
			]),
			el('tbody', {}, rows),
		]),
	]);
}
function controlInput(id, label, value, type) {
	var range =
		id === 'na-flood' ? [16, 4096] : id === 'na-samples' ? [1, 64] : [5, 255];
	return el('label', { class: 'na-field' }, [
		label,
		el('input', {
			id: id,
			type: type || 'number',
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
		dpi_mode: Number(find('na-dpi').value),
		port_scan_thresh: Number(find('na-port').value),
		fanout_thresh: Number(find('na-fanout').value),
		flow_flood_thresh: Number(find('na-flood').value),
		max_sample_pkts: Number(find('na-samples').value),
	};
}
function updateControls(cfg) {
	if (
		state.configDirty ||
		(state.root &&
			state.root.querySelector('.na-controls').contains(document.activeElement))
	)
		return;
	cfg = cfg || {};
	var enabled = find('na-enabled');
	if (enabled) enabled.checked = Number(cfg.enabled) === 1;
	[
		['na-dpi', cfg.dpi_mode],
		['na-port', cfg.port_scan_thresh],
		['na-fanout', cfg.fanout_thresh],
		['na-flood', cfg.flow_flood_thresh],
		['na-samples', cfg.max_sample_pkts],
	].forEach(function (pair) {
		var node = find(pair[0]);
		if (node && pair[1] !== undefined) node.value = pair[1];
	});
}
function coreCard(id, title, body) {
	return el('div', { class: 'na-core' }, [
		el('h3', {}, [title, ' ', el('span', { id: id + '-state' }, '')]),
		el('div', { id: id + '-body' }, body || ''),
	]);
}
function renderCores(data) {
	var hdr = data.hdr || {},
		stats = data.stats || {},
		c6 = data.core6 || {},
		node;
	[
		['na-c4-state', hdr.core4_state],
		['na-c5-state', hdr.core5_state],
		['na-c6-state', c6.state],
	].forEach(function (pair) {
		node = find(pair[0]);
		if (node) {
			clear(node);
			node.appendChild(statusBadge(pair[1]));
		}
	});
	setText(
		'na-c4-body',
		_(
			'Heartbeat %s · scans %s · FOE %s (v4 %s / v6 %s) · clients %s · alerts %s',
		).format(
			num(hdr.core4_heartbeat),
			num(hdr.core4_scans),
			num(stats.foe_bound_total),
			num(stats.foe_v4_bound),
			num(stats.foe_v6_bound),
			num(stats.active_clients),
			num(stats.alerts_total),
		),
	);
	setText(
		'na-c5-body',
		_(
			'RX16 %s (drops %s) · QDMA0 DMA/CPU %s/%s · DPI cleared %s · FOE marked %s',
		).format(
			num(stats.rx16_pkts),
			num(stats.rx16_drops),
			num(stats.rx16_q0_dma),
			num(stats.rx16_q0_cpu),
			num(stats.dpi_clears_ok),
			num(stats.foe_dpi_marked),
		),
	);
	setText(
		'na-c6-body',
		_('Rules %s · generation %s · hits %s · loops %s').format(
			num(c6.rules_active),
			num(c6.rules_gen),
			num(c6.rule_hits_total),
			num(c6.loops),
		),
	);
	var protocols = find('na-protos');
	if (protocols) {
		clear(protocols);
		[
			['TLS', stats.l7_tls],
			['QUIC', stats.l7_quic],
			['HTTP', stats.l7_http],
			['DNS', stats.l7_dns],
		].forEach(function (pair) {
			protocols.appendChild(
				badge(
					pair[0] + ' ' + num(pair[1]),
					pair[0] === 'QUIC' ? 'na-quic' : '',
				),
			);
		});
	}
}
function renderEvents(data) {
	var node = find('na-events');
	if (!node) return;
	clear(node);
	var events = (data.events || []).filter(function (event) {
		var hay = (
			event.src_ip +
			' ' +
			event.dst_ip +
			' ' +
			event.host
		).toLowerCase();
		return (
			(!state.filter || hay.indexOf(state.filter.toLowerCase()) >= 0) &&
			(state.protocol === 'ALL' || event.l7 === state.protocol)
		);
	});
	var rows = events
		.sort(function (a, b) {
			return b.seq - a.seq;
		})
		.map(function (event) {
			return el('tr', {}, [
				cell(event.seq),
				cell(event.src_ip + ':' + event.src_port),
				cell(event.dst_ip + ':' + event.dst_port),
				el('td', {}, [
					badge(
						event.l7 === 'QUIC_SNI' && event.sni_decrypted
							? _('QUIC SNI · decrypted')
							: event.l7,
						event.l7 === 'QUIC_SNI' && event.sni_decrypted ? 'na-quic' : '',
					),
				]),
				cell(event.host || '—', 'na-host'),
				el('td', {}, [
					badge(
						event.dpi_cleared ? _('CLEARED') : _('PENDING'),
						event.dpi_cleared ? 'na-ok' : 'na-warn',
					),
				]),
			]);
		});
	node.appendChild(
		table(
			[
				_('Seq'),
				_('Client'),
				_('Destination'),
				_('Protocol'),
				_('Domain / Host'),
				_('DPI Cleared'),
			],
			rows,
		),
	);
}
function renderClients(data) {
	var node = find('na-clients');
	if (!node) return;
	clear(node);
	var clients = (data.clients || []).slice().sort(function (a, b) {
		return (
			(b.risk_score || 0) - (a.risk_score || 0) ||
			(b.active_flows || 0) - (a.active_flows || 0)
		);
	});
	var rows = clients.map(function (client) {
		var score = Number(client.risk_score || 0),
			color = score >= 70 ? '#dc2626' : score >= 30 ? '#d97706' : '#16a34a';
		return el('tr', {}, [
			cell(client.ip),
			cell(client.active_flows),
			cell(client.new_flows_win),
			cell(client.uniq_dports),
			cell(client.uniq_dips),
			el('td', {}, [
				el('div', { class: 'na-risk' }, [
					el('span', {}, score),
					el('span', { class: 'na-risk-track' }, [
						el('span', {
							class: 'na-risk-fill',
							style: 'width:' + Math.min(score, 100) + '%;background:' + color,
						}),
					]),
				]),
			]),
			cell(
				_('Scan %s · Fanout %s · Flood %s · Watchlist %s').format(
					client.port_scan_hits || 0,
					client.high_fanout_hits || 0,
					client.flow_flood_hits || 0,
					client.watch_hits || 0,
				),
			),
		]);
	});
	node.appendChild(
		table(
			[
				_('Client IP'),
				_('Active Flows'),
				_('5s New Flows'),
				_('Unique Ports'),
				_('Unique IPs'),
				_('Risk Score'),
				_('Hits'),
			],
			rows,
		),
	);
}
function renderAlerts(data) {
	var a = find('na-alerts'),
		h = find('na-hits');
	if (!a || !h) return;
	clear(a);
	clear(h);
	a.appendChild(
		table(
			[
				_('Seq'),
				_('Type'),
				_('Client IP'),
				_('Metric / Threshold'),
				_('Sample Target'),
				_('Active Flows'),
			],
			(data.alerts || []).map(function (alert) {
				return el('tr', {}, [
					cell(alert.seq),
					cell(alert.type),
					cell(alert.client_ip),
					cell(alert.metric + ' / ' + alert.threshold),
					cell(alert.sample_dst_ip + ':' + alert.sample_dst_port),
					cell(alert.active_flows),
				]);
			}),
		),
	);
	h.appendChild(
		table(
			[
				_('Seq'),
				_('Severity'),
				_('Client IP'),
				_('Matched Host'),
				_('Destination'),
				_('Rule #'),
			],
			(data.rule_hits || []).map(function (hit) {
				var sev =
					hit.severity === 3 ? 'HIGH' : hit.severity === 2 ? 'MED' : 'LOW';
				return el('tr', {}, [
					cell(hit.seq),
					el('td', {}, [
						badge(
							sev,
							sev === 'HIGH' ? 'na-err' : sev === 'MED' ? 'na-warn' : 'na-ok',
						),
					]),
					cell(hit.client_ip),
					cell(hit.host, 'na-host'),
					cell(hit.dst_ip + ':' + hit.dst_port),
					cell(hit.rule_idx),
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
				checked: Number(rule.enabled) === 1,
				change: rulesEdited,
			}),
		]),
		el('td', {}, [
			el(
				'select',
				{
					class: 'na-rule-type',
					change: rulesEdited,
				},
				['suffix', 'exact', 'ip', 'port'].map(function (value) {
					return el(
						'option',
						{ value: value, selected: value === rule.type },
						value,
					);
				}),
			),
		]),
		el('td', {}, [
			el(
				'select',
				{
					class: 'na-rule-severity',
					change: rulesEdited,
				},
				['low', 'med', 'high'].map(function (value) {
					return el(
						'option',
						{ value: value, selected: value === rule.severity },
						value,
					);
				}),
			),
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
function renderRules(data) {
	var body = find('na-rules-body');
	if (!body) return;
	if (!state.rulesDirty && !body.contains(document.activeElement)) {
		clear(body);
		(data.uci_rules || []).forEach(function (rule) {
			body.appendChild(ruleRow(rule));
		});
	}
	var liveIndex = 0;
	Array.prototype.forEach.call(body.querySelectorAll('tr'), function (row) {
		var configured = readRule(row),
			live;
		if (configured.enabled) live = (data.rules || [])[liveIndex++];
		var type = { suffix: 1, exact: 2, ip: 3, port: 4 }[configured.type];
		var sameValue =
			live &&
			(type < 3
				? live.domain === configured.value
				: type === 4
					? String(live.port) === configured.value
					: !state.rulesDirty);
		row.querySelector('.na-rule-matches').textContent =
			!state.rulesDirty && live && live.type === type && sameValue
				? num(live.match_count)
				: '—';
	});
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
function pollSnapshot() {
	if (document.hidden) return Promise.resolve();
	return callSnapshot()
		.then(function (data) {
			state.data = data || {};
			updateControls(state.data.config);
			renderCores(state.data);
			renderEvents(state.data);
			renderClients(state.data);
			renderAlerts(state.data);
			renderRules(state.data);
			setText('na-connection', _('Live · 3s'));
		})
		.catch(function (error) {
			setText('na-connection', _('Snapshot failed: %s').format(error.message));
		});
}
function saveConfig(button) {
	var invalid = state.root.querySelector('.na-controls input:invalid');
	if (invalid) {
		invalid.reportValidity();
		return;
	}
	var revision = state.configRevision,
		cfg = readConfig();
	button.disabled = true;
	return callConfig(
		cfg.enabled,
		cfg.dpi_mode,
		cfg.port_scan_thresh,
		cfg.fanout_thresh,
		cfg.flow_flood_thresh,
		cfg.max_sample_pkts,
	)
		.then(function (result) {
			if (!result || !result.ok)
				throw new Error((result && result.error) || _('Save failed'));
			if (revision === state.configRevision) state.configDirty = false;
			notify(_('Auditor settings applied'));
			return pollSnapshot();
		})
		.catch(function (error) {
			notify(error.message, 'error');
		})
		.finally(function () {
			button.disabled = false;
		});
}
function saveRules(button) {
	var revision = state.rulesRevision;
	button.disabled = true;
	return callRules(readRules())
		.then(function (result) {
			if (!result || !result.ok)
				throw new Error((result && result.error) || _('Rules rejected'));
			if (revision === state.rulesRevision) state.rulesDirty = false;
			notify(
				result.hot_reloaded
					? _('Rules saved and hot-reloaded')
					: _('Rules saved'),
			);
			return pollSnapshot();
		})
		.catch(function (error) {
			notify(error.message, 'error');
		})
		.finally(function () {
			button.disabled = false;
		});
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
		state.configDirty = state.rulesDirty = false;
		state.configRevision = state.rulesRevision = 0;
		state.data = data || {};
		if (state.data.available !== true)
			return el('div', { class: 'cbi-map na-root' }, [
				el('style', {}, css),
				el('div', { class: 'na-card na-notice' }, [
					el('h2', { class: 'na-title' }, _('NPU Traffic Audit')),
					_(
						'This view requires the AN7581 AMP idle-core kernel and the airoha-npu-audit package.',
					),
				]),
			]);
		var cfg = state.data.config || {};
		var root = el('div', { class: 'cbi-map na-root' }, [
			el('style', {}, css),
			el('div', { class: 'na-card' }, [
				el('h2', { class: 'na-title' }, _('NPU Traffic Audit')),
				el('div', { id: 'na-connection', class: 'na-muted' }, _('Live · 3s')),
				el('div', { class: 'na-controls' }, [
					el('label', { class: 'na-field' }, [
						_('Enable Auditor'),
						el('input', {
							id: 'na-enabled',
							type: 'checkbox',
							checked: Number(cfg.enabled) === 1,
							change: configEdited,
						}),
					]),
					el('label', { class: 'na-field' }, [
						_('DPI Mode'),
						el(
							'select',
							{
								id: 'na-dpi',
								change: configEdited,
							},
							[
								el(
									'option',
									{ value: 1, selected: Number(cfg.dpi_mode) === 1 },
									_('L7 Ports: 53/80/443/8080/8443'),
								),
								el(
									'option',
									{ value: 2, selected: Number(cfg.dpi_mode) === 2 },
									_('All Bound Flows'),
								),
								el(
									'option',
									{ value: 0, selected: Number(cfg.dpi_mode) === 0 },
									_('Off'),
								),
							],
						),
					]),
					controlInput('na-port', _('Port Scan'), cfg.port_scan_thresh),
					controlInput('na-fanout', _('Fanout'), cfg.fanout_thresh),
					controlInput('na-flood', _('Flow Flood'), cfg.flow_flood_thresh),
					controlInput('na-samples', _('Max Sample Pkts'), cfg.max_sample_pkts),
					el(
						'button',
						{
							class: 'na-btn na-btn-primary',
							type: 'button',
							click: function () {
								return saveConfig(this);
							},
						},
						_('Save & Apply'),
					),
				]),
			]),
			el('div', { class: 'na-card' }, [
				el('h2', { class: 'na-title' }, _('3-Core Hardware Telemetry')),
				el('div', { class: 'na-grid' }, [
					coreCard('na-c4', _('Core 4 · L3/L4 Engine')),
					coreCard('na-c5', _('Core 5 · L7 DPI Engine')),
					coreCard('na-c6', _('Core 6 · Rule & Risk Engine')),
				]),
				el('div', { id: 'na-protos', class: 'na-pills' }),
			]),
			el('div', { class: 'na-card' }, [
				el('div', { class: 'na-toolbar' }, [
					el('h2', { class: 'na-title' }, _('Live L7 Domain Stream')),
					el('span', {}, [
						el('input', {
							placeholder: _('Search IP or domain'),
							input: function () {
								state.filter = this.value;
								renderEvents(state.data);
							},
						}),
						el(
							'select',
							{
								change: function () {
									state.protocol = this.value;
									renderEvents(state.data);
								},
							},
							[
								'ALL',
								'TLS_SNI',
								'QUIC_SNI',
								'QUIC_INIT',
								'HTTP_HOST',
								'DNS_QUERY',
							].map(function (value) {
								return el(
									'option',
									{ value: value },
									value === 'ALL' ? _('All') : value,
								);
							}),
						),
					]),
				]),
				el('div', { id: 'na-events' }),
			]),
			el('div', { class: 'na-card' }, [
				el(
					'h2',
					{ class: 'na-title' },
					_('Client Behavior & Core 6 Risk Profiles'),
				),
				el('div', { id: 'na-clients' }),
			]),
			el('div', { class: 'na-card' }, [
				el('h2', { class: 'na-title' }, _('Alerts & Watchlist Hits')),
				el('div', { class: 'na-grid' }, [
					el('div', {}, [
						el('h3', {}, _('Core 6 Watchlist Rule Hits')),
						el('div', { id: 'na-hits' }),
					]),
					el('div', {}, [
						el('h3', {}, _('Core 4 Anomaly Alerts')),
						el('div', { id: 'na-alerts' }),
					]),
				]),
			]),
			el('div', { class: 'na-card' }, [
				el('div', { class: 'na-toolbar' }, [
					el('h2', { class: 'na-title' }, _('Interactive Watchlist Rules')),
					el('span', {}, [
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
										ruleRow(
											{
												enabled: 1,
												type: 'suffix',
												severity: 'med',
												value: '',
											},
											0,
										),
									);
									rulesEdited();
								},
							},
							_('Add Row'),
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
							_('Save & Hot-Reload Rules'),
						),
					]),
				]),
				el('div', { id: 'na-rules-table', class: 'na-table' }, [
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
		state.root = root;
		renderCores(state.data);
		renderEvents(state.data);
		renderClients(state.data);
		renderAlerts(state.data);
		renderRules(state.data);
		poll.remove(pollSnapshot);
		poll.add(pollSnapshot, 3);
		return root;
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
