'use strict';
'require view';
'require poll';
'require rpc';
'require ui';
'require airoha_npu.diagnostics as diagnostics';

var callSnapshot = rpc.declare({
	object: 'luci.airoha_npu',
	method: 'getAuditSnapshot',
});
var historyRead = rpc.declare({ object: 'luci.airoha_npu', method: 'getHistory',
	params: ['before', 'search', 'client', 'domain', 'category', 'app', 'protocol', 'hosts'] });
var historySave = rpc.declare({ object: 'luci.airoha_npu', method: 'setHistory', params: ['hours'] });
var archive = { selected: false, before: 0, previous: [], rows: [], key: '', filters: '', more: false };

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
	'.na-field{display:flex;flex-direction:column;gap:5px;font-size:11px;color:var(--na-muted);min-width:0}.na-field input,.na-field select,.na-toolbar input,.na-toolbar select{height:32px;min-width:0;margin:0;padding:0 8px;background:var(--na-bg);color:var(--na-fg);border:1px solid var(--na-border);border-radius:6px}.na-field input[type=checkbox]{width:18px;height:18px}.na-btn{height:32px;padding:0 11px;border:1px solid var(--na-border);border-radius:6px;background:var(--na-bg);color:var(--na-fg);cursor:pointer;white-space:nowrap}.na-btn:hover{border-color:var(--na-primary)}.na-btn-primary{background:var(--na-primary);border-color:var(--na-primary);color:#fff}.na-btn:disabled{opacity:.55;cursor:wait}.na-dirty{color:#b45309;font-size:11px;font-weight:600}',
	'.na-status{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#64748b;color:#fff}.na-status:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}.na-status.na-ok{background:#15803d}.na-status.na-warn{background:#b45309}.na-status.na-err{background:#b91c1c}',
	'.na-chart-head{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:space-between;margin-bottom:6px;min-width:0}.na-kpis,.na-legend,.na-tags,.na-filter-bar{display:flex;flex-wrap:wrap;gap:5px}.na-kpi{display:inline-flex;gap:4px;align-items:baseline;padding:2px 6px;background:var(--na-sub);border:1px solid var(--na-border);border-radius:6px;font-size:11px}.na-legend-item{display:inline-flex;align-items:center;gap:5px;border:1px solid transparent;border-radius:6px;padding:2px 4px;background:transparent;color:var(--na-fg);font-size:11px;cursor:pointer}.na-legend-item:hover,.na-legend-item.na-selected{border-color:var(--na-border);background:var(--na-sub)}.na-swatch{width:7px;height:7px;flex:0 0 7px;border-radius:50%;display:inline-block}.na-chart-text{font-size:10px;fill:var(--na-muted)}.na-chart-grid{stroke:var(--na-border);stroke-dasharray:3 5;stroke-width:1}.na-chart-line{fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}.na-empty{padding:22px;text-align:center;color:var(--na-muted);font-size:12px}.na-donut-center{font-size:24px;font-weight:700;fill:var(--na-fg)}.na-donut-caption{font-size:11px;fill:var(--na-muted)}',
	'.na-bar-list{display:flex;flex-direction:column;gap:9px}.na-bar-row{display:grid;grid-template-columns:minmax(90px,1fr) minmax(100px,2fr) auto;gap:8px;align-items:center;padding:4px;border-radius:6px;cursor:pointer}.na-bar-row:hover{background:var(--na-sub)}.na-bar-host{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.na-bar-track{height:8px;border-radius:99px;background:var(--na-border);overflow:hidden}.na-bar-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#2563eb,#7c3aed)}.na-bar-count{font-size:11px;color:var(--na-muted)}.na-tag{display:inline-flex;padding:3px 6px;border-radius:999px;border:1px solid var(--na-warning);background:var(--na-sub);color:var(--na-fg);font-size:10px;font-weight:700}.na-tag.red{border-color:var(--na-critical)}.na-filter-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:4px 8px;background:rgba(37,99,235,.12);color:var(--na-primary);font-size:11px}.na-filter-chip button{border:0;background:transparent;color:inherit;cursor:pointer;font-weight:700;padding:0}',
	'.na-table{overflow:auto;border:1px solid var(--na-border);border-radius:8px}.na-table table{width:100%;border-collapse:collapse;min-width:760px;font-size:12px;margin:0;background:var(--na-bg);color:var(--na-fg)}.na-table th,.na-table td{text-align:left;padding:8px;border-bottom:1px solid var(--na-border);white-space:nowrap}.na-table th{background:var(--na-sub);color:var(--na-muted);font-weight:600}.na-table tr:last-child td{border-bottom:0}.na-table .na-host{white-space:normal;overflow-wrap:anywhere;min-width:160px}.na-badge{display:inline-block;padding:3px 7px;border-radius:999px;font-size:10px;font-weight:700;background:#64748b;color:#fff}.na-badge.ok{background:#15803d}.na-badge.warn{background:#b45309}.na-badge.err{background:#b91c1c}.na-badge.quic{background:#7c3aed}.na-rule-row input,.na-rule-row select{height:29px;margin:0}.na-rule-row td{vertical-align:middle}.na-notice{padding:18px;border-left:4px solid var(--na-primary);background:var(--na-sub);border-radius:8px}.na-alert-title{font-size:13px;margin:0 0 8px}',
	'@media(max-width:800px){.na-grid{grid-template-columns:1fr}}@media(max-width:560px){.na-card{padding:12px}}',
	'@media(prefers-color-scheme:dark){:root:not([data-argon-mode="light"]):not([data-darkmode="false"]) .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}}:root[data-argon-mode="dark"] .na-root,[data-darkmode="true"] .na-root{--na-bg:var(--surface-color,var(--background-color-high,#252526));--na-sub:var(--surface-muted,var(--background-color-medium,#1e1e1e));--na-fg:var(--text-color-highest,#e6e6e6);--na-muted:var(--text-color-medium,#adb5bd);--na-border:var(--border-color,#454545)}',
	'.na-card{border-radius:8px}.na-root .na-table tr,.na-root .na-table td{background:transparent;color:inherit}.na-bar-fill{display:block}.na-alert-title{margin-top:12px}.na-bar-row:focus-visible{outline:2px solid var(--na-primary)}',
	'.na-root,.na-grid>*{min-width:0}.na-root .na-table{max-width:100%}.na-root .na-table table{width:100%}.na-bar-row{width:100%;text-align:left;background:transparent;color:var(--na-fg);border:0}.na-bar-row[aria-pressed="true"]{background:var(--na-sub)}.na-toolbar-group,.na-toolbar-group input{max-width:100%}@media(max-width:560px){.na-bar-row{grid-template-columns:minmax(0,1fr) minmax(24px,1fr) auto}}',
	'.na-tabs{display:flex;flex-wrap:wrap;gap:0 4px;margin:0;border-bottom:1px solid var(--na-border)}.na-tabs .na-btn{border:0;border-bottom:2px solid transparent;border-radius:0;height:32px;background:none}.na-tabs [aria-selected="true"]{color:var(--na-primary);border-bottom-color:currentColor;font-weight:700}.na-pane{display:grid;gap:12px;min-width:0}.na-pane[hidden]{display:none}.na-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.na-summary{padding:11px 13px;border-top:2px solid var(--na-accent);overflow-wrap:anywhere}.na-summary strong{display:block;font-size:19px;margin:2px 0 3px;font-variant-numeric:tabular-nums}.na-summary small{display:block;color:var(--na-muted);line-height:1.4}.na-summary h3{margin:0;font-size:11px;color:var(--na-muted)}',
	'#na-pane-overview [hidden]{display:none!important}.na-summary-head{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap}.na-summary-head .na-active{border-color:var(--na-accent);color:var(--na-fg)}.na-summary-head .na-active::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--na-accent)}.na-spark{display:block;width:100%;height:30px;margin:3px 0 5px}.na-spark polyline{stroke:var(--na-accent);stroke-width:1.8;fill:none;stroke-linejoin:round}.na-summary small{font-variant-numeric:tabular-nums}',
	'.na-block{margin-top:12px}.na-stack{display:grid;gap:8px}.na-link{border:0;background:none;color:var(--na-primary);padding:2px 0;cursor:pointer;text-align:left}.na-link:hover{text-decoration:underline}.na-meta{display:block;font-size:11px;color:var(--na-muted);overflow-wrap:anywhere}.na-app{background:#0f766e}.na-category{background:#475569}.na-rule-editor{width:100%;min-height:180px;resize:vertical;padding:10px;background:var(--na-sub);color:var(--na-fg);border:1px solid var(--na-border);border-radius:6px;font-family:monospace}.na-file-actions{padding-top:10px}.na-file-actions .na-btn{height:auto;min-height:32px;white-space:normal}.na-file-actions input{max-width:100%;color:var(--na-fg)}.na-transfer{color:var(--na-muted);font-size:11px}.na-pill-line{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.na-domain{display:grid;grid-template-columns:minmax(0,1fr) minmax(30px,.5fr);width:100%;gap:8px;align-items:center}.na-domain span{overflow-wrap:anywhere}.na-domain .na-bar-count{display:block}.na-chart-legend{display:flex;gap:7px;flex-wrap:wrap;margin:5px 0}.na-bar-track.na-share{display:inline-block;width:70px;vertical-align:middle;margin-right:6px}',
	'.na-root h2.na-title,.na-root h3.na-title,.na-root .na-summary h3{padding:0;background:none;border:0;box-shadow:none;color:inherit;line-height:1.35}.na-root .na-summary h3{color:var(--na-muted)}.na-root .na-summary small.na-pill-line{display:flex;margin-top:2px}.na-root .na-header .na-title{font-size:17px}',
	'.na-root.cbi-map{container-type:inline-size;width:100%;max-width:100%;margin:0;gap:10px}.na-root .na-header,.na-root .na-header-main,.na-header .na-toolbar-group{gap:8px;min-width:0}.na-connection,.na-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border:1px solid var(--na-border);border-radius:99px;background:var(--na-sub);font-size:10.5px;font-variant-numeric:tabular-nums}.na-header .na-btn{height:29px;padding:0 8px}',
	'.na-root .na-legend-item,.na-root .na-link,.na-root .na-domain{height:auto;min-height:0;line-height:1.35}.na-root .na-legend-item{min-height:22px}.na-root .na-badge{line-height:1.2}.na-root .na-legend-item:focus-visible,.na-root .na-link:focus-visible,.na-root .na-btn:focus-visible{outline:2px solid var(--na-primary);outline-offset:-2px}.na-root .na-kpi{line-height:1.3}',
	'.na-pipeline-card,.na-overview-card{padding:12px 14px;line-height:1.35;overflow-wrap:anywhere}.na-pipeline-card .na-chart-head{margin-bottom:8px}.na-stages{display:grid;grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr) 24px minmax(0,1fr) 24px minmax(0,1fr);align-items:stretch}.na-stage,.na-core{display:grid;align-content:start;gap:3px;padding:8px 10px;background:var(--na-sub);border:1px solid var(--na-border);border-radius:7px;min-width:0}.na-stage strong,.na-core strong{font-size:12px}.na-stage .na-muted{font-variant-numeric:tabular-nums}.na-arrow,.na-branches{fill:none;stroke:var(--na-primary);stroke-width:var(--na-flow-width,1px);opacity:.5}.na-arrow{width:24px;height:12px;align-self:center}.na-branches{display:block;width:100%;height:20px}.na-short-branch{display:none}.na-moving .na-arrow,.na-moving .na-branches{opacity:1}.na-moving .na-flow{stroke-dasharray:4 3;animation:na-flow var(--na-flow-period,2s) linear infinite}@keyframes na-flow{to{stroke-dashoffset:-7}}.na-ring-meters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.na-ring-meters .na-bar-track{height:3px}.na-ring-meters .na-bar-fill{background:var(--na-teal)}.na-core-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.na-core{padding:5px 8px}.na-core .na-pill{background:var(--na-bg);padding:1px 4px}.na-core-dot{display:inline-block;width:7px;height:7px;margin-right:4px;background:var(--na-muted);border-radius:50%;vertical-align:1px}.na-core-dot.na-running{background:var(--na-success)}',
	'.na-analytics{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr);gap:12px;align-items:stretch}.na-analytics.na-analytics-activity{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}.na-plot svg{display:block;width:100%}.na-trend-card{display:flex;flex-direction:column}.na-throughput{position:relative;flex:1;min-height:200px}.na-throughput svg{position:absolute;inset:0;height:100%}.na-trend-series:first-child path{stroke-width:2.25}.na-trend-peak circle{fill:var(--na-primary);stroke:var(--na-bg);stroke-width:1.5}.na-trend-peak text{fill:var(--na-fg);paint-order:stroke;stroke:var(--na-bg);stroke-width:3;stroke-linejoin:round}.na-throughput-legend{gap:3px 10px}.na-throughput-legend .na-legend-item{padding:0;font-size:11.5px;cursor:default}.na-composition{display:flex;flex-direction:column}.na-segmented{display:flex;flex-wrap:wrap;gap:2px;padding:2px;background:var(--na-sub);border:1px solid var(--na-border);border-radius:7px}.na-segmented .na-legend-item[aria-pressed="true"]{background:var(--na-bg);border-color:var(--na-border);color:var(--na-primary);font-weight:700}.na-donut-wrap{display:grid;grid-template-columns:minmax(0,120px) minmax(0,1fr);gap:12px;align-items:center;margin-bottom:5px}.na-donut svg{display:block;width:100%;height:auto}.na-ring-base{stroke:var(--na-border)}.na-has-total .na-ring-base{stroke:var(--na-muted)}.na-ring-classified{stroke:var(--na-teal)}.na-coverage-key{display:grid;gap:5px}.na-coverage-key>span{display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:12px}.na-breakdown{display:grid;gap:2px}.na-root .na-breakdown-row{grid-template-columns:minmax(0,1fr) minmax(16px,.8fr) auto;font-size:11px;gap:6px;line-height:1.3}.na-breakdown-row .na-bar-track{height:5px}.na-breakdown-row .na-bar-fill{background:var(--na-bar-accent)}div.na-breakdown-row{cursor:default}.na-composition-footer .na-meta{margin-bottom:4px}.na-composition-footer{border-top:1px solid var(--na-border);padding-top:6px;margin-top:6px}.na-composition-footer .na-legend-item{background:var(--na-sub);border-color:var(--na-border)}',
	'.na-matrix-footer{display:flex;justify-content:flex-end;margin-top:5px;font-size:11px}.na-root .na-domain{grid-template-columns:minmax(0,1.35fr) 88px auto;gap:8px;padding:5px 6px;line-height:1.2}.na-domain-label{display:flex;align-items:center;gap:5px;min-width:0}.na-root .na-ellipsis{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.na-domain-label .na-badge{max-width:46%;padding:2px 4px}.na-domain .na-bar-track{height:6px}.na-domain .na-bar-count{white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.na-domain-list{display:grid;gap:1px}',
	'.na-heatmap{--na-heat-label:clamp(54px,15%,90px)}.na-heat-grid{display:grid;gap:4px}.na-heat-row{display:grid;grid-template-columns:var(--na-heat-label) minmax(0,1fr);align-items:center;gap:6px}.na-heat-label{font-size:11px;overflow-wrap:anywhere}.na-heat-bins{display:grid;grid-template-columns:repeat(60,minmax(0,1fr));gap:1px;min-width:0}.na-root button.na-heat-cell{display:block;position:relative;width:100%;min-width:0;height:24px;min-height:0;padding:0;margin:0;border:0;border-radius:2px;background:var(--na-sub);box-shadow:none;cursor:pointer}.na-heat-cell::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--na-heat-color);opacity:var(--na-intensity,0)}.na-root .na-heat-cell:hover,.na-root .na-heat-cell:focus-visible{outline:2px solid var(--na-fg);z-index:1}.na-heat-axis,.na-heat-scale{display:flex;align-items:center;gap:6px;color:var(--na-muted);font-size:10px;font-variant-numeric:tabular-nums}.na-heat-axis{justify-content:space-between;margin-inline-start:calc(var(--na-heat-label) + 6px)}.na-heat-scale{justify-content:flex-end}.na-heat-ramp{width:76px;height:8px;border-radius:4px;background:linear-gradient(90deg,var(--na-sub),var(--na-primary))}.na-zero .na-heat-ramp{background:var(--na-sub)}',
	'.na-root{--na-critical:var(--error-color,#c7444a)}.na-preview{container-type:inline-size;min-width:0}.na-preview-controls{min-width:0;max-width:100%;justify-content:flex-start;gap:5px}.na-root .na-preview-controls select,.na-flow-picker select{max-width:min(100%,190px)}.na-preview-controls small:empty{display:none}.na-root .na-feed{display:grid;gap:2px;list-style:none;margin:0;padding:0}.na-root .na-feed-row{display:grid;align-items:center;grid-template-columns:auto minmax(0,1fr) minmax(0,.85fr) minmax(0,1.4fr) minmax(0,.9fr);gap:2px 6px;margin:0;padding:6px 3px;border-bottom:1px solid var(--na-border);font-size:11.5px}.na-feed-row>*{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.na-feed-row small,.na-feed-app{color:var(--na-muted)}.na-feed-row small{font-variant-numeric:tabular-nums}.na-feed-row .na-badge{justify-self:start}.na-feed-domain{font-family:monospace}.na-arrived{animation:na-arrival 1.15s ease-out}@keyframes na-arrival{0%{opacity:.2}0%,35%{background:var(--na-sub);background:color-mix(in srgb,var(--na-primary) 16%,var(--na-bg));box-shadow:inset 2px 0 var(--na-primary)}100%{opacity:1;background:transparent;box-shadow:none}}@media(prefers-reduced-motion:reduce){.na-arrived{animation:none}}',
	'.na-feed-row .na-badge{border-inline-start:3px solid var(--na-accent);background:var(--na-sub);background:color-mix(in srgb,var(--na-accent) 15%,var(--na-bg));color:var(--na-fg)}@container(max-width:420px){.na-root .na-feed-row{grid-template-columns:auto minmax(0,1.3fr) minmax(0,1fr)}.na-feed-domain{grid-column:2}.na-feed-app{grid-column:3}}',
	'.na-flow-graph{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);align-items:stretch;min-width:0}.na-flow-nodes{display:grid;grid-auto-rows:1fr;align-items:center;min-width:0}.na-flow-graph svg{display:block;width:100%;height:100%;min-width:0}.na-root .na-flow-node{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0;width:100%;height:30px;min-height:0;margin:0;padding:2px 5px;border:0;border-radius:4px;background:var(--na-sub);color:var(--na-fg);text-align:start;font:inherit;font-size:11.5px;cursor:pointer;box-shadow:none}.na-root .na-flow-node[data-side=left]{border-right:5px solid var(--na-accent)}.na-root .na-flow-node[data-side=right]{border-left:5px solid var(--na-accent)}.na-flow-node small{max-width:48%;flex:none;overflow:hidden;text-overflow:ellipsis;color:var(--na-muted);font-variant-numeric:tabular-nums}.na-root .na-flow-node.na-selected,.na-root .na-flow-node:focus-visible{outline:2px solid var(--na-primary);outline-offset:-2px}.na-root .na-flow-node:hover{color:var(--na-primary)}.na-flow-band{opacity:.42}.na-flow-band.na-dim{opacity:.1}.na-flow-band.na-related,.na-flow-band:hover{opacity:.88}.na-flow-picker{margin-top:6px}',
	'.na-root .na-profile-table{width:100%;min-width:0;max-width:100%;overflow-x:auto}.na-root .na-profile-table[hidden],.na-profile-table [hidden]{display:none!important}.na-profile-row{cursor:pointer;font-variant-numeric:tabular-nums}.na-profile-row .na-link{max-width:18em;white-space:normal;overflow-wrap:anywhere;font-weight:600}.na-root .na-profile-row:hover td,.na-root .na-profile-row:focus-within td{background:var(--na-sub)}.na-root .na-profile-row.na-selected td{background:var(--na-sub);background:color-mix(in srgb,var(--na-primary) 14%,var(--na-bg))}.na-profile-row.na-selected td:first-child{box-shadow:inset 3px 0 var(--na-primary)}.na-client-mix,.na-risk-track{height:7px;background:var(--na-border);border-radius:4px;overflow:hidden}.na-risk-track{display:inline-block;vertical-align:middle;width:40px;margin-inline-end:5px}.na-risk-track i{display:block;height:100%}.na-client-mix{display:flex;min-width:92px;max-width:170px}.na-rate-spark{width:84px;height:24px;vertical-align:middle;margin-inline-end:5px;color:var(--na-primary)}.na-rate-spark polyline{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}.na-rate-spark circle{fill:currentColor}.na-remote-toggle::before{content:"▸";margin-inline-end:5px}.na-remote-toggle[aria-expanded=true]::before{content:"▾"}',
	'@container (max-width:690px){.na-analytics,.na-analytics.na-analytics-activity{grid-template-columns:minmax(0,1fr)}.na-strip{grid-template-columns:repeat(2,minmax(0,1fr))}}@container (max-width:520px){.na-stages{grid-template-columns:minmax(0,1fr);row-gap:2px}.na-arrow{justify-self:center;transform:rotate(90deg);width:13px;height:13px}.na-short-branch{display:block}.na-wide-branch{display:none}.na-stage{padding:4px 6px;gap:1px}.na-core-grid{gap:4px}.na-core{padding:4px;gap:2px}.na-core strong,.na-stage strong{font-size:11px}.na-core .na-pill-line{gap:2px}.na-core .na-pill{border:0;padding:0;background:none;font-size:9px;line-height:1.2}.na-summary{padding:8px 9px}.na-domain{font-size:11px}.na-root .na-domain{grid-template-columns:minmax(0,1fr) minmax(24px,55px) auto;gap:5px}.na-donut-wrap{grid-template-columns:minmax(0,110px) minmax(0,1fr);gap:8px}}',
	'@container (max-width:400px){.na-heat-bins{gap:0}.na-strip{grid-template-columns:minmax(0,1fr)}.na-donut-wrap{gap:6px}}',
	'@media(prefers-reduced-motion:reduce){.na-moving .na-flow{animation:none}}',
	'.na-root .na-field input:not([type=checkbox]),.na-root .na-field select{width:100%;max-width:100%}.na-root .na-throughput-legend .na-legend-item{min-height:0}.na-root .na-status{line-height:1.35}.na-overview-card .na-empty{padding:10px}@container (max-width:520px){.na-pipeline-card{padding:7px 10px}.na-pipeline-card .na-chart-head{margin-bottom:4px}.na-stage{padding:3px 6px}.na-core strong,.na-stage strong{line-height:1.2}}',
	'.na-root .na-link,.na-root .na-tabs [aria-selected="true"],.na-root .na-segmented [aria-pressed="true"]{color:var(--link-color,var(--na-primary))}',
	'.na-root{--na-ctrl-h:34px;--na-ctrl-h-sm:30px}',
	'.na-root .na-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:var(--na-ctrl-h-sm)!important;min-height:var(--na-ctrl-h-sm)!important;padding:0 11px!important;margin:0!important;border-radius:7px!important;font-size:12px!important;font-weight:600;line-height:1!important;box-shadow:none!important}',
	'.na-root .na-toolbar input,.na-root .na-toolbar select{height:var(--na-ctrl-h-sm)!important;min-height:var(--na-ctrl-h-sm)!important;border-radius:7px!important;font-size:12px!important;padding:0 9px!important;margin:0!important}',
	'.na-stream-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin-bottom:10px}',
	'.na-history-bar{display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px}',
	'.na-root #na-source{width:auto!important;min-width:0!important;max-width:210px!important;height:var(--na-ctrl-h-sm)!important;min-height:var(--na-ctrl-h-sm)!important;padding:0 28px 0 10px!important;margin:0!important;border:1px solid var(--na-border)!important;border-radius:7px!important;background:var(--na-sub)!important;color:var(--na-fg)!important;font-size:12px!important;font-weight:600;cursor:pointer}',
	'.na-root #na-source:hover{border-color:var(--na-primary)!important}',
	'.na-history-bar #na-history-nav:empty{display:none}',
	'.na-phead{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:10px 14px;margin-bottom:14px}',
	'.na-pfilters{display:flex;align-items:center;flex-wrap:wrap;gap:8px}',
	'.na-root .na-pfilters select{width:auto!important;height:var(--na-ctrl-h-sm)!important;min-height:var(--na-ctrl-h-sm)!important;padding:0 26px 0 10px!important;border:1px solid var(--na-border)!important;border-radius:7px!important;background:var(--na-sub)!important;color:var(--na-fg)!important;font-size:12px!important;margin:0!important}',
	'.na-pgrid{display:flex;flex-wrap:nowrap;gap:12px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;padding:2px 2px 8px;-webkit-overflow-scrolling:touch;scrollbar-width:thin}',
	'.na-pgrid::-webkit-scrollbar{height:6px}.na-pgrid::-webkit-scrollbar-thumb{background:var(--na-border);border-radius:99px}',
	'.na-pcard{flex:0 0 calc((100% - 24px) / 3);min-width:270px;max-width:380px;scroll-snap-align:start;border:1px solid var(--na-border);border-radius:10px;padding:13px;background:var(--na-bg);cursor:pointer;transition:border-color .15s,box-shadow .15s}',
	'.na-pcard:hover{border-color:color-mix(in srgb,var(--na-primary) 55%,var(--na-border))}',
	'.na-pcard.na-selected{border-color:var(--na-primary);box-shadow:inset 0 0 0 1px var(--na-primary)}',
	'.na-pcard-h{display:flex;align-items:center;gap:9px}',
	'.na-pcard-id{display:grid;min-width:0;flex:1;line-height:1.35}',
	'.na-pcard-id b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.na-pcard-id span{font-size:11px;color:var(--na-muted);font-family:ui-monospace,SFMono-Regular,Consolas,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.na-avatar{width:32px;height:32px;border-radius:9px;flex:none;display:grid;place-items:center;font-weight:700;font-size:13px;background:color-mix(in srgb,var(--na-primary) 18%,transparent);color:var(--na-primary)}',
	'.na-avatar.alt1{background:color-mix(in srgb,var(--na-teal) 18%,transparent);color:var(--na-teal)}',
	'.na-avatar.alt2{background:color-mix(in srgb,var(--na-purple) 18%,transparent);color:var(--na-purple)}',
	'.na-prisk{display:inline-flex;align-items:center;padding:2px 7px;border-radius:5px;font-size:11px;font-weight:600;white-space:nowrap;border:1px solid currentColor}',
	'.na-prisk.ok{color:var(--na-success);background:color-mix(in srgb,var(--na-success) 12%,transparent)}',
	'.na-prisk.med{color:var(--na-warning);background:color-mix(in srgb,var(--na-warning) 12%,transparent)}',
	'.na-prisk.high{color:var(--na-critical);background:color-mix(in srgb,var(--na-critical) 12%,transparent)}',
	'.na-pmetrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:12px 0;padding:10px 0;border-block:1px solid var(--na-border)}',
	'.na-pmetrics div{display:grid;gap:2px}',
	'.na-pmetrics small,.na-plabel{font-size:10.5px;color:var(--na-muted)}',
	'.na-pmetrics b{font:600 15px ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums}',
	'.na-ptags{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;min-height:22px}',
	'.na-ptags span{font-size:10.5px;background:var(--na-sub);border:1px solid var(--na-border);padding:2px 7px;border-radius:5px;color:var(--na-fg)}',
	'.na-pfoot{margin-top:12px;padding-top:9px;border-top:1px solid var(--na-border);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--na-muted)}',
	'.na-pfoot-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.na-pmini{height:24px;padding:0 9px;border:1px solid var(--na-border);border-radius:6px;background:var(--na-sub);color:var(--na-fg);font-size:11px;font-weight:600;cursor:pointer;flex:none}',
	'.na-pmini:hover{border-color:var(--na-primary);color:var(--na-primary)}',
	'.na-pdetail{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px}',
	'.na-pdetail-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}',
	'.na-pdetail-h h3{margin:0;font-size:14px;font-weight:700;width:auto!important;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.na-pdetail-h .na-muted{white-space:nowrap;flex:none}',
	'.na-pcats{display:flex;flex-direction:column;gap:8px}',
	'.na-pcat-row{display:grid;grid-template-columns:10px minmax(0,1fr) 88px 42px;align-items:center;gap:8px;font-size:12px}',
	'.na-pcat-row i{width:8px;height:8px;border-radius:50%;display:block}',
	'.na-pcat-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.na-pcat-row em{font-style:normal;text-align:right;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--na-muted)}',
	'@container (max-width:960px){.na-pcard{flex:0 0 calc((100% - 12px) / 2);min-width:260px}.na-pdetail{grid-template-columns:1fr}}',
	'@container (max-width:600px){.na-pcard{flex:0 0 min(300px,84%);min-width:240px}}',
	'.na-root{--na-success:var(--success-color,#15835b);--na-warning:var(--warning-color,#b47916);--na-purple:#9261d6;--na-teal:#188a91;--na-scrim:rgba(0,0,0,.48)}',
	'.na-root{--na-indigo:#6775c9;--na-rose:#bb5275}',
	'.na-settings-bar,.na-settings-line{display:flex;align-items:center;gap:10px;min-width:0}.na-settings-line{flex:1;padding:8px 12px;background:var(--na-bg);border:1px solid var(--na-border);border-radius:9px;font-size:12px}.na-settings-line strong,.na-settings-bar>.na-btn{flex:none}.na-settings-line .na-ellipsis{color:var(--na-muted)}.na-settings-line .na-dirty{margin-left:auto;white-space:nowrap}.na-settings-line .na-dirty:empty{display:none}',
	'.na-feature-strip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.na-root .na-feature{--na-accent:var(--na-primary);position:relative;display:flex;align-items:center;gap:8px;min-width:0;width:100%;height:auto;margin:0;padding:9px 10px;border:1px solid var(--na-border);border-radius:9px;background:var(--na-bg);color:var(--na-fg);text-align:start;font:inherit;cursor:pointer}.na-root .na-feature:hover,.na-root .na-feature:focus-within{border-color:var(--na-accent)}.na-root .na-feature:focus-visible{outline:2px solid var(--na-primary)}.na-feature.na-off{opacity:.65}',
	'.na-root .na-feature-engine{--na-accent:var(--na-success)}.na-root .na-feature-behavior{--na-accent:var(--na-warning)}.na-root .na-feature-oaf{--na-accent:var(--na-purple)}.na-root .na-feature-history{--na-accent:var(--na-teal)}.na-feature-icon{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:8px;color:var(--na-accent);background:var(--na-sub);background:color-mix(in srgb,var(--na-accent) 14%,var(--na-bg))}.na-feature-arrow{color:var(--na-muted);font-size:18px}.na-feature-copy{display:grid;flex:1;min-width:0;line-height:1.4}.na-feature-copy strong,.na-feature-copy small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.na-feature-copy strong{font-size:12px}.na-feature-copy small{font-size:11px;color:var(--na-muted)}',
	'.na-root .na-drawer{position:fixed;inset:0 0 0 auto;width:min(420px,100%);max-width:none;height:100%;height:100dvh;max-height:none;box-sizing:border-box;margin:0;padding:0;border:0;border-left:1px solid var(--na-border);background:var(--na-bg);color:var(--na-fg);box-shadow:-12px 0 44px var(--na-scrim);overflow:hidden}.na-drawer[open]{display:flex;flex-direction:column;animation:na-slide-in .2s ease-out}.na-root .na-drawer:not([open]),.na-drawer [hidden]{display:none!important}.na-drawer::backdrop{background:var(--na-scrim,rgba(0,0,0,.48))}@keyframes na-slide-in{from{transform:translateX(100%)}to{transform:translateX(0)}}@media(prefers-reduced-motion:reduce){.na-drawer[open]{animation:none}}',
	'.na-drawer-head,.na-drawer-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding:14px 16px}.na-drawer-head{border-bottom:1px solid var(--na-border)}.na-drawer-foot{justify-content:flex-end;flex-wrap:wrap;border-top:1px solid var(--na-border)}.na-drawer-foot .na-dirty{margin-right:auto}.na-drawer-body{display:grid;align-content:start;gap:16px;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px}.na-audit-fields,.na-settings-group{display:grid;gap:10px;min-width:0}.na-audit-fields{gap:16px}.na-settings-group~.na-settings-group,.na-audit-fields+.na-settings-group{padding-top:14px;border-top:1px solid var(--na-border)}.na-settings-group .na-title{font-size:13px}.na-settings-group .na-subtitle{margin:0}.na-field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.na-field-grid small{font-weight:400}.na-settings-group .na-link{justify-self:start}',
	'@container (max-width:1050px){.na-feature-strip{grid-template-columns:repeat(3,minmax(0,1fr))}}@container (max-width:640px){.na-feature-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.na-root .na-feature{gap:5px;padding:8px}.na-feature-icon{width:24px;height:24px}.na-settings-line{gap:6px;padding:7px}}@media(max-width:640px){.na-root .na-drawer{width:100%;border:0}}',
	'.na-root .na-field{display:flex;flex-direction:column;gap:5px;min-width:0;font-size:11.5px;font-weight:600;color:var(--na-muted);line-height:1.35}',
	'.na-root .na-field input:not([type=checkbox]),.na-root .na-field select{height:var(--na-ctrl-h)!important;min-height:var(--na-ctrl-h)!important;width:100%!important;padding:0 10px!important;border-radius:7px!important;font-size:12.5px!important;margin:0!important}',
	'.na-switch-box{display:flex;align-items:center;justify-content:space-between;gap:8px;height:var(--na-ctrl-h);padding:0 10px;border-radius:7px;border:1px solid var(--na-border);background:var(--na-sub);font-size:12px;font-weight:600;color:var(--na-fg);cursor:pointer;user-select:none}',
	'.na-switch-box:hover{border-color:var(--na-primary)}',
	'.na-root .na-switch-box{position:relative}',
	'.na-root .na-switch{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden;clip-path:inset(50%);opacity:0}',
	'.na-switch-track{position:relative;width:34px;height:19px;flex:0 0 34px;background:var(--na-border);border:1px solid var(--na-border);border-radius:999px;pointer-events:none}',
	'.na-switch-track::after{content:"";position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:#fff;transition:transform .2s}',
	'.na-switch:checked + .na-switch-track{background:#16a34a;border-color:#16a34a}',
	'.na-switch:checked + .na-switch-track::after{transform:translateX(15px)}',
	'.na-switch:focus-visible + .na-switch-track{outline:2px solid var(--na-primary);outline-offset:2px}',
	'.na-root .na-tabs{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:4px;padding:4px;background:var(--na-bg);border:1px solid var(--na-border);border-radius:10px;box-shadow:0 4px 14px rgba(15,23,42,.04)}',
	'.na-root .na-tabs::-webkit-scrollbar{display:none}',
	'.na-root .na-tabs .na-btn{border:0!important;border-radius:7px!important;height:var(--na-ctrl-h)!important;min-height:var(--na-ctrl-h)!important;padding:0 14px!important;background:transparent!important;color:var(--na-muted)!important;flex-shrink:0}',
	'.na-root .na-tabs .na-btn:hover{background:var(--na-sub)!important;color:var(--na-fg)!important}',
	'.na-root .na-tabs [aria-selected="true"]{background:var(--na-primary)!important;color:#fff!important;font-weight:700}',
	'.na-proto-pills{display:flex;flex-wrap:wrap;gap:4px;padding:3px;background:var(--na-sub);border:1px solid var(--na-border);border-radius:8px}',
	'.na-proto-pills .na-btn{height:28px!important;min-height:28px!important;border:0!important;background:transparent!important;color:var(--na-muted)!important;border-radius:6px!important;padding:0 9px!important}',
	'.na-proto-pills .na-btn[aria-pressed="true"]{background:var(--na-primary)!important;color:#fff!important}',
	'.na-ranking-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
	'.na-ranking-card{min-width:0}',
	'.na-rank-row{grid-template-columns:minmax(150px,1.2fr) minmax(90px,1.8fr) auto!important}',
	'.na-rank-name{display:flex;flex-direction:column;gap:2px;min-width:0;text-align:left}',
	'.na-rank-name small{color:var(--na-muted);font-size:10px;overflow:hidden;text-overflow:ellipsis}',
	'.na-rank-row .na-bar-count{min-width:72px}',
	'.na-file-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 0;border-bottom:1px solid var(--na-border)}.na-file-row:last-child{border-bottom:0}.na-file-row .na-file-actions{padding:0}.na-file-info{min-width:0;overflow-wrap:anywhere}.na-root .na-rule-editor{width:100%;min-height:128px;box-sizing:border-box;border:1px solid var(--na-border);border-radius:8px;padding:10px;font-family:ui-monospace,monospace}',
	'.na-root .na-danger{border-color:#ef4444!important;color:#ef4444!important}.na-root .na-rule-value{width:100%;min-width:120px;box-sizing:border-box}.na-rule-switch{display:inline-flex;position:relative;align-items:center;cursor:pointer;min-height:28px}',
	'.na-tab-count{padding:2px 6px;border-radius:999px;background:var(--na-border);color:var(--na-fg);font-size:10px;font-variant-numeric:tabular-nums}.na-root .na-tabs .na-btn{display:inline-flex;align-items:center;gap:6px}',
	'.na-root .na-rule-table table{min-width:600px}.na-rule-row td:nth-child(5),.na-rule-row td:last-child{text-align:right}',
	'@container (max-width:600px){.na-root .na-rule-table table,.na-rule-table tbody{display:block;min-width:0}.na-rule-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.na-rule-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--na-border)}.na-rule-table td{border:0;white-space:normal}.na-rule-table td::before{content:attr(data-label);display:block;color:var(--na-muted);font-size:11px}.na-rule-table td:nth-child(4){grid-column:1/-1;grid-row:3}.na-rule-table select{max-width:100%}}',
	'.na-rank-name{display:flex;flex-direction:column;gap:2px;min-width:0;text-align:left}',
	'.na-rank-name small{color:var(--na-muted);font-size:10px;overflow:hidden;text-overflow:ellipsis}',
	'.na-rank-row{grid-template-columns:minmax(150px,1.2fr) minmax(90px,1.8fr) auto!important}',
	'@container (max-width:680px){.na-ranking-grid{grid-template-columns:1fr}.na-rank-row{grid-template-columns:minmax(110px,1fr) minmax(50px,1fr) auto!important}}',
	'@container (max-width:920px){.na-root .na-grid{grid-template-columns:1fr}}',
	'@container (max-width:600px){.na-root{--na-ctrl-h:38px;--na-ctrl-h-sm:34px}.na-root .na-card{padding:12px}.na-root .na-toolbar-group{width:100%}.na-root .na-toolbar input,.na-root .na-toolbar select{flex:1 1 130px}}',
].join('');

