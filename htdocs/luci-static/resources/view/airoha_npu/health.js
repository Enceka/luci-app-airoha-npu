'use strict';
'require view';
'require rpc';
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

function exportReport(report) {
	var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
	var a = E('a', { href: url, download: 'npu-diagnostics.json' });
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function switchLabel(value) {
	var enabled = flag(value);
	return enabled === null ? _('Unknown') : enabled ? _('Enabled') : _('Disabled');
}

function rate(kbps) {
	return Number.isFinite(kbps) ? (kbps / 1000).toLocaleString() + ' Mbps' : '—';
}

return view.extend({
	load: function () { return L.resolveDefault(read(), null); },
	render: function (report) {
		var sys = report && report.system;
		var actions = [E('button', { class: 'nd-button', type: 'button', click: function () { location.reload(); } }, _('Refresh'))];
		var heading = [E('h2', {}, _('NPU diagnostics'))];
		if (sys) {
			var meta = [sys.board, sys.release];
			if (sys.captured_at) meta.push(new Date(sys.captured_at * 1000).toLocaleString());
			heading.push(E('div', { class: 'nd-meta' }, meta.filter(Boolean).map(function (v) {
				return E('span', {}, text(v));
			})));
			actions.push(E('button', { class: 'nd-button nd-primary', type: 'button', click: function () { exportReport(report); } }, _('Export diagnostics')));
		}
		var nodes = [
			E('link', { rel: 'stylesheet', href: L.resource('airoha_npu/health.css') }),
			E('header', { class: 'nd-header' }, [
				E('div', {}, heading), E('div', { class: 'nd-actions' }, actions)
			])
		];
		var root = E('div', { class: 'nd-root' }, nodes);
		if (!sys) {
			root.appendChild(E('div', { class: 'nd-alert', role: 'alert' }, text(diagnostics.describe({ error: 'transport' }))));
			return root;
		}

		var audit = report.audit || {}, sqm = report.sqm || {}, live = sqm.sqm || {};
		var cores = Array.isArray(audit.aux) ? audit.aux : [];
		var issues = [];
		function issue(label, message) {
			issues.push(E('li', {}, [E('strong', {}, text(label)), text(message)]));
		}
		var sqmIssue = sqm.issue || sys.sqm_issue;
		if (sys.audit_issue) issue(_('NPU Traffic Audit'), diagnostics.describe({ error: sys.audit_issue }));
		if (sqmIssue && sqmIssue !== sys.audit_issue) issue(_('NPU Hardware SQM'), diagnostics.describe({ error: sqmIssue }));
		var coreFault = false;
		cores.forEach(function (core) {
			if (Number(core.fault_mcause)) {
				coreFault = true;
				issue(_('Core %s').format(core.core), _('State %s · Fault %s').format(core.state, core.fault_mcause));
			}
		});
		var hours = sys.history_hours;
		var collector = flag(sys.history_running);
		var collectorStopped = hours > 0 && collector !== true;
		if (sys.history_error) issue(_('Local history'), sys.history_error);
		if (collectorStopped) issue(_('Collector'), _('Retention is enabled. Check the history service and available storage.'));
		if (issues.length) root.appendChild(E('aside', { class: 'nd-alert' }, [
			E('h3', {}, _('Needs attention')), E('ul', {}, issues)
		]));

		var ppe = moduleCard(_('Packet processing engine (PPE)'), indicator(sys.ppe, _('Ready'), _('Not ready'), 'warn'),
			facts([[_('Software flow offloading'), switchLabel(sys.software_offload)], [_('Hardware flow offloading'), switchLabel(sys.hardware_offload)]]));
		var auditCard = moduleCard(_('NPU Traffic Audit'), sys.audit_issue || coreFault ? badge(_('Needs attention'), 'warn') :
			indicator(audit.running, _('Running'), _('Stopped')), facts([[_('Event ring capacity'), (audit.rings || {}).l7_capacity]]));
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
		var sqmCard = moduleCard(_('NPU Hardware SQM'), sqmIssue ? badge(_('Needs attention'), 'warn') :
			indicator(live.active, _('Running'), _('Stopped')), facts([
				[_('Upload limit'), rate(live.ul_kbps)], [_('Download limit'), rate(live.dl_kbps)]
			]));
		var historyState = sys.history_error || collectorStopped ? badge(_('Needs attention'), 'warn') :
			indicator(hours == null ? null : Number(hours) > 0, _('Enabled'), _('Disabled'));
		var historyCard = moduleCard(_('Local history'), historyState, facts([
			[_('Retention (hours)'), hours], [_('Collector'), collector === true ? _('Running') :
				collector === false || hours === 0 ? _('Stopped') : _('Unknown')],
			[_('Available storage'), sys.storage_free_kib != null && sys.storage_free_kib !== '' && Number.isFinite(Number(sys.storage_free_kib)) ?
				(Number(sys.storage_free_kib) / 1024).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' MiB' : '—']
		]));
		root.appendChild(E('div', { class: 'nd-grid' }, [ppe, auditCard, sqmCard, historyCard]));
		root.appendChild(E('section', { class: 'nd-card nd-details' }, [
			E('h3', {}, _('Diagnostic details')),
			rawDetail(_('Service log'), sys.log),
			rawDetail(_('QDMA registers'), (sqm.qos_regs || '').split('|').filter(Boolean).join('\n')),
			rawDetail(_('Package versions'), sys.packages)
		]));
		return root;
	},
	handleSave: null, handleSaveApply: null, handleReset: null
});
