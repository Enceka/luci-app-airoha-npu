'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,
	'../htdocs/luci-static/resources/view/airoha_npu/sqm.js'), 'utf8');
const limits = new Function('rpc', '_', source.replace('return view.extend({',
	'return meterLimits; return view.extend({'))({ declare() {} }, x => x);
const sqm = { dl_kbps: 300000, ul_kbps: 20000, qdma0_bulk_kbps: 225000,
	qdma0_bt_kbps: 135000, ul_bulk_kbps: 15000, ul_bt_kbps: 9000 };
const rows = limits(sqm, true, false);
assert.deepEqual(rows.map(r => r.pct), [75, 45, 75, 45]);
assert.deepEqual(rows.map(r => r.label), ['225.0 Mbps (75%)', '135.0 Mbps (45%)',
	'15.0 Mbps (75%)', '9.0 Mbps (45%)']);
rows.forEach((r, i) => assert.ok(r.name.includes('Meter ' + (64 + i))));
assert.deepEqual(limits({ ...sqm, wan_rx_kbps: 299000, wan_tx_kbps: 1200, game_flows: 2 }, true, false), rows);
for (const missing of [limits(sqm, false, false), limits(sqm, true, true), limits({}, true, false)])
	assert.ok(missing.every(row => row.pct === null && row.label === '—'));
assert.equal(limits({ ...sqm, ul_kbps: 0 }, true, false)[3].label, '9.0 Mbps');
assert.equal(limits({ ...sqm, ul_bt_kbps: 0 }, true, false)[3].label, '—');
console.log('PASS: four directional meter limits, line rates and missing telemetry');

const { appendHistory, timeFraction } = new Function('rpc', '_', source.replace('return view.extend({',
	'return { appendHistory, timeFraction }; return view.extend({'))({ declare() {} }, x => x);
const history = { time: [], rx: [], tx: [], cap: [], sup: [] };
for (const t of [0, 2000, 15000, 60000]) appendHistory(history, t, t, t, t, t);
assert.equal(timeFraction(history.time, 0), 0);
assert.equal(timeFraction(history.time, 2), 0.25);
assert.equal(timeFraction(history.time, 3), 1);
appendHistory(history, 62001, 1, 2, 3, 4);
assert.deepEqual(history.time, [15000, 60000, 62001]);
appendHistory(history, 125000, 5, 6, 7, 8);
assert.deepEqual(history, { time: [125000], rx: [5], tx: [6], cap: [7], sup: [8] });
console.log('PASS: SQM 60-second history with uneven polls and long pauses');

const { queueSample, queueScope } = new Function('rpc', '_', source.replace('return view.extend({',
	'return { queueSample, queueScope }; return view.extend({'))({ declare() {} }, x => x);
const counts = n => [0, 0, 0, n, 0, 0, 0, 0];
const frame = (a, b) => ({ active_gen: 10, queue_chan: [2, 3], queue_armed: [true, true],
	queue_tx: [counts(a), counts(b)], queue_drop: [counts(2), counts(0)] });
const first = queueSample(frame(100, 200), 1000, null);
assert.equal(queueScope(first), 'QDMA0 CH2 + QDMA1 CH3');
assert.equal(queueScope(null), 'Unavailable');
assert.equal(queueSample({ ...frame(1, 2), queue_chan: [32, 0] }, 1, null), null);
const single = { ...frame(120, 0), queue_armed: [true, false] };
const up = queueSample(single, 1000, null);
const down = queueSample({ ...single, queue_chan: [0, 0] }, 2000, up);
assert.equal(queueScope(up), 'QDMA0 CH2');
assert.equal(queueScope(down), 'QDMA0 CH0');
assert.equal(down.seconds, 0);
assert.equal(first.seconds, 0);
const next = queueSample(frame(125, 250), 3500, first);
assert.equal(next.total[3], 375);
assert.equal(next.tx[3] / next.seconds, 30);
assert.equal(queueSample({}, 3500, first), null);
assert.equal(queueSample({ ...frame(0, 0), queue_drop: [] }, 3500, first), null);
for (const changed of [{ queue_chan: [2, 1] }, { queue_armed: [false, true] },
	{ active_gen: 11 }, { queue_tx: [counts(20), counts(400)] }])
	assert.equal(queueSample({ ...frame(150, 300), ...changed }, 5000, next).seconds, 0);
