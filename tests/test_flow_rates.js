'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,
	'../htdocs/luci-static/resources/view/airoha_npu/status.js'), 'utf8');
const api = new Function('rpc', '_', source.replace('return view.extend({',
	'return { processSnapshot, flowKey, _st }; return view.extend({'))({ declare() {} }, x => x);
const base = {
	ppe: '0', index: '000ab', state: 'BND', type: 'IPv4 5T', proto: 6,
	orig: '192.0.2.1:1234->198.51.100.2:80', new_flow: '203.0.113.1:4321->198.51.100.2:80',
	bind_gen: '9007199254740993', packets: 100
};
let now = 0;
function frame(bytes, changes = {}, elapsed = 1000) {
	const row = { ...base, bytes, ...changes };
	api.processSnapshot({}, { entries: [row] }, { ts_ms: now += elapsed });
	return api._st.latest.flowRates[api.flowKey(row)];
}

// Twelve consecutive frames. A new identity must never inherit the old 1 Mbps delta.
assert.equal(frame(0, { packets: 0 }), undefined);
assert.equal(frame(125000), undefined);
assert.equal(frame(250000), 1);
assert.equal(frame(375000, { new_flow: '203.0.113.1:5555->198.51.100.2:80' }), undefined);
assert.equal(frame(500000, { proto: 17 }), undefined);
assert.equal(frame(625000, { state: 'UNB' }), undefined);
assert.equal(frame(750000), undefined);
assert.equal(frame(null), undefined);
assert.equal(frame(875000), undefined);
assert.equal(frame(10), undefined);
assert.equal(frame(125010), 1);
assert.equal(frame(250010, { bind_gen: '9007199254740994' }), undefined);

for (const changes of [{ ppe: '1' }, { index: '000ac' }, { proto: 17 }, { proto: 0 },
	{ orig: base.orig.split('->').reverse().join('->') }, { new_flow: '' },
	{ bind_gen: '' }, { bind_gen: undefined }, { state: 'FIN' }]) {
	frame(10);
	assert.equal(frame(125010, changes), undefined);
	assert.equal(frame(250010), undefined);
}
assert.equal(frame(250010), 0);
assert.equal(frame(375010, {}, 15000), undefined);
assert.equal(frame(500010, {}, 0), undefined);
api.processSnapshot({}, {}, { ts_ms: now += 1000 });
assert.equal(frame(625010), undefined);
assert.equal(frame(Number.MAX_SAFE_INTEGER + 1), undefined);
const v6 = { type: 'IPv6 5T', orig: '[2001:db8::1]:1234->[2001:db8::2]:80', new_flow: '' };
assert.equal(frame(125000, v6), undefined);
assert.equal(frame(250000, v6), 1);
console.log('PASS: flow rates, rebinding, unavailable counters, interruptions and IPv6');
