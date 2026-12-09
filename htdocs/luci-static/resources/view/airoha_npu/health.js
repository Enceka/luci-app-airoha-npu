'use strict';
'require view';
'require rpc';
'require airoha_npu.diagnostics as diagnostics';

var read = rpc.declare({ object: 'luci.airoha_npu', method: 'getDiagnostics' });

return view.extend({
	load: function () { return L.resolveDefault(read(), null); },
	render: function (report) {
		var nodes = [E('h2', {}, _('NPU diagnostics'))];
		nodes.push(E('button', { class: 'btn', click: function () { location.reload(); } }, _('Refresh')));
		if (!report || !report.system) {
			nodes.push(E('p', {}, diagnostics.describe({ error: 'transport' })));
			return E('div', {}, nodes);
		}
		var sys = report.system, audit = report.audit || {}, sqm = report.sqm || {};
		function status(flag) {
			return flag === true ? _('Running') : flag === false ? _('Stopped') : _('Unknown');
		}
		function section(title, rows, issue) {
			nodes.push(E('h3', {}, title));
			nodes.push(E('dl', {}, rows.reduce(function (list, row) {
				return list.concat([E('dt', {}, row[0]), E('dd', {}, document.createTextNode(row[1] == null || row[1] === '' ? '—' : String(row[1])))]);
			}, [])));
			if (issue) nodes.push(E('p', {}, diagnostics.describe({ error: issue })));
		}
		section(_('System'), [[_('Model'), sys.board], [_('Firmware version'), sys.release],
			[_('Package versions'), sys.packages], [_('PPE initialized'), sys.ppe],
			[_('Software flow offloading'), sys.software_offload], [_('Hardware flow offloading'), sys.hardware_offload]], sys.audit_issue);
		section(_('NPU Traffic Audit'), [[_('Status'), status(audit.running)],
			[_('Event ring capacity'), (audit.rings || {}).l7_capacity]], null);
		if (Array.isArray(audit.aux))
			section(_('Auxiliary cores'), audit.aux.map(function (core) {
				return ['Core ' + core.core, _('State %s · Fault %s').format(core.state, core.fault_mcause)];
			}), null);
		section(_('NPU Hardware SQM'), [[_('Status'), status((sqm.sqm || {}).active)],
			[_('QDMA registers'), sqm.qos_regs]], sqm.issue || sys.sqm_issue);
		section(_('Local history'), [[_('Retention (hours)'), sys.history_hours],
			[_('Collector'), status(sys.history_running === 'true')],
			[_('Free storage (KiB)'), sys.storage_free_kib],
			[_('Last collection error'), sys.history_error]], null);
		nodes.push(E('details', {}, [E('summary', {}, _('Service log')), E('pre', { style: 'white-space:pre-wrap' }, document.createTextNode(sys.log || '—'))]));
		nodes.push(E('button', { class: 'btn', click: function () {
			var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
			var a = E('a', { href: url, download: 'npu-diagnostics.json' });
			document.body.appendChild(a); a.click(); a.remove();
			setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
		} }, _('Export diagnostics')));
		return E('div', { class: 'cbi-map' }, nodes);
	},
	handleSave: null, handleSaveApply: null, handleReset: null
});
