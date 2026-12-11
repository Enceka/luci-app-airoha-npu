'use strict';
'require view';
'require rpc';
'require ui';
'require airoha_npu.diagnostics as diagnostics';

var read = rpc.declare({ object: 'luci.airoha_npu', method: 'getDiagnostics' });

function text(value) {
	return document.createTextNode(value == null || value === '' ? '—' : String(value));
}

function flag(value) {
	if (value === true || value === 'true' || value === 1 || value === '1') return true;
	if (value === false || value === 'false' || value === 0 || value === '0') return false;
	return null;
}

function badge(label, tone) {
	return E('span', { class: 'nd-badge nd-' + tone }, text(label));
}

function indicator(value, on, off, offTone) {
	var enabled = flag(value);
	if (enabled === null) return badge(_('Unknown'), 'idle');
	return enabled ? badge(on, 'ok') : badge(off, offTone || 'idle');
}

function facts(rows) {
	var cells = [];
	rows.forEach(function (row) {
		cells.push(E('dt', {}, text(row[0])), E('dd', {}, text(row[1])));
	});
	return E('dl', { class: 'nd-facts' }, cells);
}

function moduleCard(title, state, content) {
	return E('section', { class: 'nd-card' }, [
		E('div', { class: 'nd-card-head' }, [E('h3', {}, text(title)), state]),
		content
	]);
}

function rawDetail(label, value) {
	return E('details', { class: 'nd-detail' }, [
		E('summary', {}, text(label)),
		E('pre', {}, text(value))
	]);
}

function fmtRate(kbps) {
	var n = Number(kbps) || 0;
	if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + ' Mbps';
	return n + ' kbps';
}