var state = {
	data: {},
	root: null,
	configDirty: false,
	configEdits: {},
	retentionDirty: false,
	retentionRevision: 0,
	lastDpiMode: 1,
	lastHistoryHours: 12,
	settingsBusy: '',
	drawerOpener: null,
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
	composition: 'category',
	plotObserver: null,
	paused: false,
	fileBusy: false,
	cfgDirty: false,
	cfgLoaded: false,
	cfgLoadAttempted: false,
	fileRevision: 0,
	history: [],
	lastActive: {},
	heatBuckets: new Map(),
	heatSequence: null,
	liveRing: null,
	clientRates: new Map(),
	previewClient: '',
	previewFrozen: null,
	previewPending: 0,
	counters: {},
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
	if (!ip) return '';
	if (Object.prototype.hasOwnProperty.call(hosts, ip)) return text(hosts[ip]);
	var low = String(ip).toLowerCase();
	return Object.prototype.hasOwnProperty.call(hosts, low) ? text(hosts[low]) : '';
}
function isLanClient(data, ip) {
	if (!ip) return false;
	if (dhcp(data, ip)) return true;
	if (/^(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/i.test(ip)) return true;
	if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) return false;
	var octets = ip.split('.').map(Number);
	if (octets.some(function (octet) { return octet > 255; })) return false;
	var first = octets[0], second = octets[1];
	return first === 10 || (first === 172 && second >= 16 && second <= 31) ||
		(first === 192 && second === 168) || (first === 100 && second >= 64 && second <= 127) ||
		(first === 169 && second === 254);
}
function lanClientCount(data) {
	if (!Array.isArray(data.clients)) return null;
	return new Set(data.clients.filter(function (client) {
		return isLanClient(data, client.ip);
	}).map(function (client) { return client.ip; })).size;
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
function jumpToStream(key, value, client) {
	['client', 'domain', 'category', 'app', 'filter'].forEach(function (name) {
		state[name] = '';
	});
	state.protocol = 'ALL';
	state[key] = value;
	if (client) state.client = client;
	find('na-search').value = '';
	archive.selected = !!state.data.history_hours && !(state.data.events || []).some(eventMatches);
	archive.key = '';
	archive.filters = '';
	find('na-source').value = archive.selected ? 'archive' : 'live';
	selectTab('stream', true);
}
function notify(message, type) {
	ui.addNotification(null, el('p', {}, message), type || 'info');
}
function updateDirty() {
	var label = state.configDirty || state.retentionDirty ? _('Unsaved changes') : '';
	setText('na-config-state', label);
	setText('na-summary-dirty', label);
}
function configEdited(event) {
	state.configDirty = true;
	state.configEdits[event.target.id] = ++state.configRevision;
	updateDirty();
}
function retentionEdited() {
	state.retentionDirty = true;
	state.retentionRevision++;
	updateDirty();
}
function rulesEdited() {
	state.rulesDirty = true;
	state.rulesRevision++;
	setText('na-rules-state', _('Unsaved changes'));
}
function stats(data) {
	return data.stats || {};
}
function coveragePercent(oaf) {
	if (!oaf || oaf.classified_events == null || oaf.unclassified_events == null) return null;
	var total = n(oaf.classified_events) + n(oaf.unclassified_events);
	return total ? 100 * n(oaf.classified_events) / total : null;
}
function overviewNotice(data) {
	return data.available !== true ? _('Snapshot unavailable')
		: data.running !== true ? _('Waiting for auditor') : '';
}
function eventKey(event) {
	if (event.seq != null) return 'seq:' + (n(event.seq) >>> 0);
	return JSON.stringify(Object.keys(event).filter(function (field) {
		return field !== 'seq' && event[field] !== undefined;
	}).sort().map(function (field) { return [field, event[field]]; }));
}
function newInRing(previous, event, key) {
	return previous && (event.seq == null ? !previous.fallback.has(key)
		: previous.sequence == null || ((event.seq - previous.sequence) | 0) > 0);
}
function recentFirst(ring, first, second) {
	var newer = second.event, older = first.event;
	return newer.seq != null && older.seq != null ? (newer.seq - older.seq) | 0
		: (eventTime(ring.data, newer, true, ring.time) || n(newer.ts_ms)) -
			(eventTime(ring.data, older, true, ring.time) || n(older.ts_ms));
}
function recordActivity(data, now) {
	var previous = state.liveRing, written = (data.rings || {}).l7_write_idx;
	if (!state.running) {
		state.clientRates.clear();
		if (data.available === true && data.running === false) state.liveRing = null;
		return;
	}
	var uptime = stats(data).uptime_ms;
	if (previous && (now < previous.time || (previous.uptime != null && uptime != null && n(uptime) < n(previous.uptime)) ||
		(previous.written != null && written != null && ((written - previous.written) | 0) < 0))) previous = null;
	if (!previous || now - previous.time > 120000) state.clientRates.clear();
	var keys = new Set(), counts = new Map();
	var ring = { data: data, time: now, epoch: previous ? previous.epoch : {},
		rows: [], uptime: uptime, written: written, fallback: new Set(previous && previous.fallback), sequence: previous && previous.sequence };
	(data.events || []).forEach(function (event) {
		var key = eventKey(event);
		if (keys.has(key)) return;
		keys.add(key);
		ring.rows.push({ key: key, event: event });
		if (event.seq == null) { ring.fallback.delete(key); ring.fallback.add(key); }
		var arrived = newInRing(previous, event, key);
		if (arrived && event.src_ip) countKey(counts, event.src_ip);
		if (state.previewFrozen && (arrived || !previous)) state.previewPending++;
		if (event.seq != null && (ring.sequence == null || ((event.seq - ring.sequence) | 0) > 0))
			ring.sequence = n(event.seq) >>> 0;
	});
	while (ring.fallback.size > 1024) ring.fallback.delete(ring.fallback.values().next().value);
	ring.rows.sort(recentFirst.bind(null, ring));
	if (state.previewFrozen) {
		ring.queuedClient = state.previewClient;
		ring.queuedRows = previewBatch(ring, ring.queuedClient,
			previous && previous.queuedClient === ring.queuedClient ? previous.queuedRows : []);
	}
	state.liveRing = ring;
	(data.clients || []).forEach(function (client) {
		if (!client.ip) return;
		var series = state.clientRates.get(client.ip);
		if (!series || now - series.seen > 120000) {
			series = { points: new Array(20), next: 0 };
			state.clientRates.set(client.ip, series);
		}
		series.seen = now;
	});
	state.clientRates.forEach(function (series, ip) {
		if (now - series.seen > 120000) state.clientRates.delete(ip);
		else if (previous && Array.isArray(data.events) && Array.isArray(previous.data.events) && now - previous.time <= 40000) {
			series.points[series.next] = { time: now, hits: counts.get(ip) || 0 };
			series.next = (series.next + 1) % series.points.length;
		}
	});
}
function recordSample(data) {
	var values = stats(data), now = Date.now(), uptime = n(values.uptime_ms);
	var running = data.available === true && data.running === true;
	var previous = state.history[state.history.length - 1];
	var elapsed = previous ? (now - previous.time) / 1000 : 0;
	var reset = running !== state.running || uptime < state.uptime || now < state.lastTime;
	if (reset || elapsed > 120) {
		state.counters = {};
		state.history = [];
		state.heatBuckets.clear();
		state.heatSequence = null;
		if (reset) state.lastActive = {};
	}
	state.lastTime = now;
	state.uptime = uptime;
	state.running = running;
	recordActivity(data, now);
	if (!running) return;
	recordProtocolHeat(data);
	if (!reset && previous && elapsed < 0.5) return;

	var previousCounters = state.counters;
	state.counters = {};
	function rate(key, counter) {
		if (counter == null) return null;
		var current = n(counter) >>> 0;
		state.counters[key] = current;
		return previousCounters[key] == null || elapsed <= 0 ? null
			: ((current - previousCounters[key]) >>> 0) / elapsed;
	}
	var byteRate = 0, measured = true;
	['gdm_rx_bytes', 'gdm_tx_bytes'].forEach(function (key) {
		var counters = [].concat(values[key] == null ? [] : values[key]);
		if (!counters.length) measured = false;
		counters.forEach(function (counter, index) {
			var value = rate(key + index, counter);
			if (value == null) measured = false;
			else byteRate += value;
		});
	});
	var sample = {
		throughput: measured ? byteRate * 8 / 1000000 : null,
		rx16Rate: rate('rx16_pkts', values.rx16_pkts),
		dpiPacketRate: rate('rx16_crsn_dpi', values.rx16_crsn_dpi),
		dpiRate: rate('dpi_clears_ok', values.dpi_clears_ok),
		scanRate: rate('core4_scans', (data.hdr || {}).core4_scans),
		foeBound: values.foe_bound_total == null ? null : n(values.foe_bound_total),
		eventRate: rate('l7_write_idx', (data.rings || {}).l7_write_idx),
		coverage: coveragePercent(data.oaf),
		time: now,
	};
	overviewMetrics.forEach(function (metric) {
		if (sample[metric.key] > 0) state.lastActive[metric.key] = now;
	});
	state.history.push(sample);
	state.history = state.history.filter(function (item) {
		return now - item.time <= 120000;
	}).slice(-240);
}
function statusCode(data) {
	if (data.available !== true) return 0;
	if (data.running === true && data.config && n(data.config.enabled) === 0) return 4;
	return data.running === true ? 2 : 3;
}
function statusLabel(code) {
	if (code === 4) return _('Audit off · SQM running');
	return code === 2 ? _('RUNNING') : code === 3 ? _('STOPPED') : _('UNAVAILABLE');
}
function statusBadge(value) {
	value = n(value);
	return el(
		'span',
		{
			class:
				'na-status ' +
				(value === 2 ? 'na-ok' : value === 3 || value === 4 ? 'na-warn' : 'na-err'),
		},
		statusLabel(value),
	);
}
function protocolLabel(value) {
	var labels = {
		QUIC: _('QUIC'),
		UDP: 'UDP',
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
	['TLS_SNI', 'var(--na-primary)'],
	['QUIC_SNI', 'var(--na-purple)'],
	['QUIC_INIT', 'var(--na-indigo)'],
	['HTTP_HOST', 'var(--na-teal)'],
	['DNS_QUERY', 'var(--na-warning)'],
	['SIGNATURE', 'var(--na-rose)'],
];
var otherEngines = [
	['SAMPLE', 'var(--na-muted)'],
	['NONE', 'var(--na-border)'],
];
var protocolGroups = [
	['TLS_SNI', _('TLS'), 'l7_tls', 'var(--na-primary)'],
	['QUIC', _('QUIC'), 'l7_quic', 'var(--na-purple)'],
	['HTTP_HOST', _('HTTP'), 'l7_http', 'var(--na-teal)'],
	['DNS_QUERY', _('DNS'), 'l7_dns', 'var(--na-warning)'],
];
var categoryColors = [
	'var(--na-teal)', 'var(--na-indigo)', 'var(--na-warning)', 'var(--na-rose)',
	'var(--na-primary)', 'var(--na-purple)', 'var(--na-success)',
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
function controlInput(id, label, range) {
	return el('label', { class: 'na-field' }, [
		label,
		el('input', {
			id: id,
			type: 'number',
			min: range[0],
			max: range[1],
			step: 1,
			required: true,
			input: configEdited,
			change: configEdited,
		}),
		el('small', {}, _('Range: %s–%s').format(range[0], range[1])),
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
	config = config || {};
	var enabled = find('na-enabled');
	if (enabled && !state.configEdits[enabled.id]) {
		enabled.checked = n(config.enabled) === 1;
		setText('na-enabled-lbl', enabled.checked ? _('Enabled') : _('Disabled'));
	}
	[
		['na-dpi', config.dpi_mode],
		['na-port', config.port_scan_thresh],
		['na-fanout', config.fanout_thresh],
		['na-flood', config.flow_flood_thresh],
		['na-samples', config.max_sample_pkts],
	].forEach(function (pair) {
		var node = find(pair[0]);
		if (node && !state.configEdits[node.id] && pair[1] != null && node.value !== text(pair[1]))
			node.value = pair[1];
	});
}
function renderStatus(data) {
	var node = find('na-status');
	if (node) {
		clear(node);
		node.appendChild(statusBadge(statusCode(data)));
	}
	renderSettings(data);
	setText(
		'na-connection',
		state.paused
			? _('Refresh paused')
			: data.running === true
				? _('2s')
				: _('Waiting for auditor'),
	);
}

function coreDot(status) {
	return el('span', {
		class: 'na-core-dot' + (n(status) === 2 ? ' na-running' : ''),
		'aria-hidden': 'true',
	});
}

function coreStatus(data, status) {
	return n(status) === 2
		? _('RUNNING')
		: data.available
			? _('STOPPED')
			: _('UNAVAILABLE');
}

function peakSample(history, key) {
	return history.reduce(function (peak, sample) {
		return sample[key] != null && (!peak || sample[key] > peak[key]) ? sample : peak;
	}, null);
}
function pipelineView() {
	var stages = el('div', { class: 'na-stages' });
	[_('GDM1–4 Hardware Ports'), _('PPE Hardware Flow Table'), _('PCE Bypass Copy · CRSN 0x1b'),
		_('QDMA0/1 RX16 Exclusive Ring')].forEach(function (label, index) {
		if (index) stages.appendChild(svgEl('svg', {
			class: 'na-arrow', viewBox: '0 0 24 12', 'aria-hidden': 'true',
		}, [
			svgEl('path', { class: 'na-flow', d: 'M1 6H21' }),
			svgEl('path', { d: 'M17 2L22 6L17 10' }),
		]));
		stages.appendChild(el('div', { class: 'na-stage' }, [
			el('strong', {}, label), el('span', { class: 'na-muted' }),
			index === 3 ? el('div', { class: 'na-ring-meters', 'aria-hidden': 'true' }, [
				progressBar(0), progressBar(0),
			]) : null,
		]));
	});
	return el('div', { id: 'na-pipeline' }, [
		el('div', { class: 'na-empty', id: 'na-pipeline-notice' }),
		el('div', { id: 'na-pipeline-body' }, [
			stages,
			svgEl('svg', { class: 'na-branches', viewBox: '0 0 100 20', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [
				svgEl('path', { class: 'na-flow na-wide-branch', d: 'M88 0V7H16.5V20 M50 7V20 M83.5 7V20', 'vector-effect': 'non-scaling-stroke' }),
				svgEl('path', { class: 'na-flow na-short-branch', d: 'M50 0V20 M50 7H16.5V20 M50 7H83.5V20', 'vector-effect': 'non-scaling-stroke' }),
			]),
			el('div', { class: 'na-core-grid' }, [
				_('Core 4 · L3/L4 Behavior'), _('Core 5 · L7 + QUIC Decryption'), _('Core 6 · OAF Classification & Risk'),
			].map(function (label) {
				return el('div', { class: 'na-core' }, [
					el('strong', {}, [coreDot(), label]),
					el('div', { class: 'na-pill-line' }, [
						el('span', { class: 'na-pill' }), el('span', { class: 'na-pill' }), el('span', { class: 'na-pill' }),
					]),
				]);
			})),
		]),
	]);
}
function renderPipeline(data) {
	var node = find('na-pipeline'), notice = overviewNotice(data);
	var body = find('na-pipeline-body'), message = find('na-pipeline-notice');
	body.hidden = !!notice;
	message.hidden = !notice;
	message.textContent = notice;
	if (notice) return;
	var values = stats(data), header = data.hdr || {}, core6 = data.core6 || {};
	var latest = state.history[state.history.length - 1] || {}, peak = peakSample(state.history, 'throughput');
	var ratio = peak && peak.throughput ? clamp(latest.throughput / peak.throughput, 0, 1) : 0;
	node.style.setProperty('--na-flow-width', fixed(1 + 3 * ratio, 2) + 'px');
	node.style.setProperty('--na-flow-period', fixed(clamp(2 / (1 + Math.log(1 + n(latest.rx16Rate))), 0.2, 2), 2) + 's');
	node.classList.toggle('na-moving', latest.rx16Rate > 0);
	function reading(value, format) { return value == null ? '—' : (format || num)(value); }
	var meters = node.querySelectorAll('.na-ring-meters .na-bar-track');
	var rings = [256, 128].map(function (size, index) {
		var dma = values['rx16_q' + index + '_dma'], cpu = values['rx16_q' + index + '_cpu'];
		var label = _('Queue') + ' ' + num(index) + ': ';
		meters[index].hidden = dma == null || cpu == null;
		if (meters[index].hidden) return label + '—';
		var used = ((n(dma) - n(cpu)) % size + size) % size;
		meters[index].firstChild.style.width = (used * 100 / size) + '%';
		return label + num(used) + '/' + num(size);
	});
	var stageValues = node.querySelectorAll('.na-stage .na-muted');
	[
		_('%s Mbps').format(reading(latest.throughput, fixed)),
		_('%s bound · v4 %s / v6 %s').format(reading(values.foe_bound_total), reading(values.foe_v4_bound), reading(values.foe_v6_bound)),
		_('%s pkt/s').format(reading(latest.dpiPacketRate, fixed)) + ' · ' + _('Residual: %s').format(reading(values.foe_dpi_marked)),
		rings.join(' · '),
	].forEach(function (label, index) { stageValues[index].textContent = label; });
	var highestRisk = (data.clients || []).reduce(function (maximum, client) {
		return Math.max(maximum, n(client.risk_score));
	}, 0);
	var decoded = n(values.l7_tls) + n(values.l7_http) + n(values.l7_quic) + n(values.l7_dns);
	var cores = node.querySelectorAll('.na-core');
	[
		[header.core4_state, [_('%s scans/s').format(reading(latest.scanRate, fixed)),
			_('%s clients').format(reading(lanClientCount(data))), _('%s alerts').format(reading(values.alerts_total))]],
		[header.core5_state, [_('%s packets').format(reading(values.rx16_pkts)),
			_('%s L7').format(num(decoded)), _('%s clears').format(reading(values.dpi_clears_ok))]],
		[core6.state, [_('%s classified').format(reading((data.oaf || {}).classified_events)),
			_('%s rule hits').format(reading(core6.rule_hits_total)), _('Risk %s').format(num(highestRisk))]],
	].forEach(function (core, index) {
		var item = cores[index], pills = item.querySelectorAll('.na-pill');
		item.firstChild.title = coreStatus(data, core[0]);
		item.querySelector('.na-core-dot').classList.toggle('na-running', n(core[0]) === 2);
		core[1].forEach(function (label, offset) { pills[offset].textContent = label; });
	});
	cores[2].title = _('Active rules') + ': ' + reading(core6.rules_active);
}

function progressBar(proportion) {
	return el('span', { class: 'na-bar-track' }, [
		el('span', {
			class: 'na-bar-fill',
			style: 'width:' + clamp(proportion * 100, 0, 100) + '%',
		}),
	]);
}

var trendSeries = [
	['throughput', _('Hardware forwarding throughput'), _('%s Mbps'), 'var(--na-primary)'],
	['rx16Rate', _('RX16 bypass sampling'), _('%s pkt/s'), 'var(--na-purple)'],
	['dpiRate', _('DPI auto-clear rate'), _('%s /s'), 'var(--na-teal)'],
];
function trendPlot() {
	var ticks = [0, 0.5, 1].map(function () {
		return svgEl('g', { class: 'na-trend-tick' }, [
			svgEl('line', { class: 'na-chart-grid' }),
			svgText('', { 'text-anchor': 'end', class: 'na-chart-text' }),
			svgText('', { class: 'na-chart-text' }),
		]);
	});
	return svgEl('svg', { role: 'img', 'aria-label': _('Real-time throughput and bypass sampling trend') }, [
		svgText(_('Mbps'), { x: 0, y: 12, class: 'na-chart-text' }),
		svgText(_('Rate (/s)'), { x: '100%', y: 12, 'text-anchor': 'end', class: 'na-chart-text' }),
		svgEl('g', {}, ticks),
		svgEl('g', {}, trendSeries.map(function (series) {
			return svgEl('g', { class: 'na-trend-series' }, [
				svgEl('path', { class: 'na-chart-line', stroke: series[3] }),
				svgEl('circle', { r: 2.5, fill: series[3] }),
			]);
		})),
		svgEl('g', { class: 'na-trend-peak' }, [
			svgEl('circle', { r: 3.5 }), svgText('', { class: 'na-chart-text' }),
		]),
		svgText('', { class: 'na-chart-text na-trend-notice', x: '50%', y: '50%', 'text-anchor': 'middle' }),
		svgEl('g', {}, [_('−120s'), _('−60s'), _('Now')].map(function (label, index) {
			return svgText(label, { class: 'na-chart-text na-trend-time', 'text-anchor': ['start', 'middle', 'end'][index] });
		})),
	]);
}
function renderCharts(data) {
	var node = find('na-throughput-chart'), svg = node.firstChild;
	var notice = overviewNotice(data), history = notice ? [] : state.history;
	var latest = history[history.length - 1] || {}, peak = peakSample(history, 'throughput');
	var width = node.clientWidth || 560, left = Math.min(50, width / 5), right = width - left;
	var height = node.clientHeight || 200, bottom = height - 24;
	var mbpsMax = Math.max(1, peak ? peak.throughput : 0);
	var rateMax = history.reduce(function (maximum, sample) {
		return Math.max(maximum, n(sample.rx16Rate), n(sample.dpiRate));
	}, 1);
	function timeX(sample) { return right - (right - left) * (latest.time - sample.time) / 120000; }
	function valueY(value, maximum) { return bottom - (bottom - 30) * value / maximum; }
	function valueLabel(series, value) { return value == null ? '—' : series[2].format(fixed(value)); }
	svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
	svg.querySelectorAll('.na-trend-tick').forEach(function (tick, index) {
		var grid = tick.children[0], mbps = tick.children[1], rate = tick.children[2];
		var y = valueY(index, 2);
		grid.setAttribute('x1', left);
		grid.setAttribute('x2', right);
		grid.setAttribute('y1', y);
		grid.setAttribute('y2', y);
		mbps.setAttribute('x', left - 5);
		rate.setAttribute('x', right + 5);
		mbps.setAttribute('y', y + 3);
		rate.setAttribute('y', y + 3);
		mbps.textContent = fixed(index * mbpsMax / 2, mbpsMax < 10 ? 1 : 0);
		rate.textContent = fixed(index * rateMax / 2, rateMax < 10 ? 1 : 0);
	});
	svg.querySelectorAll('.na-trend-time').forEach(function (tick, index) {
		tick.setAttribute('x', left + (right - left) * index / 2);
		tick.setAttribute('y', height - 5);
	});
	var legends = find('na-throughput-legend').querySelectorAll('strong'), hasSamples = false;
	svg.querySelectorAll('.na-trend-series').forEach(function (group, index) {
		var series = trendSeries[index], key = series[0], maximum = index === 0 ? mbpsMax : rateMax;
		var path = '', move = true, end = group.lastChild;
		history.forEach(function (sample) {
			if (sample[key] == null) { move = true; return; }
			path += (move ? 'M' : 'L') + fixed(timeX(sample)) + ' ' + fixed(valueY(sample[key], maximum));
			move = false;
			hasSamples = true;
		});
		group.firstChild.setAttribute('d', path);
		end.setAttribute('visibility', latest[key] == null ? 'hidden' : 'visible');
		if (latest[key] != null) {
			end.setAttribute('cx', right);
			end.setAttribute('cy', valueY(latest[key], maximum));
		}
		legends[index].textContent = valueLabel(series, latest[key]);
	});
	var marker = svg.querySelector('.na-trend-peak'), peakLabel = valueLabel(trendSeries[0], peak && peak.throughput);
	marker.setAttribute('visibility', peak ? 'visible' : 'hidden');
	if (peak) {
		var peakX = timeX(peak), peakY = valueY(peak.throughput, mbpsMax), onRight = peakX > width / 2;
		marker.firstChild.setAttribute('cx', peakX);
		marker.firstChild.setAttribute('cy', peakY);
		marker.lastChild.setAttribute('x', peakX + (onRight ? -5 : 5));
		marker.lastChild.setAttribute('y', peakY - 7);
		marker.lastChild.setAttribute('text-anchor', onRight ? 'end' : 'start');
		marker.lastChild.textContent = _('Peak') + ' ' + peakLabel;
	}
	svg.querySelector('.na-trend-notice').textContent = notice || (hasSamples ? '' : _('Collecting samples…'));
	var kpis = find('na-throughput-kpis').querySelectorAll('strong');
	kpis[0].textContent = valueLabel(trendSeries[0], latest.throughput);
	kpis[1].textContent = peakLabel;
	kpis[2].textContent = latest.foeBound == null ? '—' : num(latest.foeBound);
}
function observePlots() {
	if (state.plotObserver) state.plotObserver.disconnect();
	state.plotObserver = new ResizeObserver(function (entries) {
		if (entries[0].contentRect.width && state.tab === 'overview') renderCharts(state.data);
	});
	state.plotObserver.observe(find('na-throughput-chart'));
}

function swatch(color) {
	return el('span', {
		class: 'na-swatch',
		style: 'background:' + color,
		'aria-hidden': 'true',
	});
}

function protocolMatches(event, protocol) {
	var key = engine(event);
	return (
		key === protocol || event.l7 === protocol || event.proto === protocol ||
		(protocol === 'QUIC' && (key === 'QUIC_SNI' || key === 'QUIC_INIT'))
	);
}

function categoryColor(key) {
	if (key === 'other') return 'var(--na-muted)';
	var index = 0;
	for (var offset = 0; offset < key.length; offset++)
		index = (index * 31 + key.charCodeAt(offset)) % categoryColors.length;
	return categoryColors[index];
}

function coverageRing() {
	var ring = { cx: 70, cy: 70, r: 58, 'stroke-width': 13, fill: 'none' };
	return el('div', { id: 'na-donut', class: 'na-donut' }, [
		svgEl('svg', { viewBox: '0 0 140 140', role: 'img', 'aria-label': _('Identification coverage') }, [
			svgEl('circle', Object.assign({}, ring, { class: 'na-ring-base' })),
			svgEl('circle', Object.assign({}, ring, { class: 'na-ring-classified', pathLength: 100,
				transform: 'rotate(-90 70 70)' })),
			svgText('', { x: 70, y: 68, 'text-anchor': 'middle', class: 'na-donut-center' }),
			svgText(_('Identification coverage'), { x: 70, y: 85, 'text-anchor': 'middle', class: 'na-donut-caption' }),
		]),
	]);
}
function compositionRows(data, categories) {
	if (!categories) {
		var hits = new Map();
		(data.events || []).forEach(function (event) { countKey(hits, engine(event)); });
		return engines.concat(otherEngines).filter(function (item) { return hits.has(item[0]); })
			.map(function (item) {
				return { key: item[0], label: protocolLabel(item[0]), hits: hits.get(item[0]), color: item[1] };
			});
	}
	var ranked = (data.categories || []).filter(function (item) { return n(item.hits) > 0; })
		.sort(function (first, second) { return n(second.hits) - n(first.hits); });
	var rows = ranked.slice(0, 6).map(function (item) {
		var key = categoryKey({ cat_name: item.name, cat_id: item.cat_id });
		return { key: key, label: item.name, hits: n(item.hits), bytes: item.bytes, color: categoryColor(key) };
	});
	var remainder = ranked.slice(6).reduce(function (sum, item) {
		return sum + n(item.hits);
	}, n((data.oaf || {}).unclassified_events));
	if (rows.length || remainder) rows.push({
		key: ranked.length > 6 ? null : 'other', label: _('Other'), hits: remainder, color: categoryColor('other'),
	});
	return rows;
}
function renderBreakdown(list, rows, field) {
	var previous = new Map(), focused = document.activeElement;
	Array.from(list.children).forEach(function (row) { previous.set(row.dataset.key, row); });
	var total = rows.reduce(function (sum, item) { return sum + item.hits; }, 0);
	rows.forEach(function (item, index) {
		var key = field + ':' + item.key, row = previous.get(key);
		if (!row) {
			var content = [el('span', { class: 'na-ellipsis' }), progressBar(0), el('span', { class: 'na-bar-count' })];
			var attrs = { class: 'na-bar-row na-breakdown-row', 'data-key': key };
			row = item.key == null ? el('div', attrs, content) : button(content, function () {
				jumpToStream(field, item.key);
			}, attrs);
		}
		previous.delete(key);
		if (list.children[index] !== row) list.insertBefore(row, list.children[index] || null);
		var percent = share(item.hits, total);
		row.firstChild.textContent = item.label;
		row.title = item.label + (item.bytes == null ? '' : ' · ' + bytes(item.bytes));
		row.style.setProperty('--na-bar-accent', item.color);
		row.children[1].firstChild.style.width = percent;
		row.lastChild.textContent = num(item.hits) + ' · ' + percent;
	});
	previous.forEach(function (row) { row.remove(); });
	if (list.contains(focused) && focused !== document.activeElement) focused.focus();
}
function renderComposition(data) {
	var notice = overviewNotice(data), categories = state.composition === 'category', oaf = data.oaf || {};
	var coverage = notice ? null : coveragePercent(oaf);
	var chart = find('na-donut'), percent = coverage == null ? '—' : _('%s%%').format(fixed(coverage));
	chart.classList.toggle('na-has-total', coverage != null);
	chart.querySelector('.na-ring-classified').setAttribute('stroke-dasharray', (coverage || 0) + ' ' + (100 - (coverage || 0)));
	chart.querySelector('.na-donut-center').textContent = percent;
	chart.firstChild.setAttribute('aria-label', _('Identification coverage') + ': ' + percent);
	setText('na-classified', !notice && oaf.classified_events != null ? num(oaf.classified_events) : '—');
	setText('na-unclassified', !notice && oaf.unclassified_events != null ? num(oaf.unclassified_events) : '—');
	var rows = notice ? [] : compositionRows(data, categories);
	renderBreakdown(find('na-donut-legend'), rows, state.composition);
	setText('na-composition-scope', categories ? _('Category breakdown') : _('Protocols in the live event ring'));
	var message = find('na-composition-notice');
	message.textContent = notice || (rows.length ? '' : _('No matching records'));
	message.hidden = !message.textContent;
	find('na-category-prompt').hidden = !!notice || !categories || oaf.loaded === true;
	['category', 'protocol'].forEach(function (mode) {
		find('na-composition-' + mode).setAttribute('aria-pressed', String(state.composition === mode));
	});
	var counters = find('na-protocol-footer').querySelectorAll('button');
	protocolGroups.forEach(function (group, index) {
		var value = stats(data)[group[2]];
		counters[index].disabled = !!notice || value == null;
		counters[index].lastChild.textContent = counters[index].disabled ? '—' : num(value);
	});
}

function keyedRows(parent, items, keyOf, draw) {
	var wanted = new Set(items.map(keyOf)), existing = new Map(), focused = document.activeElement;
	Array.from(parent.children).forEach(function (child) {
		if (wanted.has(child.dataset.key)) existing.set(child.dataset.key, child);
		else child.remove();
	});
	items.forEach(function (item, index) {
		var key = keyOf(item), child = draw(item, existing.get(key));
		if (!existing.has(key)) child.dataset.key = key;
		if (parent.children[index] !== child) parent.insertBefore(child, parent.children[index] || null);
	});
	if (focused && parent.contains(focused) && focused !== document.activeElement) focused.focus({ preventScroll: true });
}
function itemKey(item) { return item.key; }
function byHits(first, second) {
	return second.hits - first.hits || first.key.localeCompare(second.key);
}
function clientApplications(ring) {
	if (ring.apps) return ring.apps;
	var devices = new Map(), covered = new Set();
	function add(ip, item, hits) {
		var key = item.app_name ? appKey(item) : categoryKey(item);
		if (!devices.has(ip)) devices.set(ip, new Map());
		var apps = devices.get(ip);
		if (!apps.has(key)) apps.set(key, {
			key: key, label: item.app_name || item.cat_name || _('Regular web / Other'), hits: 0,
		});
		apps.get(key).hits += hits;
	}
	(ring.data.sankey_edges || []).forEach(function (edge) {
		var hits = n(edge.hits);
		if (!edge.client_ip || hits <= 0) return;
		add(edge.client_ip, edge, hits);
		covered.add(edge.client_ip);
	});
	ring.rows.forEach(function (row) {
		var ip = row.event.src_ip;
		if (ip && !covered.has(ip)) add(ip, row.event, 1);
	});
	ring.apps = devices;
	return devices;
}
function foldFlowNodes(nodes) {
	nodes.sort(byHits);
	if (nodes.length > 8) {
		var members = nodes.splice(7);
		nodes.push({ key: '@other', label: _('Other'), members: members,
			hits: members.reduce(function (sum, item) { return sum + item.hits; }, 0) });
	}
	return nodes;
}
function flowModel(ring) {
	if (ring.flow) return ring.flow;
	var devices = clientApplications(ring), clients = [], apps = new Map();
	devices.forEach(function (entries, ip) {
		if (!isLanClient(ring.data, ip)) return;
		var total = 0;
		entries.forEach(function (app) {
			if (!apps.has(app.key)) apps.set(app.key, { key: app.key, label: app.label, hits: 0 });
			apps.get(app.key).hits += app.hits;
			total += app.hits;
		});
		clients.push({ key: ip, label: dhcp(ring.data, ip) || ip, hits: total });
	});
	var left = foldFlowNodes(clients), right = foldFlowNodes(Array.from(apps.values()));
	function indexes(nodes) {
		var index = new Map();
		nodes.forEach(function (node, position) {
			(node.members || [node]).forEach(function (member) { index.set(member.key, position); });
		});
		return index;
	}
	var leftIndex = indexes(left), rightIndex = indexes(right);
	var matrix = left.map(function () { return right.map(function () { return 0; }); });
	leftIndex.forEach(function (position, ip) {
		devices.get(ip).forEach(function (app) { matrix[position][rightIndex.get(app.key)] += app.hits; });
	});
	ring.flow = { left: left, right: right, leftIndex: leftIndex, matrix: matrix };
	return ring.flow;
}
function flowClientKey(model, ip) {
	return model.leftIndex.has(ip) ? model.left[model.leftIndex.get(ip)].key : ip;
}
function hasFlowClient(model, key) {
	return key === '@other' ? model.left.some(function (item) { return item.key === key; }) : model.leftIndex.has(key);
}
function highlightFlow(graph, model, hovered) {
	var hover = (hovered === undefined ? graph.querySelector('.na-flow-node:hover') : hovered) ||
		graph.querySelector('.na-flow-node:focus-visible');
	var side = hover ? hover.dataset.side : 'left';
	var key = hover ? hover.dataset.key : flowClientKey(model, state.previewClient);
	graph.querySelectorAll('.na-flow-band').forEach(function (band) {
		var related = key && band.dataset[side] === key;
		band.classList.toggle('na-related', !!related);
		band.classList.toggle('na-dim', !!key && !related);
	});
}
function openFlowApp(key) {
	jumpToStream(key.indexOf('app:') === 0 ? 'app' : 'category', key);
}
function flowColumn(column, nodes, side, model) {
	keyedRows(column, nodes, itemKey, function (item, node) {
		if (!node) {
			node = button([el('span', { class: 'na-ellipsis' }), el('small')], function () {
				if (side === 'left') setPreviewClient(state.previewClient === item.key ? '' : item.key);
				else if (item.key !== '@other') openFlowApp(item.key);
				else {
					var picker = find('na-flow-picker');
					picker.hidden = !picker.hidden;
					picker.dataset.page = '0';
					renderDeviceMatrix(state.data);
					if (!picker.hidden) picker.firstChild.focus();
				}
			}, { class: 'na-flow-node', 'data-side': side });
		}
		var title = item.label + (side === 'left' && item.key !== '@other' && item.label !== item.key ? ' (' + item.key + ')' : '');
		node.title = title + ' · ' + _('%s hits').format(num(item.hits));
		node.firstChild.textContent = item.label;
		node.lastChild.textContent = num(item.hits);
		node.style.setProperty('--na-accent', side === 'left' ? 'var(--na-primary)' : categoryColor(item.key === '@other' ? 'other' : item.key));
		if (side === 'left') {
			node.setAttribute('aria-pressed', String(state.previewClient === item.key));
			node.classList.toggle('na-selected', flowClientKey(model, state.previewClient) === item.key);
		}
		else if (item.key === '@other') {
			node.setAttribute('aria-controls', 'na-flow-picker');
			node.setAttribute('aria-expanded', String(!find('na-flow-picker').hidden));
		}
		return node;
	});
}
function flowBands(svg, model, height) {
	var left = model.left, right = model.right;
	function labels(nodes) { return nodes.map(function (item) { return [item.key, item.label]; }); }
	var signature = JSON.stringify([labels(left), labels(right), model.matrix]);
	if (svg.dataset.signature === signature) return;
	svg.dataset.signature = signature;
	svg.setAttribute('viewBox', '0 0 100 ' + height);
	var links = [], outgoing = left.map(function () { return 0; }), incoming = right.map(function () { return 0; });
	model.matrix.forEach(function (row, from) {
		row.forEach(function (hits, to) {
			if (!hits) return;
			var weight = Math.sqrt(hits);
			links.push({ from: from, to: to, hits: hits, weight: weight });
			outgoing[from] += weight;
			incoming[to] += weight;
		});
	});
	var scale = 22 / Math.max.apply(null, outgoing.concat(incoming));
	outgoing.fill(0); incoming.fill(0);
	links.forEach(function (link) {
		link.width = Math.max(1, link.weight * scale);
		outgoing[link.from] += link.width;
		incoming[link.to] += link.width;
	});
	function offsets(sizes) {
		return sizes.map(function (size, index) { return (index + 0.5) * height / sizes.length - size / 2; });
	}
	var starts = offsets(outgoing), ends = offsets(incoming);
	clear(svg);
	links.forEach(function (link) {
		var from = left[link.from], to = right[link.to];
		var start = starts[link.from], end = ends[link.to], width = link.width;
		var path = 'M0,' + start + ' C50,' + start + ' 50,' + end + ' 100,' + end +
			' v' + width + ' C50,' + (end + width) + ' 50,' + (start + width) + ' 0,' + (start + width) + ' Z';
		svg.appendChild(svgEl('path', { class: 'na-flow-band', d: path, 'data-left': from.key, 'data-right': to.key,
			fill: categoryColor(to.key === '@other' ? 'other' : to.key) },
			[svgEl('title', {}, [_('%s → %s · %s hits').format(from.label, to.label, num(link.hits))])]));
		starts[link.from] += width;
		ends[link.to] += width;
	});
}
function flowView() {
	function highlight(event) {
		if (!state.liveRing) return;
		var graph = event.currentTarget, hovered;
		if (event.type === 'mouseover' || event.type === 'mouseout') {
			var target = event.type === 'mouseover' ? event.target : event.relatedTarget;
			hovered = target && target.closest && graph.contains(target) ? target.closest('.na-flow-node') : null;
		}
		highlightFlow(graph, flowModel(state.liveRing), hovered);
	}
	function page(step) {
		var picker = find('na-flow-picker');
		picker.dataset.page = String(n(picker.dataset.page) + step);
		renderDeviceMatrix(state.data);
	}
	return el('div', { id: 'na-device-matrix' }, [
		el('div', { class: 'na-flow-graph', mouseover: highlight, mouseout: highlight, focusin: highlight, focusout: highlight }, [
			el('div', { class: 'na-flow-nodes' }),
			svgEl('svg', { preserveAspectRatio: 'none', role: 'img', 'aria-label': _('Client to application Sankey') }),
			el('div', { class: 'na-flow-nodes' }),
		]),
		el('div', { class: 'na-toolbar-group na-flow-picker', id: 'na-flow-picker', hidden: true }, [
			el('select', { 'aria-label': _('Application / Category'), change: function () {
				if (this.value) openFlowApp(this.value);
			} }),
			button(_('Previous'), function () { page(-1); }), button(_('Next'), function () { page(1); }),
		]),
		el('div', { class: 'na-empty' }),
	]);
}
function renderDeviceMatrix(data) {
	var target = find('na-device-matrix'), graph = target.firstChild, picker = find('na-flow-picker');
	var notice = overviewNotice(data), model = !notice && state.liveRing && flowModel(state.liveRing);
	if (model && state.previewClient && !hasFlowClient(model, state.previewClient) &&
		!(state.liveRing.queuedClient === state.previewClient && state.liveRing.queuedRows.length && isLanClient(data, state.previewClient)) &&
		!(state.previewFrozen && hasFlowClient(flowModel(state.previewFrozen), state.previewClient))) state.previewClient = '';
	graph.hidden = !model || !model.left.length;
	target.lastChild.hidden = !graph.hidden;
	if (graph.hidden) {
		target.lastChild.textContent = notice || _('No client flows yet');
		picker.hidden = true;
		return;
	}
	var height = Math.max(80, 36 * Math.max(model.left.length, model.right.length));
	graph.style.height = height + 'px';
	var members = model.right[model.right.length - 1].members;
	if (!members) picker.hidden = true;
	if (!picker.hidden) {
		var page = clamp(picker.dataset.page, 0, Math.ceil(members.length / 32) - 1), start = page * 32;
		picker.dataset.page = String(page);
		updateFilterSelect(picker.firstChild, new Map(members.slice(start, start + 32).map(function (item) {
			return [item.key, item.label];
		})), '', _('Application / Category'));
		picker.children[1].hidden = picker.children[2].hidden = members.length <= 32;
		picker.children[1].disabled = !page;
		picker.children[2].disabled = start + 32 >= members.length;
	}
	flowColumn(graph.firstChild, model.left, 'left', model);
	flowColumn(graph.lastChild, model.right, 'right', model);
	flowBands(graph.children[1], model, height);
	highlightFlow(graph, model);
}

function recordProtocolHeat(data) {
	var buckets = state.heatBuckets, lastSecond = Math.floor(state.lastTime / 1000);
	var events = data.events || [], sequenced = events.every(function (event) { return event.seq != null; });
	var cursor = sequenced ? state.heatSequence : null, newest = cursor;
	if (cursor == null) buckets.clear();
	buckets.forEach(function (counts, second) {
		if (second <= lastSecond - 60) buckets.delete(second);
	});
	events.forEach(function (event) {
		var sequence = n(event.seq) >>> 0;
		if (cursor != null && ((sequence - cursor) | 0) <= 0) return;
		if (newest == null || ((sequence - newest) | 0) > 0) newest = sequence;
		var instant = eventTime(data, event, true), second = Math.floor(instant / 1000);
		if (instant == null || second <= lastSecond - 60 || second > lastSecond) return;
		var key = engine(event);
		if (!engines.some(function (item) { return item[0] === key; })) return;
		if (!buckets.has(second)) buckets.set(second, new Map());
		countKey(buckets.get(second), key);
	});
	state.heatSequence = sequenced ? newest : null;
}
function heatmapRow(item) {
	var label = protocolLabel(item[0]), cells = [];
	function openStream() { jumpToStream('protocol', item[0]); }
	for (var second = 0; second < 60; second++)
		cells.push(button('', openStream, { class: 'na-heat-cell', tabindex: second === 59 ? 0 : -1 }));
	return el('div', { class: 'na-heat-row', style: '--na-heat-color:' + item[1] }, [
		el('span', { class: 'na-heat-label' }, [label, el('small', { class: 'na-meta' })]),
		el('div', { class: 'na-heat-bins', role: 'group', 'aria-label': label,
			focusin: function (event) {
				var previous = this.querySelector('[tabindex="0"]');
				if (previous) previous.tabIndex = -1;
				event.target.tabIndex = 0;
			},
			keydown: function (event) {
				var index = cells.indexOf(event.target);
				var next = { Home: 0, End: 59, ArrowLeft: index - 1, ArrowRight: index + 1 }[event.key];
				if (index < 0 || next == null) return;
				event.preventDefault();
				cells[clamp(next, 0, 59)].focus();
			},
		}, cells),
	]);
}
function renderTimeline(data) {
	var node = find('na-timeline'), notice = overviewNotice(data);
	if (!node.firstChild) {
		node.appendChild(el('div', { class: 'na-heat-grid' }, engines.map(heatmapRow).concat([
			el('div', { class: 'na-heat-axis' }, [
				el('span', {}, _('−60s')), el('span', {}, _('−%s s').format(30)), el('span', {}, _('Now')),
			]),
			el('div', { class: 'na-heat-scale', 'aria-label': _('Events per second') }, [
				el('span', {}, num(0)), el('span', { class: 'na-heat-ramp', 'aria-hidden': 'true' }), el('span'),
			]),
		])));
		node.appendChild(el('div', { class: 'na-empty' }));
	}
	var grid = node.firstChild, message = node.lastChild;
	grid.hidden = !!notice;
	if (notice) {
		message.textContent = notice;
		message.hidden = false;
		return;
	}
	var start = Math.floor(state.lastTime / 1000) - 59, maximum = 0, columns = [];
	for (var second = start; second < start + 60; second++) {
		var bucket = state.heatBuckets.get(second);
		if (bucket) bucket.forEach(function (hits) { maximum = Math.max(maximum, hits); });
		columns.push({ time: new Date(second * 1000).toLocaleTimeString(), counts: bucket });
	}
	engines.forEach(function (item, index) {
		var row = grid.children[index], cells = row.lastChild.children;
		var label = protocolLabel(item[0]), total = 0;
		columns.forEach(function (column, offset) {
			var hits = column.counts ? column.counts.get(item[0]) || 0 : 0;
			total += hits;
			var cell = cells[offset];
			cell.title = _('%s · %s · %s events').format(label, column.time, num(hits));
			cell.style.setProperty('--na-intensity', hits ? fixed(0.2 + 0.8 * Math.sqrt(hits / maximum), 2) : '0');
		});
		row.firstChild.lastChild.textContent = num(total);
	});
	var scale = grid.lastChild;
	scale.lastChild.textContent = num(maximum);
	scale.classList.toggle('na-zero', maximum === 0);
	message.textContent = maximum ? '' : _('No recent events');
	message.hidden = !!maximum;
}
function renderDomains(data, targetId) {
	var node = find(targetId || 'na-domains');
	if (!node) return;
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
		if (isLanClient(data, event.src_ip)) aggregate[host].clients.add(event.src_ip);
		countKey(aggregate[host].protocols, engine(event));
		if (event.app_name) countKey(aggregate[host].apps, event.app_name);
	});
	var hosts = Object.keys(aggregate)
		.sort(function (a, b) {
			return aggregate[b].count - aggregate[a].count;
		})
		.slice(0, 6);
	var signature = JSON.stringify(
		hosts.map(function (host) {
			var entry = aggregate[host];
			return [
				host,
				entry.count,
				entry.clients.size,
				leading(entry.apps),
				leading(entry.protocols),
			];
		}),
	);
	if (
		node.dataset.signature === signature ||
		(node.contains(document.activeElement) && (!targetId || hosts.length))
	)
		return;
	node.dataset.signature = signature;
	clear(node);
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
		var label = app || protocolLabel(dominant);
		node.appendChild(
			button(
				[
					el('span', { class: 'na-domain-label' }, [
						el('span', { class: 'na-bar-host na-ellipsis', title: host }, host),
						el(
							'span',
							{
								class:
									'na-badge na-ellipsis ' +
									(app ? 'na-app' : protocolClass(dominant)),
								title: label,
							},
							label,
						),
					]),
					progressBar(entry.count / maximum),
					el(
						'span',
						{ class: 'na-bar-count' },
						_('%s hits · %s devices').format(
							num(entry.count),
							num(entry.clients.size),
						),
					),
				],
				function () {
					jumpToStream('domain', host);
				},
				{ class: 'na-bar-row na-domain', title: host },
			),
		);
	});
}
function renderAnalytics(data) {
	renderCharts(data);
	renderComposition(data);
	var live = overviewNotice(data) ? {} : data;
	renderDomains(live, 'na-overview-domains');
	renderDeviceMatrix(data);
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
function renderRankings(data) {
	var categories = categoryRows(data);
	var total = categories.reduce(function (sum, item) { return sum + n(item.hits); }, 0);

	function renderRows(nodeId, items, field, denominator, key) {
		var node = find(nodeId);
		if (!node) return;
		clear(node);
		items = items.filter(function (item) { return n(item.hits) > 0; });
		if (!items.length) {
			node.appendChild(empty(_('No matching records')));
			return;
		}
		items.slice(0, 8).forEach(function (item) {
			node.appendChild(button([
				el('span', { class: 'na-rank-name' }, [
					el('strong', {}, item.name),
					item.cat_name ? el('small', {}, item.cat_name) : null,
				]),
				progressBar(denominator ? n(item.hits) / denominator : 0),
				el('span', { class: 'na-bar-count' },
					num(item.hits) + ' · ' + share(item.hits, denominator)),
			], function () {
				jumpToStream(field, key(item));
			}, { class: 'na-bar-row na-rank-row' }));
		});
	}

	renderRows(
		'na-app-table',
		(data.top_apps || []).slice().sort(function (a, b) {
			return n(b.hits) - n(a.hits);
		}),
		'app',
		n((data.oaf || {}).classified_events),
		function (item) { return appKey({ app_name: item.name, app_id: item.app_id }); },
	);
	renderRows('na-category-table', categories, 'category', total, categoryKey);
	renderDomains(data);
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
		(state.protocol === 'ALL' || protocolMatches(event, state.protocol))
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
	state.root.querySelectorAll('.na-proto-pills button').forEach(function (button) {
		button.setAttribute('aria-pressed', String(button.dataset.protocol === state.protocol));
	});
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
function eventTime(data, event, milliseconds, observedAt) {
	var uptime = stats(data).uptime_ms;
	var age = n(uptime) - n(event.ts_ms);
	if (age < -0x80000000) age += 0x100000000;
	var instant = event.recorded != null ? event.recorded * 1000
		: event.ts_ms == null || uptime == null ? null
		: (observedAt == null ? state.lastTime : observedAt) - Math.max(0, age);
	if (milliseconds) return instant;
	if (instant == null) return '—';
	var date = new Date(instant);
	return event.recorded != null ? date.toLocaleString() : date.toLocaleTimeString();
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
function historyPresets() {
	var custom = el('input', {
		type: 'number', id: 'na-retention-custom', min: 1, max: 720, step: 1,
		input: retentionEdited,
	});
	var preset = el('select', { id: 'na-retention', change: function () {
		find('na-retention-custom-field').hidden = this.value !== 'custom';
		retentionEdited();
	} }, [
		option('0', _('Off (delete history)')),
		option('6', _('%s hours').format(6)),
		option('12', _('%s hours').format(12)),
		option('24', _('%s hours').format(24)),
		option('custom', _('Custom retention (hours)')),
	]);
	return el('div', { class: 'na-field-grid' }, [
		el('label', { class: 'na-field' }, [_('Retention'), preset]),
		el('label', { class: 'na-field', id: 'na-retention-custom-field' }, [
			_('Custom retention (hours)'), custom,
		]),
	]);
}
function updateRetention(hours) {
	var preset = find('na-retention');
	if (!preset || state.retentionDirty) return;
	var custom = [0, 6, 12, 24].indexOf(hours) < 0;
	preset.value = custom ? 'custom' : String(hours);
	find('na-retention-custom-field').hidden = !custom;
	find('na-retention-custom').value = hours || state.lastHistoryHours;
}
function confirmRetention(hours) {
	return hours !== 0 || !n(state.data.history_hours) || window.confirm(_('Delete all locally retained events?'));
}
function setHistory(hours) {
	return historySave(hours).then(function (result) {
		if (!result || !result.ok) throw new Error(translateArchiveError());
		state.data.history_hours = hours;
		archive.selected = hours > 0;
		archive.key = '';
		archive.filters = '';
		find('na-source').value = archive.selected ? 'archive' : 'live';
		if (state.tab === 'stream' || !find('na-status')) renderEvents(state.data);
	}, function () {
		throw new Error(translateArchiveError());
	});
}
function historyControls() {
	return el('div', { class: 'na-history-bar' }, [
		el('select', {id:'na-source', 'aria-label':_('Event source'), change:function () {
			archive.selected = this.value === 'archive'; archive.key = ''; archive.filters = '';
			renderEvents(state.data);
		}}, [option('live', _('Live ring (latest 512)')), option('archive', _('Local history'))]),
		el('div', { id:'na-history-nav', class:'na-toolbar-group' })
	]);
}
function translateArchiveError() { return _('Local history unavailable. Check storage and the collector in NPU diagnostics.'); }
function loadArchive(data) {
	var nav = find('na-history-nav'), node = find('na-events');
	var search = state.filter.trim().toLowerCase();
	var hosts = Object.keys(data.dhcp_hosts || {}).filter(function (ip) {
		return search && data.dhcp_hosts[ip].toLowerCase().includes(search);
	});
	var filters = [search,state.client,state.domain,state.category,state.app,state.protocol,hosts];
	var sig = JSON.stringify(filters);
	if (archive.filters !== sig) {
		archive.filters = sig; archive.before = 0; archive.previous = [];
	}
	var key = JSON.stringify([archive.before, sig, data.history_hours, Math.floor(Date.now() / 10000)]);
	if (archive.key === key) return;
	var keepRows = archive.rows.length && archive.page === archive.before && archive.lastFilters === sig;
	archive.key = key;
	archive.page = archive.before;
	archive.lastFilters = sig;
	if (!keepRows || !data.history_hours) {
		archive.rows = [];
		clear(nav); clear(node);
	}
	if (!data.history_hours) { node.textContent = _('Enable retention to collect local history.'); return; }
	if (!keepRows) node.textContent = _('Loading…');
	historyRead.apply(null, [archive.before].concat(filters)).then(function (res) {
		if (archive.key !== key || !archive.selected) return;
		if (res.error || !Array.isArray(res.events)) throw Error();
		archive.rows = res.events;
		clear(nav);
		drawEventRows(data, res.events);
		if (res.lost) nav.appendChild(el('small', {}, _('Missed between collections: %s').format(res.lost)));
		function control(label, action, disabled) {
			var b = button(label, action); b.disabled = disabled; nav.appendChild(b);
		}
		control(_('Previous'), function () { archive.before = archive.previous.pop(); loadArchive(data); }, !archive.previous.length);
		control(_('Next'), function () { archive.previous.push(archive.before); archive.before = res.events[res.events.length-1].archive_id; loadArchive(data); }, !res.more);
		control(_('Refresh'), function () { archive.key = ''; loadArchive(data); }, false);
	}).catch(function () {
		if (archive.key === key && archive.selected) { node.textContent = translateArchiveError(); archive.key = ''; }
	});
}
function setPreviewClient(value) {
	state.previewClient = value;
	renderDeviceMatrix(state.data);
	renderEvents(state.data, true);
}
function previewBatch(ring, client, queued) {
	var rows = [], model = client === '@other' && flowModel(ring);
	for (var index = 0; index < ring.rows.length && rows.length < 8; index++) {
		var item = ring.rows[index], ip = item.event.src_ip;
		if (!client || client === ip || (model && flowClientKey(model, ip) === client)) rows.push(item);
	}
	if (!queued || !queued.length) return rows;
	var seen = new Set(rows.map(itemKey));
	queued.forEach(function (item) {
		if (!seen.has(item.key) && (!model || flowClientKey(model, item.event.src_ip) === client)) rows.push(item);
	});
	return rows.sort(recentFirst.bind(null, ring)).slice(0, 8);
}
function previewCard() {
	return overviewCard(_('Real-time event stream'),
		el('div', { class: 'na-toolbar na-preview-controls' }, [
			el('select', { id: 'na-preview-client', 'aria-label': _('LAN client (DHCP)'),
				change: function () { setPreviewClient(this.value); } }),
			button(_('Pause'), function () {
				state.previewFrozen = state.previewFrozen ? null : state.liveRing;
				state.previewPending = 0;
				setPreviewClient(state.previewClient);
			}, { id: 'na-preview-pause', 'aria-controls': 'na-preview', 'aria-pressed': 'false' }),
			el('small', { id: 'na-preview-pending', class: 'na-muted', role: 'status' }),
			button(_('View all logs') + ' →', function () { jumpToStream('protocol', 'ALL'); }, { class: 'na-link' }),
		]), [
			el('div', { id: 'na-preview', class: 'na-preview' }, [
				el('ul', { class: 'na-feed' }), el('div', { class: 'na-empty' }),
			]),
		]);
}
function previewRow(ring, item, row, previous) {
	var event = item.event;
	if (!row) {
		var instant = eventTime(ring.data, event, false, ring.time);
		row = el('li', { class: newInRing(previous, event, item.key) ? 'na-feed-row na-arrived' : 'na-feed-row' }, [
			el('small', { title: instant + (event.seq == null ? '' : ' · #' + event.seq) }, instant),
			el('strong'), el('span', { class: 'na-badge' }), el('span', { class: 'na-feed-domain' }), el('span', { class: 'na-feed-app' }),
		]);
	}
	function label(index, value, title) {
		var part = row.children[index];
		if (part.textContent !== value) part.textContent = value;
		if (part.title !== title) part.title = title;
	}
	var host = dhcp(ring.data, event.src_ip), source = endpoint(event.src_ip, event.src_port);
	var destination = endpoint(event.dst_ip, event.dst_port), app = event.app_name || event.cat_name || _('Regular web / Other');
	label(1, host || event.src_ip || '—', [host, source].filter(Boolean).join(' · '));
	label(2, eventEngineLabel(event), eventEngineLabel(event) + ' · ' + (event.dpi_cleared ? _('DPI cleared') : _('DPI pending')));
	var group = engines.find(function (item) { return item[0] === engine(event); });
	row.children[2].style.setProperty('--na-accent', group ? group[1] : 'var(--na-muted)');
	label(3, event.host || destination || '—', [event.host, destination].filter(Boolean).join(' · '));
	label(4, app, event.app_name && event.cat_name ? app + ' · ' + event.cat_name : app);
	return row;
}
function renderPreview(data) {
	var node = find('na-preview'), list = node.firstChild, message = node.lastChild;
	var pause = find('na-preview-pause'), select = find('na-preview-client');
	var ring = state.previewFrozen || state.liveRing, notice = overviewNotice(data), frozen = !!state.previewFrozen;
	pause.disabled = select.disabled = !!notice;
	pause.textContent = frozen ? _('Resume') : _('Pause');
	pause.setAttribute('aria-pressed', String(frozen));
	var pending = frozen ? _('%s new events').format(num(state.previewPending)) : '';
	var counter = find('na-preview-pending');
	if (counter.textContent !== pending) counter.textContent = pending;
	if (notice || !ring) {
		clear(list);
		list._ring = null;
		updateFilterSelect(select, new Map(), '', _('All clients'));
		message.textContent = notice || _('No recent events');
		message.hidden = false;
		return;
	}
	if (list._ring === ring && list.dataset.client === state.previewClient) return;
	var previous = list._ring, clients = new Set(), model = flowModel(ring);
	var filtered = ring.queuedClient === state.previewClient ? ring.queuedRows : previewBatch(ring, state.previewClient);
	var hasOther = false;
	ring.rows.forEach(function (item) {
		var ip = item.event.src_ip, group = flowClientKey(model, ip);
		if (isLanClient(ring.data, ip)) clients.add(ip);
		if (group === '@other') hasOther = true;
	});
	if (state.previewClient && state.previewClient !== '@other') clients.add(state.previewClient);
	var options = new Map(Array.from(clients).sort().map(function (ip) {
		var host = dhcp(ring.data, ip);
		return [ip, host ? host + ' (' + ip + ')' : ip];
	}));
	if (hasOther || state.previewClient === '@other') options.set('@other', _('Other clients'));
	updateFilterSelect(select, options, state.previewClient, _('All clients'));
	if (previous && previous.epoch !== ring.epoch) { clear(list); previous = null; }
	keyedRows(list, filtered, itemKey, function (item, row) { return previewRow(ring, item, row, previous); });
	list._ring = ring;
	list.dataset.client = state.previewClient;
	message.textContent = state.previewClient ? _('No matching records') : _('No recent events');
	message.hidden = !!filtered.length;
}
function renderEvents(data, preview) {
	if (preview) return renderPreview(data);
	renderFilters();
	if (archive.selected) return loadArchive(data);
	clear(find('na-history-nav'));
	drawEventRows(data, sortedEvents(data).filter(eventMatches));
}
function drawEventRows(data, records) {
	var node = find('na-events');
	if (!node) return;

	var headers = eventHeaders();
	var rows = records.map(
		function (event) {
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
		},
	);
	var left = node.firstChild ? node.firstChild.scrollLeft : 0;
	var body = table(headers, rows);
	clear(node);
	node.appendChild(body);
	body.scrollLeft = left;
	if (!rows.length && !archive.selected)
		node.appendChild(el('small', {}, _('Rankings use cumulative hits. Matching details may have left the latest 512 events. Search local history if retention was enabled.')));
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
	(archive.selected ? archive.rows : sortedEvents(state.data).filter(eventMatches))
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
	return score >= 70 ? 'var(--na-critical)' : score >= 30 ? 'var(--na-warning)' : 'var(--na-success)';
}
var profileState = { selectedIp: '', riskFilter: 'all' };

function exportProfiles(data) {
	var payload = {
		captured_at: Math.floor(Date.now() / 1000),
		clients: data.clients || [],
		sankey_edges: data.sankey_edges || [],
		dhcp_hosts: data.dhcp_hosts || {},
	};
	var url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
	var a = el('a', { href: url, download: 'npu-client-profiles.json' });
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function clientProfiles() {
	var filterSel = el('select', {
		id: 'na-profile-filter',
		'aria-label': _('Client risk filter'),
		change: function () {
			profileState.riskFilter = this.value;
			renderClients(state.data);
		},
	}, [
		option('all', _('All clients')),
		option('risk', _('Risk alerts only')),
	]);
	return el('div', { class: 'na-pane' }, [
		el('section', { class: 'na-card' }, [
			el('div', { class: 'na-phead' }, [
				el('div', {}, [
					el('h2', { class: 'na-title' }, _('Client behavior profiles')),
					el('p', { class: 'na-subtitle' }, _('Inspect recent traffic, application mix, risk events and recognition per client.')),
				]),
				el('div', { class: 'na-pfilters' }, [
					filterSel,
					button('‹', function () {
						var g = find('na-profile-grid');
						if (g) g.scrollBy({ left: -320, behavior: 'smooth' });
					}, { class: 'na-btn', 'aria-label': _('Scroll left') }),
					button('›', function () {
						var g = find('na-profile-grid');
						if (g) g.scrollBy({ left: 320, behavior: 'smooth' });
					}, { class: 'na-btn', 'aria-label': _('Scroll right') }),
					button(_('Export profiles'), function () { exportProfiles(state.data || {}); }),
				]),
			]),
			el('div', { id: 'na-clients', class: 'na-empty', hidden: true }),
			el('div', { id: 'na-profile-grid', class: 'na-pgrid' }),
		]),
		el('div', { id: 'na-profile-detail', class: 'na-pdetail', hidden: true }, [
			el('section', { class: 'na-card' }, [
				el('div', { class: 'na-pdetail-h' }, [
					el('h3', { id: 'na-profile-trend-title', class: 'na-title' }, _('Selected client')),
					el('span', { class: 'na-muted' }, _('Recent 40s')),
				]),
				el('canvas', { id: 'na-profile-trend', style: 'width:100%;height:210px;display:block' }),
				el('div', { class: 'na-chart-legend' }, [
					el('span', { class: 'na-legend-item' }, [
						el('span', { class: 'na-swatch', style: 'background:var(--na-primary)' }),
						_('Audit events / poll'),
					]),
				]),
			]),
			el('section', { class: 'na-card' }, [
				el('div', { class: 'na-pdetail-h' }, [
					el('h3', { class: 'na-title' }, _('Application composition')),
				]),
				el('div', { id: 'na-profile-cats', class: 'na-pcats' }),
				el('div', { id: 'na-profile-updated', class: 'na-pfoot' }, ''),
			]),
		]),
	]);
}

function drawProfileTrend(ip) {
	var canvas = find('na-profile-trend');
	if (!canvas || !canvas.isConnected) return;
	var dpr = Math.min(window.devicePixelRatio || 1, 2);
	var w = canvas.clientWidth || 560, h = canvas.clientHeight || 210;
	if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round(h * dpr);
	}
	var ctx = canvas.getContext('2d');
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);

	var cs = getComputedStyle(canvas.closest('.na-root') || document.documentElement);
	var cPri = cs.getPropertyValue('--na-primary').trim() || '#3987e5';
	var cMuted = cs.getPropertyValue('--na-muted').trim() || '#7a8294';
	var cBorder = cs.getPropertyValue('--na-border').trim() || '#2d323d';

	var series = state.clientRates.get(ip);
	var now = state.liveRing.time || Date.now();
	var vals = [];
	if (series && series.points) {
		for (var i = 0; i < series.points.length; i++) {
			var pt = series.points[(series.next + i) % series.points.length];
			if (pt && now - pt.time <= 60000) vals.push(pt.hits);
		}
	}
	while (vals.length < 2) vals.unshift(0);

	var pl = 38, pr = 14, pt0 = 14, pb = 24, cw = w - pl - pr, ch = h - pt0 - pb;
	var mx = Math.max(10, Math.max.apply(null, vals));
	mx = Math.ceil(mx / 5) * 5;

	ctx.font = '11px ui-monospace,SFMono-Regular,Consolas,monospace';
	ctx.textBaseline = 'middle';
	for (var g = 0; g <= 4; g++) {
		var y = pt0 + (ch * g) / 4;
		ctx.strokeStyle = cBorder;
		ctx.globalAlpha = 0.45;
		ctx.setLineDash([3, 4]);
		ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(pl + cw, y); ctx.stroke();
		ctx.setLineDash([]);
		ctx.globalAlpha = 1;
		ctx.fillStyle = cMuted;
		ctx.textAlign = 'right';
		ctx.fillText(String(Math.round(mx * (1 - g / 4))), pl - 6, y);
	}
	ctx.textAlign = 'center';
	ctx.textBaseline = 'top';
	ctx.fillStyle = cMuted;
	[['-40s', 0], ['-20s', 0.5], [_('Now'), 1]].forEach(function (tk) {
		ctx.fillText(tk[0], pl + cw * tk[1], pt0 + ch + 7);
	});

	var X = function (idx) { return pl + (cw * idx) / Math.max(1, vals.length - 1); };
	var Y = function (v) { return pt0 + ch - (Math.min(v, mx) / mx) * ch; };

	ctx.beginPath();
	vals.forEach(function (v, idx) {
		if (idx === 0) ctx.moveTo(X(idx), Y(v));
		else ctx.lineTo(X(idx), Y(v));
	});
	ctx.strokeStyle = cPri;
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.lineTo(X(vals.length - 1), pt0 + ch);
	ctx.lineTo(X(0), pt0 + ch);
	ctx.closePath();
	var grad = ctx.createLinearGradient(0, pt0, 0, pt0 + ch);
	grad.addColorStop(0, 'rgba(57,135,229,0.28)');
	grad.addColorStop(1, 'rgba(57,135,229,0.0)');
	ctx.fillStyle = grad;
	ctx.fill();

	var pi = 0;
	for (var k = 1; k < vals.length; k++) if (vals[k] > vals[pi]) pi = k;
	if (vals[pi] > 0) {
		var px = X(pi), py = Y(vals[pi]), right = px > pl + cw - 72;
		ctx.fillStyle = cPri;
		ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
		ctx.textBaseline = 'bottom';
		ctx.textAlign = right ? 'right' : 'left';
		ctx.fillText(_('Peak %s').format(vals[pi]), px + (right ? -6 : 6), py - 4);
	}
	ctx.fillStyle = cPri;
	ctx.beginPath(); ctx.arc(X(vals.length - 1), Y(vals[vals.length - 1]), 3, 0, Math.PI * 2); ctx.fill();
}

function renderClients(data) {
	var message = find('na-clients'), grid = find('na-profile-grid'), detail = find('na-profile-detail');
	if (!grid) return;
	var notice = overviewNotice(data);
	var byIp = new Map();

	if (!notice) {
		(data.clients || []).forEach(function (c) {
			if (!c.ip || !isLanClient(data, c.ip)) return;
			byIp.set(c.ip, {
				ip: c.ip,
				active_flows: n(c.active_flows),
				risk_score: n(c.risk_score),
				alerts: n(c.port_scan_hits) + n(c.high_fanout_hits) + n(c.flow_flood_hits) + n(c.watch_hits),
				events: 0,
				apps: new Map(),
				lastActivity: '',
				online: n(c.active_flows) > 0,
			});
		});
		(data.sankey_edges || []).forEach(function (edge) {
			var ip = edge.client_ip;
			if (!ip || !isLanClient(data, ip)) return;
			if (!byIp.has(ip)) {
				byIp.set(ip, { ip: ip, active_flows: 0, risk_score: 0, alerts: 0, events: 0, apps: new Map(), lastActivity: '', online: true });
			}
			var item = byIp.get(ip);
			var hits = n(edge.hits);
			item.events += hits;
			var label = edge.app_name || edge.cat_name || _('Regular web / Other');
			item.apps.set(label, (item.apps.get(label) || 0) + hits);
		});
		(data.events || []).forEach(function (ev) {
			var ip = ev.src_ip;
			if (!ip || !isLanClient(data, ip)) return;
			if (!byIp.has(ip)) {
				byIp.set(ip, { ip: ip, active_flows: 0, risk_score: 0, alerts: 0, events: 0, apps: new Map(), lastActivity: '', online: true });
			}
			var item = byIp.get(ip);
			if (!item.lastActivity) {
				if (ev.host) item.lastActivity = _('Visited %s').format(ev.host);
				else if (ev.app_name) item.lastActivity = ev.app_name;
				else item.lastActivity = ev.proto + ' :' + ev.dst_port;
			}
			if (item.events === 0) {
				var lbl = ev.app_name || ev.cat_name || _('Regular web / Other');
				item.apps.set(lbl, (item.apps.get(lbl) || 0) + 1);
			}
		});
		(data.alerts || []).forEach(function (al) {
			var ip = al.client_ip;
			if (ip && byIp.has(ip) && !byIp.get(ip).lastActivity)
				byIp.get(ip).lastActivity = alertLabel(al.type);
		});
	}

	var list = Array.from(byIp.values()).filter(function (item) {
		if (profileState.riskFilter === 'risk') return item.risk_score >= 30 || item.alerts > 0;
		return true;
	});
	list.sort(function (a, b) {
		return b.risk_score - a.risk_score || b.events - a.events || b.active_flows - a.active_flows || a.ip.localeCompare(b.ip);
	});

	message.hidden = !!list.length;
	message.textContent = notice || _('No active LAN clients detected');
	grid.hidden = !list.length;
	if (!list.length) {
		if (detail) detail.hidden = true;
		clear(grid);
		return;
	}

	if (!profileState.selectedIp || !byIp.has(profileState.selectedIp))
		profileState.selectedIp = list[0].ip;

	clear(grid);
	var palette = ['#3987e5', '#199e70', '#e66767', '#9261d6', '#c98500', '#64748b'];
	list.forEach(function (item, idx) {
		var host = dhcp(data, item.ip);
		var displayName = host || item.ip;
		var initial = displayName.replace(/^[^A-Za-z0-9\u4e00-\u9fff]+/, '').charAt(0).toUpperCase() || 'L';
		var avClass = idx % 3 === 1 ? 'na-avatar alt1' : idx % 3 === 2 ? 'na-avatar alt2' : 'na-avatar';
		var riskCls = item.risk_score >= 60 ? 'high' : (item.risk_score >= 25 || item.alerts > 0 ? 'med' : 'ok');
		var riskTxt = riskCls === 'high' ? _('High risk') : riskCls === 'med' ? _('Medium risk') : _('Normal');

		var appEntries = Array.from(item.apps.entries()).sort(function (a, b) { return b[1] - a[1]; });
		var totalHits = appEntries.reduce(function (s, e) { return s + e[1]; }, 0) || 1;
		var top3 = appEntries.slice(0, 3);
		var eventCount = item.events || totalHits;
		var appCount = appEntries.filter(function (e) { return e[0] !== _('Regular web / Other'); }).length || appEntries.length;

		var cardEl = el('article', {
			class: 'na-pcard' + (profileState.selectedIp === item.ip ? ' na-selected' : ''),
			click: function () {
				profileState.selectedIp = item.ip;
				renderClients(state.data);
			},
		}, [
			el('div', { class: 'na-pcard-h' }, [
				el('div', { class: avClass }, initial),
				el('div', { class: 'na-pcard-id' }, [
					el('b', {}, displayName),
					el('span', {}, item.ip + (host ? ' · DHCP' : '') + ' · ' + (item.online ? _('Online') : _('Idle'))),
				]),
				el('span', { class: 'na-prisk ' + riskCls }, riskTxt),
			]),
			el('div', { class: 'na-pmetrics' }, [
				el('div', {}, [el('small', {}, _('Audit events')), el('b', {}, num(eventCount))]),
				el('div', {}, [el('small', {}, _('Active apps')), el('b', {}, num(appCount))]),
				el('div', {}, [el('small', {}, _('Risk alerts')), el('b', {}, num(item.alerts))]),
			]),
			el('div', { class: 'na-plabel' }, _('Top applications')),
			el('div', { class: 'na-ptags' }, top3.length ? top3.map(function (e) {
				var pct = Math.max(1, Math.round((e[1] / totalHits) * 100));
				return el('span', {}, e[0] + ' ' + pct + '%');
			}) : [el('span', {}, '—')]),
			el('div', { class: 'na-pfoot' }, [
				el('span', { class: 'na-pfoot-txt' }, _('Recent') + ': ' + (item.lastActivity || _('Active flows %s').format(item.active_flows))),
				el('button', {
					type: 'button',
					class: 'na-pmini',
					click: function (ev) {
						ev.stopPropagation();
						jumpToStream('client', item.ip);
					},
				}, _('View details')),
			]),
		]);
		grid.appendChild(cardEl);
	});

	var sel = byIp.get(profileState.selectedIp) || list[0];
	if (detail && sel) {
		detail.hidden = false;
		var selName = dhcp(data, sel.ip) || sel.ip;
		setText('na-profile-trend-title', _('Selected client') + ' · ' + selName);
		drawProfileTrend(sel.ip);

		var catsBox = find('na-profile-cats');
		clear(catsBox);
		var selApps = Array.from(sel.apps.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
		var selTot = selApps.reduce(function (s, e) { return s + e[1]; }, 0) || 1;
		if (!selApps.length) {
			catsBox.appendChild(el('div', { class: 'na-empty' }, _('No application data yet')));
		} else {
			selApps.forEach(function (e, i) {
				var pct = Math.max(1, Math.round((e[1] / selTot) * 100));
				var col = palette[i % palette.length];
				catsBox.appendChild(el('div', { class: 'na-pcat-row' }, [
					el('i', { style: 'background:' + col }),
					el('span', {}, e[0]),
					el('div', { class: 'na-bar-track' }, [
						el('div', { class: 'na-bar-fill', style: 'width:' + pct + '%;background:' + col }),
					]),
					el('em', {}, pct + '%'),
				]));
			});
		}
		var d = new Date(), p = function (v) { return (v < 10 ? '0' : '') + v; };
		setText('na-profile-updated', _('Profile updated') + ': ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()));
	}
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
	var row = el('tr', { class: 'na-rule-row' }, [
		el('td', {}, [
			el('label', { class: 'na-rule-switch' }, [
				el('input', {
					type: 'checkbox',
					class: 'na-rule-enabled na-switch',
					role: 'switch',
					'aria-label': _('Enabled'),
					checked: n(rule.enabled) === 1,
					change: rulesEdited,
				}),
				el('span', { class: 'na-switch-track', 'aria-hidden': 'true' }),
			]),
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
					class: 'na-btn na-danger',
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
	Array.from(row.children).forEach(function (cell, index) {
		cell.dataset.label = ruleHeaders[index];
	});
	return row;
}
var ruleHeaders = [
	_('Enabled'), _('Type'), _('Severity'), _('Value'), _('Matches'), _('Action'),
];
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

function writeAuditConfig(config) {
	return callConfig(
		config.enabled, config.dpi_mode, config.port_scan_thresh,
		config.fanout_thresh, config.flow_flood_thresh, config.max_sample_pkts,
	).then(function (result) {
		if (!result || !result.ok) throw new Error(diagnostics.describe(result));
		state.data.config = config;
		if (typeof result.running === 'boolean') state.data.running = result.running;
	}, function (err) {
		throw new Error(diagnostics.describe({ error: 'transport', detail: err && err.message }));
	});
}
function writeSettings(kind, write) {
	if (state.settingsBusy) return Promise.resolve();
	state.settingsBusy = kind;
	renderSettings(state.data);
	return Promise.resolve(state.pending)
		.then(write)
		.catch(function (err) {
			notify(err.message, 'error');
		})
		.then(function () { return state.pending; })
		.then(function () { return pollSnapshot(true); })
		.finally(function () {
			state.settingsBusy = '';
			updateControls(state.data.config);
			renderSettings(state.data);
		});
}
function saveConfig() {
	var applyAudit = find('na-enabled') && (state.configDirty || !state.retentionDirty);
	var invalid = applyAudit && state.root.querySelector('.na-audit-fields input:invalid');
	if (invalid) {
		invalid.reportValidity();
		return;
	}
	var config = applyAudit ? readConfig() : null;
	var revision = state.configRevision, retentionRevision = state.retentionRevision;
	var hours = null;
	if (state.retentionDirty) {
		var preset = find('na-retention').value, custom = find('na-retention-custom');
		hours = Number(preset === 'custom' ? custom.value : preset);
		if (!Number.isInteger(hours) || hours < (preset === 'custom' ? 1 : 0) || hours > 720) {
			custom.focus();
			return notify(_('Choose 1 to 720 hours.'), 'error');
		}
		if (!confirmRetention(hours)) return;
	}
	if (config && !config.enabled && n((state.data.config || {}).enabled) === 1 && !confirmAuditorStop()) return;
	return writeSettings('apply', function () {
		var audit = config ? writeAuditConfig(config).then(function () {
			Object.keys(state.configEdits).forEach(function (id) {
				if (state.configEdits[id] <= revision) delete state.configEdits[id];
			});
			state.configDirty = Object.keys(state.configEdits).length > 0;
			updateDirty();
			notify(_('Auditor settings applied'));
		}) : Promise.resolve();
		return audit.then(function () {
			if (hours === null) return;
			return setHistory(hours).then(function () {
				if (retentionRevision === state.retentionRevision) state.retentionDirty = false;
				updateDirty();
			});
		});
	});
}
function confirmAuditorStop() {
	return window.confirm(_('Stop the auditor? Restarting it later resets live counters.'));
}
function toggleAuditor() {
	var enabled = n((state.data.config || {}).enabled) === 1 ? 0 : 1;
	if (!enabled && !confirmAuditorStop()) return renderSettings(state.data);
	return writeSettings('engine', function () {
		return writeAuditConfig(Object.assign({}, state.data.config, { enabled: enabled }));
	});
}
function toggleDpi() {
	var enable = this.checked;
	return writeSettings('dpi', function () {
		return writeAuditConfig(Object.assign({}, state.data.config, {
			dpi_mode: enable ? state.lastDpiMode : 0,
		}));
	});
}
function toggleHistory() {
	var hours = this.checked ? state.lastHistoryHours : 0;
	if (!confirmRetention(hours)) return renderSettings(state.data);
	return writeSettings('history', function () { return setHistory(hours); });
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
			renderOverviewStrip(data);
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
				[
					item[1],
					item[0] === 'stream' || item[0] === 'clients'
						? el('span', { id: 'na-count-' + item[0], class: 'na-tab-count' })
						: null,
				],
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
var overviewMetrics = [
	{ id: 'fe', key: 'throughput', label: _('Hardware forwarding throughput'), unit: _('%s Mbps'), color: 'var(--na-primary)' },
	{ id: 'ppe', key: 'foeBound', label: _('PPE Hardware Flow Table'), unit: _('%s bound flows'), color: 'var(--na-success)' },
	{ id: 'l7', key: 'eventRate', label: _('Behavior event rate'), unit: _('%s events/s'), color: 'var(--na-purple)' },
	{ id: 'oaf', key: 'coverage', label: _('Identification coverage'), unit: _('%s%%'), color: 'var(--na-teal)' },
];
function renderTabCounts(data) {
	setText('na-count-stream', num((data.events || []).length));
	var count = overviewNotice(data) ? null : lanClientCount(data);
	setText('na-count-clients', count == null ? '—' : num(count));
}
function metricValue(metric, value) {
	if (value == null) return '—';
	var digits = metric.key === 'foeBound' && Number.isInteger(value) ? num(value) : fixed(value);
	return metric.unit.format(digits);
}
function renderMetric(metric, notice) {
	var prefix = 'na-kpi-' + metric.id, history = state.history, end = state.lastTime;
	var current = !notice && history.length ? history[history.length - 1][metric.key] : null;
	var samples = history.filter(function (sample) { return sample[metric.key] != null; });
	var scale = metric.key === 'coverage' ? 100 : 1, sum = 0, count = 0, peak = 0;
	samples.forEach(function (sample) {
		var value = sample[metric.key];
		scale = Math.max(scale, value);
		if (end - sample.time <= 60000) {
			sum += value;
			count++;
			peak = Math.max(peak, value);
		}
	});
	function height(value) { return fixed(28 - 25 * value / scale); }
	var points = !notice && samples.length >= 2 ? samples.map(function (sample) {
		return fixed(120 - (end - sample.time) / 1000) + ',' + height(sample[metric.key]);
	}).join(' ') : '0,' + height(current || 0) + ' 120,' + height(current || 0);
	find(prefix + '-spark').setAttribute('points', points);
	setText(prefix + '-value', metricValue(metric, current));
	var status = find(prefix + '-status'), last = state.lastActive[metric.key];
	var missing = current == null && (metric.key !== 'coverage' || samples.length);
	status.textContent = notice || (missing ? (history.length <= 1 ? _('Collecting samples…') : _('Unavailable'))
		: current > 0 ? _('Active now') : current === 0 && last != null
		? _('Idle · active %s seconds ago').format(num(Math.round((end - last) / 1000)))
		: _('Currently idle'));
	status.classList.toggle('na-active', !notice && current > 0);
	setText(prefix + '-window', _('60s average %s · peak %s').format(
		metricValue(metric, count && !notice ? sum / count : null),
		metricValue(metric, count && !notice ? peak : null)));
	find(prefix + '-details').hidden = !!notice;
}
function renderOverviewStrip(data) {
	var notice = overviewNotice(data);
	overviewMetrics.forEach(function (metric) { renderMetric(metric, notice); });
	if (notice) return;
	var values = stats(data), oaf = data.oaf || {}, events = data.events || [];
	var clients = new Set(), hosts = new Set(), apps = new Set(), categories = new Set();
	events.forEach(function (item) {
		if (isLanClient(data, item.src_ip)) clients.add(item.src_ip);
		if (item.host) hosts.add(item.host);
		if (item.app_name) apps.add(appKey(item));
		if (item.cat_name) categories.add(categoryKey(item));
	});
	function counter(key, format) {
		return values[key] == null ? '—' : format([].concat(values[key]).reduce(function (sum, value) {
			return sum + n(value);
		}, 0));
	}
	setText('na-kpi-fe-detail', _('RX %s · TX %s').format(
		counter('gdm_rx_bytes', bytes), counter('gdm_tx_bytes', bytes)));
	find('na-kpi-fe-detail').title = _('RX %s · TX %s').format(
		_('%s packets').format(counter('gdm_rx_pkts', num)),
		_('%s packets').format(counter('gdm_tx_pkts', num)));
	setText('na-kpi-ppe-detail', _('IPv4 %s · IPv6 %s').format(
		num(values.foe_v4_bound), num(values.foe_v6_bound)));
	var header = data.hdr || {}, cores = find('na-kpi-ppe-extra').children;
	[header.core4_state, header.core5_state, (data.core6 || {}).state].forEach(function (status, index) {
		var label = _('Core %s').format(index + 4) + ' · ' + coreStatus(data, status);
		cores[index].title = label;
		cores[index].setAttribute('aria-label', label);
		cores[index].firstChild.classList.toggle('na-running', n(status) === 2);
	});
	var written = (data.rings || {}).l7_write_idx;
	setText('na-kpi-l7-detail', _('%s events').format(num(written == null ? events.length : written)) +
		' · ' + _('%s clients · %s domains').format(num(clients.size), num(hosts.size)));
	setText('na-kpi-l7-extra', _('%s apps / %s categories').format(num(apps.size), num(categories.size)));
	setText('na-kpi-oaf-detail', oaf.loaded ? oafCounts(oaf) : _('Not imported'));
	setText('na-kpi-oaf-extra', [oaf.has_db ? 'oaf.db' : '', oaf.has_cfg ? 'cfg' : ''].filter(Boolean).join(' + '));
}
function overviewStrip() {
	return el('section', { class: 'na-strip', 'aria-label': _('Hardware and audit summary') },
		overviewMetrics.map(function (metric) {
			var prefix = 'na-kpi-' + metric.id;
			return el('article', { class: 'na-card na-summary', style: '--na-accent:' + metric.color }, [
				el('div', { class: 'na-summary-head' }, [
					el('h3', {}, metric.label),
					el('span', { id: prefix + '-status', class: 'na-pill' }),
				]),
				el('strong', { id: prefix + '-value' }),
				svgEl('svg', { class: 'na-spark', viewBox: '0 0 120 30', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [
					svgEl('polyline', { id: prefix + '-spark', 'vector-effect': 'non-scaling-stroke' }),
				]),
				el('small', { id: prefix + '-window' }),
				el('div', { id: prefix + '-details' }, [
					el('small', { id: prefix + '-detail' }),
					metric.id === 'fe' ? null : el('small', {
						id: prefix + '-extra', class: metric.id === 'ppe' ? 'na-pill-line' : '',
					}, metric.id === 'ppe' ? [4, 5, 6].map(function (core) {
						return el('span', { class: 'na-pill' }, [coreDot(), _('Core %s').format(core)]);
					}) : null),
				]),
			]);
		}));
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
	if ((document.hidden || state.paused) && force !== true)
		return Promise.resolve();
	if (state.pending) return state.pending;
	state.pending = callSnapshot()
		.then(function (data) {
			if (!data || typeof data.available !== 'boolean') throw new Error('snapshot unavailable');
			state.data = data;
			updateControls(state.data.config);
			renderStatus(state.data);
			if (!find('na-status')) {
				if (find('na-source')) renderEvents(state.data);
				return;
			}
			recordSample(state.data);
			renderTabCounts(state.data);
			if (data.available || state.tab === 'overview' || state.tab === 'clients') renderActiveTab(state.data);
			if (!data.available) throw new Error('snapshot unavailable');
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
				state.fileBusy || (required ? !files[required + '_exists'] : false) ||
				(node.id === 'na-cfg-save' && !state.cfgLoaded && !state.cfgDirty);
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
	state.cfgLoaded = true;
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
	setText('na-oaf-counts', oaf.loaded ? oafCounts(oaf) : '');
	setText(
		'na-cfg-status',
		files.cfg_exists
			? (oaf.has_cfg ? _('Loaded: %s') : _('On disk: %s')).format(
					bytes(files.cfg_size),
				)
			: _('Not imported'),
	);
	updateFileButtons();
	if (!state.cfgLoadAttempted && !state.cfgDirty && !state.fileBusy) {
		state.cfgLoadAttempted = true;
		if (files.cfg_exists)
			fileAction('cfg', async function () {
				var revision = state.fileRevision;
				var content = decodeCfg(await readFile('cfg'));
				if (revision === state.fileRevision) setCfg(content);
			});
		else {
			setCfg('');
			updateFileButtons();
		}
	}
}
function ruleFileRow(target) {
	var database = target === 'db',
		filename = database ? 'oaf.db' : 'custom_oaf.cfg';
	var input = el('input', {
		type: 'file',
		style: 'display:none',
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
	input.addEventListener('change', function () {
		if (!input.files.length) return;
		return fileAction(target, async function () {
			var file = input.files[0];
			if (file.size > (database ? 393216 : 262144))
				throw new Error(_('OAF file is too large'));
			if (!database && !canReplaceCfg()) return false;
			var revision = state.fileRevision;
			var raw = new Uint8Array(await file.arrayBuffer());
			var content = database ? '' : decodeCfg(raw);
			await uploadFile(target, raw);
			if (!database && revision === state.fileRevision) setCfg(content);
		}).finally(function () { input.value = ''; });
	});
	var upload = button(database ? _('Upload %s').format(filename) : _('Import .cfg'), function () {
		input.click();
	});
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
	clearFile.classList.add('na-danger');
	var controls = [input, upload];
	if (!database)
		controls.push(action(
			_('Compile oaf.db from custom rules'),
			async function () {
				oafResult(await callCompile());
			},
			'cfg',
		));
	if (database)
		controls.push(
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
	return el('div', { class: 'na-file-row' }, [
		el('div', { class: 'na-file-info' }, [
			el('strong', {}, filename),
			el('div', { class: 'na-meta', id: 'na-' + target + '-status' }),
			database ? el('span', { class: 'na-meta', id: 'na-db-generation' }) : null,
			el('span', { class: 'na-transfer', id: 'na-transfer-' + target, role: 'status' }),
		]),
		el('div', { class: 'na-toolbar-group na-file-actions' }, controls),
	]);
}
function ruleEditorCard() {
	var target = 'cfg';
	function action(label, task, required) {
		return button(label, function () { return fileAction(target, task); },
			required ? { 'data-file': required } : {});
	}
	var save = action(_('Save and compile'), async function () {
		var revision = state.fileRevision,
			content = find('na-cfg-editor').value;
		await uploadFile(target, new TextEncoder().encode(content));
		if (revision === state.fileRevision) setCfg(content);
		oafResult(await callCompile());
	});
	save.classList.add('na-btn-primary');
	save.id = 'na-cfg-save';
	return el('section', { class: 'na-card na-stack' }, [
		el('div', { class: 'na-toolbar' }, [
			el('h2', { class: 'na-title' }, _('Edit custom_oaf.cfg')),
			el('div', { class: 'na-toolbar-group na-file-actions' }, [save]),
		]),
		el('textarea', {
			class: 'na-rule-editor',
			id: 'na-cfg-editor',
			spellcheck: 'false',
			'aria-label': _('UTF-8 rule editor'),
			input: function () {
				state.cfgDirty = true;
				state.fileRevision++;
				setText('na-cfg-dirty', _('Unsaved changes'));
				updateFileButtons();
			},
		}),
		el('div', { class: 'na-toolbar-group na-file-actions' }, [
			action(_('Load current rules'), async function () {
				if (!canReplaceCfg()) return false;
				var revision = state.fileRevision;
				var content = decodeCfg(await readFile(target));
				if (revision === state.fileRevision) setCfg(content);
			}, 'cfg'),
			el('span', { class: 'na-dirty', id: 'na-cfg-dirty' }),
		]),
	]);
}

function overviewCard(title, action, children, cls) {
	return el(
		'section',
		{ class: 'na-card na-overview-card ' + (cls || '') },
		[
			el('div', { class: 'na-chart-head' }, [
				el('h2', { class: 'na-title' }, title),
				action,
			]),
		].concat(children),
	);
}

function compositionToggle() {
	return el(
		'div',
		{
			class: 'na-segmented',
			role: 'group',
			'aria-label': _('Traffic composition'),
		},
		[
			['category', _('Application categories')],
			['protocol', _('L7 protocols')],
		].map(function (item) {
			return button(
				item[1],
				function () {
					state.composition = item[0];
					renderComposition(state.data);
				},
				{ id: 'na-composition-' + item[0], class: 'na-legend-item' },
			);
		}),
	);
}

function renderFeature(key, detail, enabled) {
	var id = 'na-feature-' + key, card = find(id);
	var working = state.settingsBusy === key;
	var input = card.querySelector('input');
	if (input) {
		if (!working) input.checked = enabled;
		input.disabled = !!state.settingsBusy || (key !== 'history' && !state.data.available);
	}
	card.classList.toggle('na-off', enabled === false);
	card.setAttribute('aria-busy', String(working));
	var subtitle = find(id + '-detail');
	subtitle.textContent = working ? _('Working…') : detail;
	subtitle.title = subtitle.textContent;
}
function renderSettings(data) {
	var cfg = data.config || {}, code = statusCode(data);
	var auditEnabled = n(cfg.enabled) === 1;
	var engineLabel = statusLabel(code);
	var mode = n(cfg.dpi_mode), hours = n(data.history_hours);
	if (mode > 0) state.lastDpiMode = mode;
	if (hours > 0) state.lastHistoryHours = hours;
	updateRetention(hours);
	updateDirty();
	var toggle = find('na-toggle'), save = find('na-config-save');
	if (toggle) {
		toggle.textContent = state.settingsBusy === 'engine' ? _('Working…')
			: auditEnabled ? _('Stop Auditor') : _('Start Auditor');
		toggle.disabled = !!state.settingsBusy || !data.available;
		toggle.classList.toggle('na-btn-primary', !auditEnabled);
	}
	if (save) {
		save.textContent = state.settingsBusy === 'apply' ? _('Working…') : _('Save and apply');
		save.disabled = !!state.settingsBusy || (!!toggle && !data.available);
	}
	var summary = find('na-settings-summary');
	if (!summary) return;
	var dpi = mode === 1 ? _('L7 ports') : mode === 2 ? _('All bound flows') : _('Off');
	var thresholds = _('Port scan %s / Fanout %s / Flood %s').format(
		num(cfg.port_scan_thresh), num(cfg.fanout_thresh), num(cfg.flow_flood_thresh),
	);
	var retention = hours > 0 ? _('%s hours').format(num(hours)) : _('Off');
	summary.textContent = [
		engineLabel, _('DPI: %s').format(dpi), _('Thresholds: %s').format(thresholds),
		_('Sampling: %s packets').format(num(cfg.max_sample_pkts)),
		_('History retention: %s').format(retention),
	].join(' · ');
	summary.title = summary.textContent;
	var alerts = (data.alerts || []).length, oaf = data.oaf || {};
	renderFeature('engine', engineLabel, auditEnabled);
	renderFeature('dpi', dpi, mode !== 0);
	renderFeature('behavior', alerts ? _('Core 4 alerts: %s').format(num(alerts)) + ' · ' + thresholds : thresholds);
	renderFeature('oaf', oaf.loaded ? _('%s apps / %s rules').format(num(oaf.apps), num(oaf.rules)) : _('Not imported'), !!oaf.loaded);
	renderFeature('history', retention, hours > 0);
}
function openSettings(trigger, focusId) {
	var drawer = find('na-settings-drawer');
	state.drawerOpener = trigger;
	drawer.showModal();
	drawer.querySelector('.na-drawer-body').scrollTop = 0;
	find(focusId || 'na-settings-close').focus();
}
function closeSettings() {
	find('na-settings-drawer').close();
	if (state.drawerOpener) state.drawerOpener.focus();
	state.drawerOpener = null;
}
function settingsButton(label) {
	return button(label, function () { openSettings(this); }, {
		'aria-haspopup': 'dialog', 'aria-controls': 'na-settings-drawer',
	});
}
function settingsBar() {
	return el('div', { class: 'na-settings-bar' }, [
		el('div', { class: 'na-settings-line' }, [
			el('strong', {}, _('Audit engine')),
			el('span', { id: 'na-settings-summary', class: 'na-ellipsis' }),
			el('span', { id: 'na-summary-dirty', class: 'na-dirty' }),
		]),
		settingsButton(_('Settings')),
	]);
}
function featureCard(key, title, path, action, hasSwitch) {
	var id = 'na-feature-' + key, attrs = { id: id, class: 'na-feature na-feature-' + key };
	var content = [
		el('span', { class: 'na-feature-icon', 'aria-hidden': 'true' }, [
			svgEl('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none',
				stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
				svgEl('path', { d: path }),
			]),
		]),
		el('span', { class: 'na-feature-copy' }, [
			el('strong', {}, title),
			el('small', { id: id + '-detail' }),
		]),
	];
	if (hasSwitch) {
		content.push(el('input', {
			class: 'na-switch', type: 'checkbox', role: 'switch', 'aria-label': title,
			'aria-describedby': id + '-detail', change: action,
		}), el('span', { class: 'na-switch-track', 'aria-hidden': 'true' }));
		return el('label', attrs, content);
	}
	content.push(el('span', { class: 'na-feature-arrow', 'aria-hidden': 'true' }, '›'));
	if (key === 'behavior') {
		attrs['aria-haspopup'] = 'dialog';
		attrs['aria-controls'] = 'na-settings-drawer';
	}
	return button(content, action, attrs);
}
function featureStrip() {
	return el('div', { class: 'na-feature-strip' }, [
		featureCard('engine', _('Audit engine'), 'M2 12h5l3-8 4 16 3-8h5', toggleAuditor, true),
		featureCard('dpi', _('DPI identification'), 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z', toggleDpi, true),
		featureCard('behavior', _('Behavior detection'), 'M12 3 2 21h20ZM12 9v5m0 3v.1', function () {
			openSettings(this, 'na-port');
		}),
		featureCard('oaf', _('OAF rules'), 'M4 3h14v18H4zM8 8h6m-6 5h6', function () {
			selectTab('rules', true);
		}),
		featureCard('history', _('Event history'), 'M3 4v6h6M3 10a9 9 0 1 1 0 5m9-8v5l3 2', toggleHistory, true),
	]);
}
function settingsGroup(title, description, children) {
	return el('section', { class: 'na-settings-group' }, [
		el('h3', { class: 'na-title' }, title), el('p', { class: 'na-subtitle' }, description),
	].concat(children));
}
function auditFields() {
	return el('div', { class: 'na-audit-fields' }, [
		settingsGroup(_('Audit engine'), _('Restarting the auditor resets live counters.'), [
			el('div', { class: 'na-field' }, [
				el('span', {}, _('Enable Auditor')),
				el('label', { class: 'na-switch-box' }, [
					el('span', { id: 'na-enabled-lbl' }),
					el('input', {
						id: 'na-enabled', class: 'na-switch', type: 'checkbox', role: 'switch',
						'aria-label': _('Enable Auditor'), change: function (event) {
							setText('na-enabled-lbl', this.checked ? _('Enabled') : _('Disabled'));
							configEdited(event);
						},
					}),
					el('span', { class: 'na-switch-track', 'aria-hidden': 'true' }),
				]),
			]),
			el('div', { class: 'na-field-grid' }, [
				el('label', { class: 'na-field' }, [
					_('DPI Mode'),
					el('select', { id: 'na-dpi', change: configEdited }, [
						option('1', _('L7 ports: 53/80/443/8080/8443')),
						option('2', _('All bound flows')),
						option('0', _('Off')),
					]),
				]),
				controlInput('na-samples', _('Maximum sample packets'), [1, 63]),
			]),
		]),
		settingsGroup(_('Anomaly detection thresholds'), _('Set the thresholds used by Core 4 to raise an alert.'), [
			el('div', { class: 'na-field-grid' }, [
				controlInput('na-port', _('Port scan threshold'), [5, 32]),
				controlInput('na-fanout', _('Fanout threshold'), [5, 32]),
				controlInput('na-flood', _('Flow flood threshold'), [16, 4096]),
			]),
		]),
	]);
}
function rulesShortcut(label, heading) {
	return button(label, function () {
		closeSettings();
		selectTab('rules');
		find(heading).focus();
	}, { class: 'na-link' });
}
function settingsDrawer(historyOnly) {
	return el('dialog', {
		id: 'na-settings-drawer', class: 'na-drawer', 'aria-labelledby': 'na-settings-title',
		cancel: function (event) {
			event.preventDefault();
			closeSettings();
		},
		click: function (event) {
			if (event.target !== this) return;
			var bounds = this.getBoundingClientRect();
			if (event.clientX < bounds.left || event.clientX >= bounds.right ||
				event.clientY < bounds.top || event.clientY >= bounds.bottom) closeSettings();
		},
	}, [
		el('div', { class: 'na-drawer-head' }, [
			el('h2', { class: 'na-title', id: 'na-settings-title' }, _('Audit settings')),
			button(_('Close'), closeSettings, { id: 'na-settings-close' }),
		]),
		el('div', { class: 'na-drawer-body' }, [
			historyOnly ? null : auditFields(),
			settingsGroup(_('Router event retention'), _('Disabling retention deletes all local history.'), [
				historyPresets(),
				el('small', { class: 'na-muted' }, _('Collected every 10 seconds while this page is closed or open. Older records expire automatically. Up to 32,768 events are kept; a full ring between collections can cause gaps.')),
			]),
			historyOnly ? null : settingsGroup(_('Rule library'), _('Manage rule files and alert rules on the Rules tab.'), [
				rulesShortcut(_('Manage OAF rule files'), 'na-files-heading'),
				rulesShortcut(_('Edit custom alert rules'), 'na-rules-heading'),
			]),
		]),
		el('div', { class: 'na-drawer-foot' }, [
			el('span', { id: 'na-config-state', class: 'na-dirty', role: 'status' }),
			historyOnly ? null : button(_('Start Auditor'), toggleAuditor, { id: 'na-toggle' }),
			button(_('Save and apply'), saveConfig, { id: 'na-config-save', class: 'na-btn na-btn-primary' }),
		]),
	]);
}

function dashboard(data) {
	return el('div', { class: 'cbi-map na-root' }, [
		el('style', {}, css),
		el('div', { class: 'na-header' }, [
			el('div', { class: 'na-header-main' }, [
				el('h2', { class: 'na-title' }, _('NPU Traffic Behavior Audit')),
				el('span', { id: 'na-status' }, statusBadge(statusCode(data))),
			]),
			el('div', { class: 'na-toolbar-group' }, [
				el('span', { id: 'na-connection', class: 'na-connection' }, _('2s')),
				button(_('Pause refresh'), togglePolling, {
					id: 'na-pause',
					'aria-pressed': 'false',
				}),
				button(_('Refresh now'), function () {
					return pollSnapshot(true);
				}),
				button(_('Export displayed rows (CSV)'), exportCsv),
			]),
		]),
		settingsBar(),
		featureStrip(),
		settingsDrawer(data.available !== true),
		makeTabs(),
		pane('overview', [
			overviewStrip(),
			overviewCard(
				_('Real-time hardware pipeline'),
				el(
					'span',
					{ class: 'na-muted' },
					_('AN7581 pure-NPU three-core telemetry'),
				),
				[pipelineView()],
				'na-pipeline-card',
			),
			el('div', { class: 'na-analytics' }, [
				overviewCard(
					_('Real-time throughput and bypass sampling trend'),
					el('div', { id: 'na-throughput-kpis', class: 'na-kpis' },
						[_('Current'), _('Peak'), _('PPE bound flows')].map(function (label) {
							return el('span', { class: 'na-kpi' }, [label, el('strong')]);
						})),
					[
						el('div', { id: 'na-throughput-chart', class: 'na-plot na-throughput' }, [trendPlot()]),
						el('div', { id: 'na-throughput-legend', class: 'na-legend na-throughput-legend' },
							trendSeries.map(function (series) {
								return el('span', { class: 'na-legend-item' }, [swatch(series[3]), series[1], el('strong')]);
							})),
					],
					'na-trend-card',
				),
				overviewCard(
					_('Traffic composition'),
					compositionToggle(),
					[
						el('div', { class: 'na-donut-wrap' }, [
							coverageRing(),
							el('div', { class: 'na-coverage-key' }, [
								el('span', {}, [swatch('var(--na-teal)'), _('Classified'), el('strong', { id: 'na-classified' })]),
								el('span', {}, [swatch('var(--na-muted)'), _('Unclassified'), el('strong', { id: 'na-unclassified' })]),
							]),
						]),
						el('small', { id: 'na-composition-scope', class: 'na-meta' }),
						el('div', { id: 'na-donut-legend', class: 'na-breakdown' }),
						el('div', { id: 'na-composition-notice', class: 'na-empty' }),
						el('div', { id: 'na-category-prompt' }, [
							button(
								_('No OAF rules imported · Open rule center'),
								function () {
									selectTab('rules', true);
								},
								{ class: 'na-legend-item na-selected' },
							),
						]),
						el('div', { class: 'na-composition-footer' }, [
							el('small', { class: 'na-meta' }, _('Cumulative protocol counts')),
							el('div', { id: 'na-protocol-footer', class: 'na-legend' }, protocolGroups.map(function (group) {
								return button([swatch(group[3]), group[1], el('strong')], function () {
									jumpToStream('protocol', group[0]);
								}, { class: 'na-legend-item' });
							})),
						]),
					],
					'na-composition',
				),
			]),
			el('div', { class: 'na-analytics na-analytics-activity' }, [
				overviewCard(_('Protocol event heatmap (60s)'), el('span', { class: 'na-muted' },
					_('Events per second') + ' · ' + _('Live ring (latest 512)')), [
					el('div', { id: 'na-timeline', class: 'na-heatmap' }),
				]),
				previewCard(),
			]),
			el('div', { class: 'na-analytics na-analytics-activity' }, [
				overviewCard(
					_('Client to application Sankey'),
					el(
						'span',
						{ class: 'na-muted' },
						_('Select a client to filter the preview or an app to open its logs.'),
					),
					[
						flowView(),
						el('div', { class: 'na-matrix-footer' }, [
							button(
								_('Client profiles') + ' →',
								function () {
									selectTab('clients', true);
								},
								{ class: 'na-link' },
							),
						]),
					],
				),
				overviewCard(_('Top 6 domains'), null, [
					el('div', { id: 'na-overview-domains', class: 'na-domain-list' }),
				]),
			]),
		]),
		pane('rankings', [
			el('div', { class: 'na-ranking-grid' }, [
				overviewCard(_('Top identified apps'), el('span', { class: 'na-pill' }, 'OAF 实时匹配'), [
					el('div', { id: 'na-app-table' }),
				], 'na-ranking-card'),
				overviewCard(_('Application categories'), el('span', { class: 'na-pill' }, '按命中事件'), [
					el('div', { id: 'na-category-table' }),
				], 'na-ranking-card'),
			]),
			overviewCard(_('Top target domains / SNI'), el('span', { class: 'na-pill' }, 'TLS · QUIC · DNS'), [
				el('div', { id: 'na-domains', class: 'na-domain-list' }),
			], 'na-ranking-card'),
		]),
		pane('stream', [
			el('section', { class: 'na-card' }, [
				el('div', { class: 'na-stream-head' }, [
					el('div', {}, [
						el('h2', { class: 'na-title' }, _('Live L7 domain event stream')),
						el(
							'p',
							{ class: 'na-subtitle' },
							_('Search, filter, and inspect decoded traffic'),
						),
					]),
					historyControls(),
				]),
				el('div', { class: 'na-toolbar' }, [
					el('div', { class: 'na-toolbar-group' }, [
						el('div', { class: 'na-proto-pills', role: 'group', 'aria-label': _('All protocols') },
							[['ALL', _('All')], ['TLS_SNI', 'TLS'], ['QUIC', 'QUIC'], ['DNS_QUERY', 'DNS'], ['UDP', 'UDP']].map(function (item) {
								var key = item[0];
								return button(item[1], function () {
									state.protocol = key;
									renderEvents(state.data);
								}, { class: 'na-btn', 'data-protocol': key, 'aria-pressed': String(state.protocol === key) });
							})),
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
							[
								option('ALL', _('All protocols'), true),
								option('QUIC', _('QUIC')),
								option('UDP', 'UDP'),
							].concat(
								engines.concat(otherEngines).map(function (item) {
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
						button(_('Export displayed rows (CSV)'), exportCsv),
					]),
				]),
				el('div', { id: 'na-filters', class: 'na-filter-bar' }),
				el('div', { id: 'na-events' }),
			]),
		]),
		pane('clients', [
			clientProfiles(),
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
			el('div', { class: 'na-ranking-grid' }, [
				el('section', { class: 'na-card na-stack' }, [
					el('div', { class: 'na-toolbar' }, [
						el('h2', { class: 'na-title', id: 'na-files-heading', tabindex: -1 }, _('External OAF rule files') + ' (oaf.db / custom_oaf.cfg)'),
						el('span', { id: 'na-oaf-counts', class: 'na-meta' }),
					]),
					ruleFileRow('db'),
					ruleFileRow('cfg'),
				]),
				ruleEditorCard(),
			]),
			el('section', { class: 'na-card' }, [
				el('div', { class: 'na-toolbar' }, [
					el('div', {}, [
						el('h2', { class: 'na-title', id: 'na-rules-heading', tabindex: -1 }, _('Custom audit alert rules (UCI hot reload)')),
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
				el('div', { class: 'na-table na-rule-table' }, [
					el('table', {}, [
						el('thead', {}, [
							el(
								'tr',
								{},
								ruleHeaders.map(function (header) {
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
			issue: 'transport',
			available: false,
			running: false,
			config: {},
			uci_rules: [],
		});
	},
	render: function (data) {
		state.data = data || {};
		state.liveRing = state.previewFrozen = null;
		state.previewClient = '';
		state.previewPending = 0;
		state.clientRates.clear();
		archive.selected = false; archive.key = '';
		state.root = dashboard(state.data);
		if (state.data.available !== true) {
			var stream = find('na-pane-stream'), drawer = find('na-settings-drawer');
			clear(state.root);
			state.root.appendChild(el('style', {}, css));
			state.root.appendChild(
				el('div', { class: 'na-card na-notice' }, [
					el('h2', { class: 'na-title' }, _('NPU Traffic Behavior Audit')),
					el(
						'p',
						{},
						state.data.issue ? diagnostics.describe({ error: state.data.issue }) : _(
							'This view requires the AN7581 AMP idle-core kernel and the airoha-npu-audit package.',
						),
					),
					button(_('Refresh'), function () { window.location.reload(); }),
				]),
			);
			if (state.data.history_hours) {
				state.root.appendChild(settingsButton(_('Router event retention')));
				state.root.appendChild(drawer);
				state.root.appendChild(stream);
				renderSettings(state.data);
				stream.hidden = false;
				find('na-source').value = 'archive';
				archive.selected = true;
				renderEvents(state.data);
			}
			return state.root;
		}
		updateControls(state.data.config);
		recordSample(state.data);
		renderStatus(state.data);
		renderTabCounts(state.data);
		selectTab(state.tab);
		observePlots();
		poll.remove(pollSnapshot);
		poll.add(pollSnapshot, 2);
		return state.root;
	},
	handleSave: null,
	handleSaveApply: null,
	handleReset: null,
});
