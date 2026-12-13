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
assert.match(label(null, true), /Persistent IFC scheduling.*Stopped/);
assert.match(label(base, true), /Persistent IFC scheduling.*Stopped/);
assert.match(label({ ...base, isolated: 1 }, true), /Counter isolated/);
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
const dual = { ...auto, second: { decision: 1, kbps: 1200, migrated: 1, qid: 3 } };
assert.match(label(dual), /#1 Large flow detected.*24.1 Mbps.*Queue Q1.*#2 Normal.*1.2 Mbps.*Queue Q3/);
assert.match(label({ ...dual, kbps: null }), /#1 Collecting samples.*#2 Normal.*Queue Q3/);
assert.match(label({ ...dual, second: { decision: 0 } }), /Queue Q1.*#2 Collecting samples/);
for (const change of [{ isolated: 1 }, { active: 0 }, { ready: 0 }, { arming: 1 }])
	assert.doesNotMatch(label({ ...dual, ...change }), /#1|#2|Queue|Mbps/);
const rotating = { ...dual, scheduler: 3, eligible: 3, waiting: 1, measured: 1, maxwait: 6240, rotations: 2 };
assert.match(label(rotating), /Measured flows 1\/3.*Waiting flows 1.*Longest wait 6.2 s.*Rotations 2/);
const pending = { ...rotating, active: 0, arming: 1, eligible: 0, waiting: 0, measured: 0 };
assert.match(label(pending), /Waiting for pressure or candidates/);
assert.doesNotMatch(label(pending), /Mbps|Queue|↓|↑/);
assert.match(label({ ...base, active: 0, overflow: 1 }), /Candidate limit exceeded/);
const retry = { ...pending, persistent: 1, retryms: 30000, overflow: 5 };
assert.match(label(retry), /Persistent IFC scheduling.*Candidate limit exceeded.*Retry interval 30 s.*Candidate overflows 5/);
assert.doesNotMatch(label(retry), /Waiting for pressure|Mbps|Queue|↓|↑/);
assert.equal(label(retry, true), label(retry));
assert.match(label({ ...retry, retryms: 500, overflow: 0 }), /Meter update pending/);
const recovered = { ...rotating, persistent: 1, retryms: 0, overflow: 5 };
assert.match(label(recovered), /Persistent IFC scheduling.*Queue Q1.*Queue Q3.*Candidate overflows 5/);
assert.doesNotMatch(label(recovered), /limit exceeded|Retry interval/);
const mixed = { ...recovered, tcp: 1, bounded: 1, second: { ...dual.second, tcp: 0, bounded: 0 } };
assert.match(label(mixed), /#1 TCP payload rate lower bound.*24.1 Mbps.*#2 UDP.*1.2 Mbps/);
assert.match(label({ ...mixed, tcp: 0, bounded: 0, second: bounded }),
	/#1 UDP.*24.1 Mbps.*#2 TCP payload rate lower bound.*24.1 Mbps/);
assert.doesNotMatch(label({ ...mixed, active: 0, arming: 1 }), /lower bound|UDP|Mbps/);
assert.match(label(mixed), /#1 .*Queue Q1 · Rate-based demotion.*#2 UDP.*Queue Q3/);
assert.match(label({ ...mixed, ...dual.second, second: bounded }), /#1 .*Queue Q3.*#2 .*Queue Q1 · Rate-based demotion/);
assert.match(label({ ...auto, persistent: 1 }), /Queue Q1 · Rate-based demotion/);
for (const change of [{ migrated: 0 }, { qid: 3 }, { decision: 1 }, { kbps: null }, { persistent: 0 }])
	assert.doesNotMatch(label({ ...mixed, ...change }), /Rate-based demotion/);
assert.equal(label(mixed, true, true), 'Persistent IFC scheduling · Meter update pending');
assert.match(label({ ...mixed, isolated: 1 }, true, true), /Counter isolated/);
console.log('PASS: confirmed IFC demotion, rotating peers and pending updates');
