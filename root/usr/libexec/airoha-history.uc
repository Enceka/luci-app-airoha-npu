'use strict';
import * as fs from 'fs';

const dir = '/srv/airoha-history';
const db = dir + '/events.db';
const sqlite = 'sqlite3 -batch -bail -cmd ".timeout 2500" ';
const meta = '/tmp/airoha-history-state';
function output(cmd) {
	let pipe = fs.popen(cmd, 'r');
	if (!pipe) die('command unavailable');
	let out = pipe.read('all');
	if (pipe.close() != 0) die('command failed');
	return out;
}
function literal(v) {
	return "CAST(X'" + hexenc('' + v) + "' AS TEXT)";
}
function readsql(sql) {
	// The only dynamic string values in SQL are hex encoded by literal().
	return output(sqlite + '-readonly ' + db + ' "' + sql + '"');
}
function write(sql) {
	let pipe = fs.popen(sqlite + db, 'w');
	if (!pipe) die('database unavailable');
	let bytes = pipe.write(sql + ';\n');
	if (pipe.close() != 0 || bytes != length(sql) + 2) die('database write failed');
}
function hours() {
	return int(trim(output("uci -q get airoha_history.main.hours || echo 0")));
}
function collect(h) {
	let now = time(), cutoff = now - h * 3600;
	if (!fs.stat(db) || !fs.stat(db).size) {
		write('PRAGMA auto_vacuum=INCREMENTAL; BEGIN; CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, data TEXT NOT NULL); CREATE INDEX IF NOT EXISTS expiry ON events(ts); CREATE TABLE IF NOT EXISTS cursor(boot TEXT, uptime INTEGER, seq INTEGER, lost INTEGER); COMMIT');
	}
	// Expire records even while the audit engine is stopped.
	write('DELETE FROM events WHERE ts < ' + cutoff + '; PRAGMA incremental_vacuum(64)');
	if (trim(output("uci -q get airoha_npu_audit.global.enabled || echo 0")) != '1') return;
	let disk = fs.statvfs(dir);
	if (!disk || disk.bavail * disk.frsize < 4194304) die('low disk space');
	let snap = json(output('airoha-npu-audit snapshot --json --limit 512'));
	if (!snap.running || !snap.stats || !snap.rings) return;
	let cursor = trim(readsql('SELECT boot,uptime,seq,lost FROM cursor'));
	let prev = split(cursor, '|'), boot = trim(fs.readfile('/proc/sys/kernel/random/boot_id'));
	let uptime = snap.stats.uptime_ms, end = snap.rings.l7_write_idx;
	let same = prev[0] == boot && int(prev[1]) <= uptime && int(prev[2]) <= end;
	let last = same ? int(prev[2]) : 0, lost = int(prev[3]) || 0;
	if (same && end == last) return;
	let sql = ['BEGIN IMMEDIATE'], seen = 0;
	for (let e in reverse(snap.events || [])) {
		if (e.seq <= last) continue;
		seen++;
		let ts = now - int(((uptime - e.ts_ms) & 0xffffffff) / 1000);
		if (ts >= cutoff)
			push(sql, 'INSERT INTO events(ts,data) VALUES(' + ts + ',' + literal(sprintf('%J', e)) + ')');
	}
	if (same) lost += end - last - seen;
	push(sql, 'DELETE FROM cursor', 'INSERT INTO cursor VALUES(' + literal(boot) + ',' + uptime + ',' + end + ',' + lost + ')');
	push(sql, 'DELETE FROM events WHERE id <= (SELECT max(id)-32768 FROM events)', 'COMMIT');
	write(join(';', sql));
}
function query(h, req) {
	if (!h || !fs.stat(db)) return {hours:h, events:[], more:false};
	let cond = ['ts >= ' + (time() - h * 3600)];
	if (type(req.before) == 'int' && req.before > 0) push(cond, 'id < ' + req.before);
	let col = (k) => "json_extract(data,'$." + k + "')";
	for (let k, field in {client:'src_ip',domain:'host'})
		if (req[k]) push(cond, col(field) + '=' + literal(req[k]));
	for (let k, prefix in {category:'cat',app:'app'}) {
		if (!req[k]) continue;
		let name = col(prefix + '_name'), id = col(prefix + '_id');
		push(cond, "(CASE WHEN coalesce(" + name + ",'')='' THEN 'other' ELSE '" + prefix + ":' || CASE WHEN " + id + '=0 THEN ' + name + ' ELSE ' + id + ' END END)=' + literal(req[k]));
	}
	if (req.protocol && req.protocol != 'ALL') {
		let p = literal(req.protocol);
		push(cond, req.protocol == 'QUIC' ? col('engine') + " IN ('QUIC_SNI','QUIC_INIT')" :
			'(' + col('engine') + '=' + p + ' OR ' + col('proto') + '=' + p + ' OR ' + col('l7') + '=' + p + ')');
	}
	if (req.search) {
		let fields = map(['src_ip','dst_ip','host','app_name','cat_name'], col);
		push(cond, '(instr(lower(' + join(" || ' ' || ", fields) + '),lower(' + literal(req.search) + '))>0' +
			(length(req.hosts || []) ? ' OR '+col('src_ip')+' IN ('+join(',',map(req.hosts,literal))+')' : '') + ')');
	}
	let raw = trim(readsql("SELECT json_set(data,'$.archive_id',id,'$.recorded',ts) FROM events WHERE " + join(' AND ',cond) + ' ORDER BY id DESC LIMIT 101'));
	let events = raw ? map(split(raw,'\n'), (v) => json(v)) : [];
	let more = length(events) > 100;
	if (more) pop(events);
	return {events, more, hours:h, lost:int(readsql('SELECT lost FROM cursor')) || 0};
}
try {
	let h = hours();
	if (ARGV[0] == 'collect') {
		if (h > 0 && h <= 720) collect(h);
		if (fs.stat(meta)) fs.unlink(meta);
	} else {
		let req = json(fs.stdin.read('all') || '{}');
		print(sprintf('%J', query(h,req)));
	}
} catch (err) {
	if (ARGV[0] == 'collect') { fs.writefile(meta, err.message); warn(err.message + '\n'); exit(1); }
	print('{"error":"archive_failed"}');
}