function exportReport(report) {
	var sys = (report && report.system) || {};
	var board = String(sys.board || 'an7581').replace(/[^a-zA-Z0-9._-]+/g, '_');
	var d = new Date((Number(sys.captured_at) || Math.floor(Date.now() / 1000)) * 1000);
	var p = function (v) { return (v < 10 ? '0' : '') + v; };
	var stamp = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
	var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
	var a = E('a', { href: url, download: 'npu-diagnostics-' + board + '-' + stamp + '.json' });
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function copyReport(report, btn) {
	var payload = JSON.stringify(report, null, 2);
	var done = function (ok) {
		if (ok) {
			var orig = btn.textContent;
			btn.textContent = _('Copied');
			setTimeout(function () { btn.textContent = orig; }, 1800);
		} else {
			ui.addNotification(null, E('p', {}, _('Clipboard unavailable; use Export diagnostics instead.')), 'info');
		}
	};
	if (navigator.clipboard && navigator.clipboard.writeText) {
		navigator.clipboard.writeText(payload).then(function () { done(true); }, function () { done(false); });
	} else {
		try {
			var ta = E('textarea', { style: 'position:fixed;opacity:0' }, payload);
			document.body.appendChild(ta);
			ta.select();
			var ok = document.execCommand('copy');
			ta.remove();
			done(ok);
		} catch (e) {
			done(false);
		}
	}
}

function switchLabel(value) {
	var enabled = flag(value);
	return enabled === null ? _('Unknown') : enabled ? _('Enabled') : _('Disabled');
}

return view.extend({
	load: function () { return L.resolveDefault(read(), null); },
	render: function (report) {
		var sys = report && report.system;
		var actions = [E('button', { class: 'nd-button', type: 'button', click: function () { location.reload(); } }, _('Refresh'))];
		var heading = [E('h2', {}, _('NPU diagnostics'))];
		if (sys) {
			var meta = [sys.board, sys.release, sys.kernel ? ('Linux ' + sys.kernel) : ''];
			if (sys.captured_at) meta.push(new Date(sys.captured_at * 1000).toLocaleString());
			heading.push(E('div', { class: 'nd-meta' }, meta.filter(Boolean).map(function (v) {
				return E('span', {}, text(v));
			})));
			var copyBtn = E('button', { class: 'nd-button', type: 'button', click: function () { copyReport(report, copyBtn); } }, _('Copy diagnostics'));
			actions.push(copyBtn);
			actions.push(E('button', { class: 'nd-button nd-primary', type: 'button', click: function () { exportReport(report); } }, _('Export diagnostics')));
		}
		var nodes = [
			E('link', { rel: 'stylesheet', href: L.resource('airoha_npu/health.css') }),
			E('div', { class: 'nd-header' }, [
				E('div', {}, heading), E('div', { class: 'nd-actions' }, actions)
			])
		];
		var root = E('div', { class: 'nd-root' }, nodes);
		if (!sys) {
			root.appendChild(E('div', { class: 'nd-alert', role: 'alert' }, text(diagnostics.describe({ error: 'transport' }))));
			return root;
		}

		var audit = report.audit || {};
		var hdr = audit.hdr || {};
		var stats = audit.stats || {};
		var oaf = report.oaf || {};
		var sqmWrap = report.sqm || {};
		var sqm = (sqmWrap.status && sqmWrap.status.sqm) || {};
		var sqmCfg = sqmWrap.config || {};
		var cores = Array.isArray(audit.aux) ? audit.aux : [];
		var issues = [];
		function issue(label, message) {
			issues.push(E('li', {}, [E('strong', {}, text(label)), text(message)]));
		}
		if (sys.audit_issue) issue(_('NPU Traffic Audit'), diagnostics.describe({ error: sys.audit_issue }));
		var coreFault = false;
		cores.forEach(function (core) {
			if (Number(core.fault_mcause)) {
				coreFault = true;
				issue(_('Core %s').format(core.core), _('State %s · Fault %s').format(core.state, core.fault_mcause));
			}
		});
		if (Number(sqmCfg.enabled) === 1 && !sqm.active)
			issue(_('NPU Hardware SQM'), _('SQM is enabled in UCI but not active in NPU SHM.'));
		if (Number(sqm.meter_prog_fail) > 0)
			issue(_('NPU Hardware SQM'), _('QDMA ingress meter programming failures: %s').format(sqm.meter_prog_fail));
		if (Number(sqm.foe_rewrite_fail) > 0)
			issue(_('NPU Hardware SQM'), _('FOE rewrite failures: %s').format(sqm.foe_rewrite_fail));
		if (Number(sys.prebind_tap) === 0 && audit.running)
			issue(_('Pre-bind sample ring'), _('nf_flow_prebind_tap missing in nf_flow_table.ko (TCP ClientHello pre-bind capture inactive).'));
		if (Number(sys.prebind_dropped) > 0)
			issue(_('Pre-bind sample ring'), _('Pre-bind sample ring dropped %s packets.').format(sys.prebind_dropped));
		if (sys.qdma_pool_saved && sys.qdma_pool_desc && sys.qdma_pool_saved !== sys.qdma_pool_desc)
			issue(_('QDMA Forwarding Pool'), _('Saved pool (%s) differs from active (%s); reboot required to apply.').format(sys.qdma_pool_saved, sys.qdma_pool_desc));
		var hours = sys.history_hours;
		var collector = flag(sys.history_running);
		var collectorStopped = hours > 0 && collector !== true;
		if (sys.history_error) issue(_('Local history'), sys.history_error);
		if (collectorStopped) issue(_('Collector'), _('Retention is enabled. Check the history service and available storage.'));
		if (issues.length) root.appendChild(E('aside', { class: 'nd-alert' }, [
			E('h3', {}, _('Needs attention')), E('ul', {}, issues)
		]));

		var wanInfo = sys.wan_iface ? (sys.wan_iface + (sys.wan_phys_port ? (' (' + sys.wan_phys_port + ')') : '')) : '—';
		var ppe = moduleCard(_('Packet processing engine (PPE)'), indicator(sys.ppe, _('Ready'), _('Not ready'), 'warn'),
			facts([
				[_('Software flow offloading'), switchLabel(sys.software_offload)],
				[_('Hardware flow offloading'), switchLabel(sys.hardware_offload)],
				[_('PPE bind rate'), sys.ppe_bind_rate || '—'],
				[_('WAN interface'), wanInfo],
				[_('Bound flows (v4 / v6)'), (stats.foe_bound_total != null) ? (stats.foe_bound_total + ' (' + (stats.foe_v4_bound || 0) + ' / ' + (stats.foe_v6_bound || 0) + ')') : '—']
			]));

		var dpiLabel = audit.dpi_mode === 2 ? _('All L4 flows (2)') : audit.dpi_mode === 1 ? _('L7 ports (1)') : audit.dpi_mode === 0 ? _('Off (0)') : '—';
		var oafSummary = oaf.loaded ? (_('%s cats / %s apps / %s rules').format(oaf.cats || 0, oaf.apps || 0, oaf.rules || 0)) : _('Not loaded');
		var prebindSummary = (sys.prebind_cap ? (sys.prebind_fed + ' / ' + sys.prebind_consumed + ' (drop ' + (sys.prebind_dropped || 0) + ')') : '—');
		var auditCard = moduleCard(_('NPU Traffic Audit'), sys.audit_issue || coreFault ? badge(_('Needs attention'), 'warn') :
			indicator(audit.running, _('Running'), _('Stopped')), facts([
				[_('ABI / DPI mode'), (hdr.version ? ('v' + hdr.version) : '—') + ' · ' + dpiLabel],
				[_('RX16 + Pre-bind pkts'), (stats.rx16_pkts != null ? stats.rx16_pkts : '—') + ' · ' + prebindSummary],
				[_('L7 parsed (TLS / HTTP / DNS / QUIC)'), (stats.l7_tls || 0) + ' / ' + (stats.l7_http || 0) + ' / ' + (stats.l7_dns || 0) + ' / ' + (stats.l7_quic || 0)],
				[_('OAF rules / classified'), oafSummary + (oaf.loaded ? (' · ' + (oaf.classified_events || 0)) : '')],
				[_('Flowtable pre-bind tap'), Number(sys.prebind_tap) === 1 ? _('Active') : _('Unavailable')]
			]));
		if (cores.length) {
			var coreList = E('div', { class: 'nd-cores', role: 'group', 'aria-label': _('Auxiliary cores') });
			cores.forEach(function (core) {
				var fault = Number(core.fault_mcause);
				var label = _('State %s · Fault %s').format(core.state == null ? '—' : core.state, core.fault_mcause == null ? '—' : core.fault_mcause);
				coreList.appendChild(E('span', { class: 'nd-core' + (fault ? ' nd-warn' : ''), title: label }, [
					E('strong', {}, text(_('Core %s').format(core.core))),
					E('small', {}, text(!fault && core.state === 2 ? _('Running') : label))
				]));
			});
			auditCard.appendChild(coreList);
		}

		var sqmIssue = (Number(sqmCfg.enabled) === 1 && !sqm.active) || Number(sqm.meter_prog_fail) > 0 || Number(sqm.foe_rewrite_fail) > 0;
		var sqmBadge = sqmIssue ? badge(_('Needs attention'), 'warn') :
			indicator(sqm.active, _('Active') + (sqm.mode_name ? (' · ' + sqm.mode_name) : ''), _('Stopped'));
		var sqmCard = moduleCard(_('NPU Hardware SQM'), sqmBadge, facts([
			[_('Configured bandwidth'), '↓' + fmtRate(sqmCfg.dl_kbps) + ' / ↑' + fmtRate(sqmCfg.ul_kbps)],
			[_('Dynamic bulk caps'), '↓' + fmtRate(sqm.qdma0_bulk_kbps) + ' / ↑' + fmtRate(sqm.ul_bulk_kbps)],
			[_('Hardware WRED (Q0 / Q1)'), (sqm.wred && sqm.wred[0] ? _('ON') : _('OFF')) + ' / ' + (sqm.wred && sqm.wred[1] ? _('ON') : _('OFF'))],
			[_('FOE rewrites / Rev sync / WED skip'), (sqm.foe_rewrite_ok || 0) + ' / ' + (sqm.foe_rev_sync || 0) + ' / ' + (sqm.wed_qid_skipped || 0)],
			[_('Auto-demoted / Meter prog (ok/fail)'), (sqm.auto_demoted || 0) + ' / ' + (sqm.meter_prog_ok || 0) + ' / ' + (sqm.meter_prog_fail || 0)]
		]));

		var poolMismatch = sys.qdma_pool_saved && sys.qdma_pool_desc && sys.qdma_pool_saved !== sys.qdma_pool_desc;
		var qdmaBadge = poolMismatch ? badge(_('Reboot required'), 'warn') :
			(sys.qdma_pool_desc ? badge(sys.qdma_pool_desc + ' (' + (sys.qdma_pool_mode || 'cma') + ')', 'ok') : badge(_('Unknown'), 'idle'));
		var clkMhz = sys.npu_clock_hz ? (Math.round(Number(sys.npu_clock_hz) / 1000000) + ' MHz') : '—';
		var qdmaCard = moduleCard(_('QDMA Forwarding Pool'), qdmaBadge, facts([
			[_('Active / Saved descriptors'), (sys.qdma_pool_desc || '—') + ' / ' + (sys.qdma_pool_saved || sys.qdma_pool_desc || '—')],
			[_('Pool backing mode'), sys.qdma_pool_mode || '—'],
			[_('LMGR free (QDMA0 / QDMA1)'), (sqm.lmgr_free_q0 != null ? sqm.lmgr_free_q0 : '—') + ' / ' + (sqm.lmgr_free_q1 != null ? sqm.lmgr_free_q1 : '—')],
			[_('PSE P7 OQ / NPU clock'), (sqm.pse_p7_oq != null ? ('0x' + Number(sqm.pse_p7_oq).toString(16)) : '—') + ' · ' + clkMhz]
		]));

		var historyState = sys.history_error || collectorStopped ? badge(_('Needs attention'), 'warn') :
			indicator(hours == null ? null : Number(hours) > 0, _('Enabled'), _('Disabled'));
		var historyCard = moduleCard(_('Local history'), historyState, facts([
			[_('Retention (hours)'), hours], [_('Collector'), collector === true ? _('Running') :
				collector === false || hours === 0 ? _('Stopped') : _('Unknown')],
			[_('Available storage'), sys.storage_free_kib != null && sys.storage_free_kib !== '' && Number.isFinite(Number(sys.storage_free_kib)) ?
				(Number(sys.storage_free_kib) / 1024).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' MiB' : '—']
		]));

		root.appendChild(E('div', { class: 'nd-grid' }, [ppe, auditCard, sqmCard, qdmaCard, historyCard]));
		root.appendChild(E('section', { class: 'nd-card nd-details' }, [
			E('h3', {}, _('Diagnostic details')),
			rawDetail(_('QDMA SQM hardware state (/sys/kernel/debug/ppe/sqm_qos)'), sys.sqm_qos_raw),
			rawDetail(_('PPE configuration (/sys/kernel/debug/ppe/config)'), sys.ppe_config),
			rawDetail(_('NPU auxiliary cores (/sys/kernel/debug/airoha_npu_aux/status)'), sys.npu_aux_status),
			rawDetail(_('UCI NPU & SQM configuration (sanitized)'), sys.uci_audit),
			rawDetail(_('Kernel NPU / QDMA / WED log (dmesg)'), sys.dmesg_npu),
			rawDetail(_('Service log'), sys.log),
			rawDetail(_('Package versions'), sys.packages),
			rawDetail(_('Full JSON bundle (exported/shared content)'), JSON.stringify(report, null, 2))
		]));
		return root;
	},
	handleSave: null, handleSaveApply: null, handleReset: null
});