assert.equal(queueSample(frame(200, 300), 20000, next).seconds, 0);
console.log('PASS: SQM queue counters, elapsed time, channel changes, resets and missing banks');

const { runtimeLimits, rateAxis, bucketSummary } = new Function('rpc', '_', source.replace('return view.extend({',
	'return { runtimeLimits, rateAxis, bucketSummary }; return view.extend({'))({ declare() {} }, x => x);
const saved = { dl_kbps: 300000, ul_kbps: 100000, bulk_pct_idle: 95, bt_pct_idle: 70, bucket_kib: 128 };
const live = { dl_kbps: 20000, ul_kbps: 100000, bulk_pct_idle: 98, bt_pct_idle: 85, bucket_kib: 256, wan_rx_kbps: 16306 };
const runtime = runtimeLimits(live, saved, true, false);
assert.deepEqual(runtime, { dl: 20000, ul: 100000, idleBulk: 19.6, idleBt: 17, bucket: 256, util: 82 });
assert.equal(runtimeLimits(live, saved, false, false).dl, 300000);
assert.equal(runtimeLimits({ ...live, dl_kbps: 5000, wan_rx_kbps: 4000 }, saved, true, false).util, 80);
for (const missing of [runtimeLimits(live, saved, true, true), runtimeLimits({}, saved, true, false)])
	assert.ok(Object.values(missing).every(v => v == null));
assert.equal(rateAxis(runtime, { rx: [], tx: [12], cap: [17.2] }), 100);
assert.equal(rateAxis(runtime, { rx: [101.1], tx: [], cap: [17.2] }), 102);
const meters = { dl_bucket_kib: 64, ul_bucket_kib: 256 };
const buckets = { ...meters, dl_egress_bucket_kib: 32, ul_egress_bucket_kib: 256 };
assert.equal(bucketSummary(buckets, runtime.bucket, true, false),
	'Requested bucket 256 KiB · Egress bucket ↓32 ↑256 KiB · Bulk meter bucket ↓64 ↑256 KiB');
assert.equal(bucketSummary(meters, 256, true, false), 'Requested bucket 256 KiB · Bulk meter bucket ↓64 ↑256 KiB');
assert.equal(bucketSummary({ dl_egress_bucket_kib: 0, ul_egress_bucket_kib: 128 }, 128, true, false),
	'Requested bucket 128 KiB · Egress bucket ↓— ↑128 KiB');
assert.equal(bucketSummary(buckets, null, true, true), 'Requested bucket —');
assert.equal(bucketSummary(buckets, 128, false, false), 'Requested bucket 128 KiB');
console.log('PASS: live SQM profile, pending changes, utilization and asymmetric chart range');

const declarations = {};
new Function('rpc', '_', source.split('return view.extend({')[0])({
	declare(spec) { declarations[spec.method] = spec.params; }
}, text => text);
const args = source.split('callSetSqmConfig(')[1].split(').then(')[0];
const payload = new Function('c', 'currentPreset', `return [${args}]`);
for (const value of [undefined, 0, 1, 0]) {
	const values = payload({ ifc_auto: 1, preserve_ecn: value });
	const params = declarations.setSqmConfig;
	assert.equal(values.length, params.length);
	assert.equal(values[params.indexOf('ifc_auto')], 1);
	assert.equal(values[params.indexOf('preserve_ecn')], value || 0);
}
for (const lang of ['zh_Hans', 'es']) {
	const po = fs.readFileSync(path.join(__dirname, '../po', lang, 'airoha-npu.po'), 'utf8');
	const strings = [...source.matchAll(/_\('([^']*ECN[^']*)'\)/g)];
	assert.equal(strings.length, 2);
	for (const [, key] of strings)
		assert.ok(po.split(`msgid "${key}"\nmsgstr "`)[1]?.match(/^[^"\n]+"/));
}
console.log('PASS: ECN RPC defaults, round trip and Chinese/Spanish labels');
