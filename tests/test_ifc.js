'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,
	'../htdocs/luci-static/resources/view/airoha_npu/sqm.js'), 'utf8');
const label = new Function('rpc', '_', source.replace('return view.extend({',
	'return observerText; return view.extend({'))({ declare() {} }, x => x);
const base = { ready: 1, active: 1, decision: 2, kbps: 24123, failures: 0 };
assert.equal(label(null), '');
assert.match(label(base), /observation only.*Large flow detected.*24.1 Mbps/);
assert.match(label({ ...base, kbps: null }), /Collecting samples/);
assert.match(label({ ...base, kbps: 0, decision: 1 }), /Normal.*0 kbps/);
for (const change of [{ isolated: 1 }, { active: 0 }, { ready: 0 }, { decision: 0 }])
	assert.doesNotMatch(label({ ...base, ...change }), /Mbps|Large flow/);
console.log('PASS: IFC observation, missing samples, idle and isolation');
const auto = { ...base, automatic: 1, direction: 1, migrated: 1, qid: 1 };
assert.match(label(auto), /automatic selection.*↓.*Queue Q1/);
assert.match(label({ ...auto, active: 0, arming: 1 }), /Checking both directions/);
assert.doesNotMatch(label({ ...auto, active: 0 }), /Queue Q1|↓|Mbps/);
assert.doesNotMatch(label({ ...auto, migrated: 0 }), /Queue Q1/);
const tcp = { ...auto, tcp: 1, samples: 8 };
assert.match(label(tcp), /↓.*TCP calibration \(read-only\).*Samples 8/);
assert.doesNotMatch(label(tcp), /Mbps|Queue|Large flow|Collecting/);
for (const change of [{ isolated: 1 }, { active: 0 }, { ready: 0 }, { arming: 1 }])
	assert.doesNotMatch(label({ ...tcp, ...change }), /calibration|Samples|Queue/);
const bounded = { ...tcp, bounded: 1 };
assert.match(label(bounded), /TCP payload rate lower bound.*↓.*Large flow detected.*24.1 Mbps.*Queue Q1/);
assert.doesNotMatch(label({ ...bounded, active: 0 }), /lower bound|Queue|Mbps/);
assert.match(label({ ...bounded, decision: 0, kbps: null }), /lower bound.*Collecting samples/);
