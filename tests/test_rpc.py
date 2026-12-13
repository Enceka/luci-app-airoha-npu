#!/usr/bin/env python3
"""Run LuCI RPC checks in a disposable copy of an AArch64 OpenWrt build root.

Usage on the AArch64 Linux build host:
    sudo python3 tests/test_rpc.py /path/to/build_dir/target-.../root-airoha
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path


def run_checks(r):
    def write(p, s="", mode=None):
        f = r / p.lstrip("/")
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(s)
        if mode:
            f.chmod(mode)

    def cmd(*args):
        return subprocess.run(
            ["chroot", str(r), *args], text=True, capture_output=True, timeout=12
        )

    def call(method, **data):
        p = cmd(
            "/bin/ubus", "-t", "8", "call", "luci.airoha_npu", method, json.dumps(data)
        )
        if p.returncode:
            return {"ubus_error": p.stderr.strip()}
        return json.loads(p.stdout)

    def shell(command):
        p = cmd("/bin/sh", "-c", command)
        if p.returncode:
            raise RuntimeError((command, p.stderr))
        return p.stdout.strip()

    errors = []
    count = 0

    def check(label, actual, want):
        nonlocal count
        count += 1
        if isinstance(want, dict):
            ok = all(k in actual and actual[k] == v for k, v in want.items())
        else:
            ok = actual == want
        if not ok:
            errors.append((label, str(actual)[:250], want))

    def expect(m, d, **wanted):
        check(m + " " + str(d)[:75], call(m, **d), wanted)

    write("proc/mounts", "debugfs /sys/kernel/debug debugfs rw 0 0\n")
    write("sys/kernel/debug/airoha_npu_aux/shm")
    write("sys/kernel/debug/ppe/config", "ppe_initialized: 1\n")
    write("sys/kernel/debug/ppe/audit_dpi_mode")
    write("sys/kernel/debug/ppe/sqm_qos", "port lan1 gdm=4 qdma=0 chan=0\nport eth0 gdm=1 qdma=0 chan=1\n")
    write("proc/meminfo", "MemTotal: 500000 kB\n")
    (r / "usr/sbin/airoha-npu-audit").rename(r / "usr/sbin/audit-real")
    write(
        "usr/sbin/airoha-npu-audit",
        """#!/bin/sh
printf "%s\\n" "$1" >> /tmp/calls
case "$1" in
status) [ -f /tmp/bad_status ] && exit 1
 if [ -f /tmp/on ]; then echo '{"running":true}'; else echo '{"running":false}'; fi ;;
snapshot) if [ -f /tmp/bad_status ]; then exit 1; fi
 if [ -f /tmp/on ]; then echo '{"available":true,"running":true}'; else echo '{"available":true,"running":false}'; fi ;;
start) if [ -f /tmp/fail ]; then echo "PPE did not initialize" >&2; exit 1; fi; touch /tmp/on ;;
stop) rm -f /tmp/on ;;
sqm-apply) echo "$@" > /tmp/sqm-args; [ ! -f /tmp/fail-sqm ] || exit 1
 if [ -f /sys/kernel/debug/ppe/ifc_auto ] && [ ! -f /tmp/ignore-ifc ]; then
  case " $* " in *" --ifc-auto 1 "*) echo 1 ;; *) echo 0 ;; esac > /sys/kernel/debug/ppe/ifc_auto
 fi ;;
sqm-stop) rm -f /tmp/sqm-args ;;
rules-load|oaf-load|oaf-clear) [ -f "/tmp/fail-$1" ] && { echo "$1: device busy" >&2; exit 1; }; echo '{"ok":true}';;
compile-db) exec /usr/sbin/audit-real "$@" ;;
esac
""",
        0o755,
    )
    for p in ["proc.real", "proc/self", "var/run/ubus", "var/lock", "etc/rc.d"]:
        (r / p).mkdir(parents=True, exist_ok=True)
    os.symlink("/proc.real/self/fd", r / "proc/self/fd")
    subprocess.run(
        ["mount", "-t", "proc", "-o", "ro", "proc", str(r / "proc.real")], check=True
    )
    daemons = []
    try:
        for args in [["/sbin/ubusd"], ["/sbin/rpcd"]]:
            daemons.append(
                subprocess.Popen(
                    ["chroot", str(r), *args],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            )
            time.sleep(0.25)
        for _ in range(50):
            sig = cmd("/bin/ubus", "-v", "list", "luci.airoha_npu").stdout
            if "getDiagnostics" in sig:
                break
            time.sleep(0.1)
        assert "getDiagnostics" in sig, sig
        for method, field, typ in [
            ("setMaxFreq", "freq", "Integer"),
            ("setMinFreq", "freq", "Integer"),
            ("setOverclock", "freq_mhz", "Integer"),
            ("setQdmaPool", "desc", "Integer"),
            ("setAuditConfig", "enabled", "Integer"),
            ("setSqmConfig", "ul_kbps", "Integer"),
            ("setSqmConfig", "ifc_auto", "Integer"),
            ("setSqmConfig", "preserve_ecn", "Integer"),
            ("setAuditRules", "rules", "Array"),
            ("getStatus", "skip_ppe_counts", "Boolean"),
        ]:
            line = next(x for x in sig.splitlines() if '"' + method + '"' in x)
            check(
                method + " ubus signature",
                '"' + field + '":"' + typ + '"' in line,
                True,
            )
        for k in [
            "getStatus",
            "getPpeEntries",
            "getFrameEngine",
            "getAuditSnapshot",
        ]:
            reply = call(k)
            check("read " + k, sorted((key, str(reply[key])) for key in {"ubus_error", "error"} & reply.keys()), [])
        write("sys/kernel/debug/ppe/entries",
              "000ab BND IPv4 5T orig=a->b new=c->d ib1=21000001 packets=20 bytes=125000\n"
              "000ac BND IPv6 5T orig=e->f ib1=61000002 ppe=1 bind_gen=9007199254740993 bytes=0\n"
              "000ad UNB IPv4 5T orig=g->h ib1=41000003 packets=1\n")
        rows = call("getPpeEntries")["entries"]
        check("TCP without generation", rows[0], {"proto": 6, "bind_gen": "", "ppe": "ppe", "bytes": 125000})
        check("UDP with explicit generation", rows[1], {"proto": 17, "ppe": "1", "bind_gen": "9007199254740993", "bytes": 0})
        check("unbound missing counter", rows[2], {"proto": 0, "bytes": None})
        expect("setAuditConfig", {"enabled": 1}, ok=True, running=True)
        expect("setAuditConfig", {"enabled": 0}, ok=True, running=False)
        expect("setSqmConfig", {"enabled": 1, "wan_if": "lan1", "ul_kbps": 0, "dl_kbps": 123456}, ok=True)
        expect("setAuditConfig", {"enabled": 0}, ok=True, running=True)
        check("audit off with SQM", call("getAuditSnapshot")["config"]["enabled"], 0)
        expect("setSqmConfig", {"bucket_kib": 4}, ok=True)
        check("partial update", call("getSqmStatus")["config"], {"ul_kbps": 0, "dl_kbps": 123456, "wan_if": "lan1"})
        observer = "sys/kernel/debug/ppe/ifc_status"
        check("legacy kernel", call("getSqmStatus")["ifc_observer"], None)
        sample = "ready=1 active=1 isolated=0 epoch=5 samples=8 failures=0 seq=14 ack=14 kbps=24123 decision=2"
        for old, new, expected in [("ack=14", "ack=14", 24123), ("ack=14", "ack=12", None),
                                   ("isolated=0", "isolated=1", None), ("active=1", "active=0", None),
                                   ("decision=2", "decision=0", None), ("kbps=24123", "kbps=0", 0)]:
            write(observer, sample.replace(old, new) + "\n")
            check("IFC " + new, call("getSqmStatus")["ifc_observer"]["kbps"], expected)
        auto = sample + " automatic=1 direction=1 arming=0 migrated=1 rejected=3 qid=1"
        write(observer, auto)
        check("IFC queue", call("getSqmStatus")["ifc_observer"], {"direction": 1, "qid": 1, "rejected": 3})
        for extra in ("", " tcp=0"):
            write(observer, auto + extra)
            check("UDP observer" + extra, call("getSqmStatus")["ifc_observer"], {"tcp": 0, "kbps": 24123, "qid": 1})
        dual = auto + " tcp=0 bounded=0 groups=2 slot=5 slot2=9 migrated2=1 seq2=6 ack2=6 kbps2=1200 decision2=1 qid2=3"
        second = dict(migrated=1, decision=1, kbps=1200, qid=3)
        for change, first, other in [(dual, 24123, second), (dual.replace("ack=14", "ack=2"), None, second),
                                     (dual.replace("ack2=6", "ack2=4"), 24123, None),
                                     (dual.replace("slot2=9", "slot2=5"), None, None),
                                     (dual.replace("active=1", "active=0"), None, None)]:
            write(observer, change)
            check("IFC independent groups", call("getSqmStatus")["ifc_observer"],
                  dict(kbps=first, second=other or dict(migrated=1, decision=0, kbps=None, qid=None)))
        rotation = dual + " scheduler=2 eligible=3 waiting=1 measured=1 maxwait=6240 rotations=2 overflow=0 peersamples=9"
        write(observer, rotation.replace("samples=8", "samples=0"))
        check("IFC peer during migration", call("getSqmStatus")["ifc_observer"],
              dict(kbps=None, second=second, scheduler=2, eligible=3, waiting=1, measured=1, maxwait=6240, rotations=2))
        write(observer, rotation.replace("peersamples=9", "peersamples=0"))
        check("IFC peer reset", call("getSqmStatus")["ifc_observer"]["second"]["kbps"], None)
        resumed = rotation.replace("scheduler=2", "scheduler=3").replace("overflow=0", "overflow=5") + " persistent=1 retryms=0"
        write(observer, resumed)
        check("IFC resumed", call("getSqmStatus")["ifc_observer"],
              dict(kbps=24123, second=second, persistent=1, retryms=0, overflow=5))
        tcp_first = resumed.replace("tcp=0 bounded=0", "tcp=1 bounded=1")
        for primary, peer in ((1, 0), (0, 1), (1, 1), (0, 0)):
            write(observer, (tcp_first if primary else resumed) + f" peertcp={peer}")
            check("IFC protocol per group", call("getSqmStatus")["ifc_observer"],
                  dict(tcp=primary, bounded=primary, kbps=24123, second=dict(second, tcp=peer, bounded=peer)))
        for bad in (tcp_first, resumed + " peertcp=2", rotation + " peertcp=1",
                    tcp_first.replace("bounded=1", "bounded=0") + " peertcp=0", auto + " peertcp=0"):
            write(observer, bad)
            check("invalid IFC protocols", call("getSqmStatus")["ifc_observer"], None)
        pending = resumed.replace("active=1", "active=0").replace("arming=0", "arming=1").replace(
            "eligible=3 waiting=1 measured=1", "eligible=0 waiting=0 measured=0")
        for delay in (5000, 10000, 20000, 30000):
            write(observer, pending.replace("retryms=0", f"retryms={delay}"))
            check("IFC backoff", call("getSqmStatus")["ifc_observer"],
                  dict(persistent=1, retryms=delay, kbps=None, qid=None,
                       second=dict(migrated=1, decision=0, kbps=None, qid=None)))
        for bad in (dual + " persistent=0 retryms=0", pending.replace(" retryms=0", ""), pending.replace(" persistent=1", ""),
                    pending.replace("scheduler=3", "scheduler=1"), pending.replace("retryms=0", "retryms=500"),
                    resumed.replace("retryms=0", "retryms=5000"), pending.replace("persistent=1", "persistent=2")):
            write(observer, bad)
            check("invalid IFC backoff", call("getSqmStatus")["ifc_observer"], None)
        for bad in (rotation.replace(" peersamples=9", ""), rotation.replace(" waiting=1", ""),
                    rotation.replace("measured=1", "measured=3"), rotation.replace("waiting=1", "waiting=3"),
                    rotation.replace("eligible=3", "eligible=65"), rotation.replace("scheduler=2", "scheduler=4")):
            write(observer, bad)
            check("invalid rotation", call("getSqmStatus")["ifc_observer"], None)
        for bad in (dual + " seq2=6", dual.replace("qid2=3", "qid2=8"), dual.replace("groups=2", "groups=1"),
                    dual.replace("decision2=1", "decision2=3"), dual.replace("slot2=9", ""), dual + " foo2=1",
                    dual + "\n" + dual, ""):
            write(observer, bad)
            check("invalid IFC groups", call("getSqmStatus")["ifc_observer"], None)
        write(observer, auto + " tcp=1 ms=235 blo=4294967295 bhi=0 plo=80 phi=0")
        check("TCP calibration", call("getSqmStatus")["ifc_observer"],
              {"tcp": 1, "samples": 8, "kbps": None, "qid": None, "decision": 0})
        write(observer, auto + " tcp=1 bounded=1")
        check("TCP lower bound", call("getSqmStatus")["ifc_observer"],
              {"tcp": 1, "bounded": 1, "kbps": 24123, "decision": 2, "qid": 1})
        for row in [auto + " tcp=1 bounded=2", auto + " tcp=0 bounded=1", sample + " tcp=1 bounded=1"]:
            write(observer, row)
            check("invalid bounded sample", call("getSqmStatus")["ifc_observer"], None)
        write(observer, auto + " tcp=2")
        check("invalid TCP flag", call("getSqmStatus")["ifc_observer"], None)
        write(observer, auto.replace("ack=14", "ack=8"))
        check("stale queue", call("getSqmStatus")["ifc_observer"]["qid"], None)
        write(observer, auto.replace("qid=1", "qid=9"))
        check("invalid queue", call("getSqmStatus")["ifc_observer"], None)
        write(observer, "ready=1 active=1 malformed\n")
        check("invalid observer", call("getSqmStatus")["ifc_observer"], None)
        check("resolved WAN", "--wan-bank 0 --wan-chan 0" in shell("cat /tmp/sqm-args"), True)
        check("legacy IFC default", call("getSqmStatus")["config"]["ifc_auto"], 0)
        check("ECN default", call("getSqmStatus")["config"]["preserve_ecn"], 0)
        expect("setSqmConfig", {"preserve_ecn": 1}, ok=False, error="ECN preservation unavailable")
        write("sys/kernel/debug/ppe/preserve_ecn", "0\n")
        for value in (1, 0):
            expect("setSqmConfig", {"preserve_ecn": value}, ok=True)
            result = call("getSqmStatus")
            check("ECN configured", result["config"]["preserve_ecn"], value)
            check("ECN live", result["preserve_ecn"], value)
            check("ECN debugfs", shell("cat /sys/kernel/debug/ppe/preserve_ecn"), str(value))
            expect("setSqmConfig", {"bucket_kib": 8}, ok=True)
            check("ECN retained", call("getSqmStatus")["preserve_ecn"], value)
        for invalid in (-1, 2):
            expect("setSqmConfig", {"preserve_ecn": invalid}, ok=False, error="invalid preserve_ecn")
        expect("setSqmConfig", {"ifc_auto": 1}, ok=False, error="IFC scheduling unavailable")
        control = "sys/kernel/debug/ppe/ifc_auto"
        write(control, "0\n")
        write("tmp/ignore-ifc")
        expect("setSqmConfig", {"ifc_auto": 1}, ok=False, error="sqm apply failed, previous configuration restored")
        check("IFC rollback", call("getSqmStatus")["config"]["ifc_auto"], 0)
        (r / "tmp/ignore-ifc").unlink()
        expect("setSqmConfig", {"ifc_auto": 1, "auto_demote": 0}, ok=True)
        check("IFC enabled", shell("cat /sys/kernel/debug/ppe/ifc_auto"), "1")
        expect("setSqmConfig", {"bucket_kib": 8}, ok=True)
        check("IFC retained", call("getSqmStatus")["config"], {"ifc_auto": 1, "auto_demote": 0})
        expect("setSqmConfig", {"auto_demote": 1}, ok=False, error="IFC conflicts with flow age demotion")
        expect("setSqmConfig", {"ifc_auto": 0, "auto_demote": 1}, ok=True)
        check("IFC disabled", shell("cat /sys/kernel/debug/ppe/ifc_auto"), "0")
        expect("setSqmConfig", {"auto_demote": 0}, ok=True)
        for key, invalid in [("bulk_pct_game", 101), ("bt_pct_game", 71), ("bucket_kib", 3),
                             ("ifc_auto", 2), ("ifc_auto", -1),
                             ("auto_demote_sec", 16), ("rtt_thresh_ms", 1001), ("ul_kbps", -1),
                             ("wred", 2), ("rtt_target", "-V"), ("dscp_mark", 1)]:
            expect("setSqmConfig", {key: invalid}, ok=False)
        before = (r / "etc/config/airoha_npu_audit").read_bytes()
        expect("setSqmConfig", {"wan_if": "missingwan"}, ok=False)
        write("tmp/fail-sqm")
        expect("setSqmConfig", {"enabled": 1}, error="sqm configuration restored but reload failed")
        (r / "tmp/fail-sqm").unlink()
        check("rollback", (r / "etc/config/airoha_npu_audit").read_bytes() == before, True)
        expect("setSqmConfig", {"enabled": 0, "wan_if": ""}, ok=True)
        expect("getAuditSnapshot", {}, running=False)
        for cycle in range(int(os.environ.get("SQM_CYCLES", "1"))):
            expect("setSqmConfig", {"enabled": 1, "wan_if": "lan1"}, ok=True)
            expect("getAuditSnapshot", {}, running=True)
            expect("setSqmConfig", {"enabled": 0}, ok=True)
            expect("getAuditSnapshot", {}, running=False)
            check(f"clean stop {cycle}", (r / "var/run/airoha-npu-audit.wan").exists(), False)
        for key, lo, hi in [
            ("dpi_mode", 0, 2),
            ("port_scan_thresh", 5, 32),
            ("fanout_thresh", 5, 32),
            ("flow_flood_thresh", 16, 4096),
            ("max_sample_pkts", 1, 63),
        ]:
            for x in [lo - 1, lo, hi, hi + 1]:
                expect("setAuditConfig", {key: x, "enabled": 0}, ok=lo <= x <= hi)
        for p, e in [
            ("usr/sbin/airoha-npu-audit", "audit_cli_missing"),
            ("etc/init.d/airoha-npu-audit", "audit_service_missing"),
            ("lib/firmware/airoha/npu_audit.bin", "audit_firmware_missing"),
            ("sys/kernel/debug/airoha_npu_aux/shm", "audit_hooks_missing"),
        ]:
            f = r / p
            other = f.with_name(f.name + ".off")
            f.rename(other)
            if e == "audit_cli_missing":
                expect("getAuditSnapshot", {}, available=False, issue=e)
            expect("setAuditConfig", {"enabled": 1}, error=e)
            other.rename(f)
        write("tmp/bad_status")
        expect(
            "getAuditSnapshot",
            {},
            available=False,
            running=None,
            issue="audit_state_mismatch",
        )
        (r / "tmp/bad_status").unlink()
        ppe_config = "sys/kernel/debug/ppe/config"
        write("etc/config/firewall", "config defaults\n option flow_offloading '0'\n option flow_offloading_hw '0'\n")
        write(ppe_config, "ppe_initialized: 0\n")
        expect("setAuditConfig", {"enabled": 1}, error="offload_disabled")
        write("etc/config/firewall", "config defaults\n option flow_offloading '1'\n option flow_offloading_hw '1'\n")
        expect("setAuditConfig", {"enabled": 1}, error="ppe_waiting")
        (r / ppe_config).unlink()
        expect("setAuditConfig", {"enabled": 1}, error="ppe_flag_missing")
        write(ppe_config, "ppe_initialized: 1\n")
        write("tmp/fail")
        expect("setAuditConfig", {"enabled": 1}, error="ppe_not_ready")
        (r / "tmp/fail").unlink()
        lock = r / "var/lock/luci-airoha-audit"
        lock.mkdir()
        for m in [
            "setAuditConfig",
            "setAuditRules",
            "setSqmConfig",
            "uploadOafFile",
            "clearOafRules",
        ]:
            expect(m, {}, error="audit configuration busy")
        lock.rmdir()
        rule = {"enabled": 1, "type": "port", "severity": "high", "value": "443"}
        for k, v in [
            ("enabled", 3),
            ("severity", "x"),
            ("type", "x"),
            ("value", "65536"),
        ]:
            expect("setAuditRules", {"rules": [dict(rule, **{k: v})]}, ok=False)
        expect("setAuditRules", {"rules": [rule] * 65}, error="maximum 64 rules")
        expect("setAuditRules", {"rules": [rule] * 64}, count=64, ok=True)
        shell(
            "uci set airoha_npu_audit.global.fixture=keep && uci commit airoha_npu_audit"
        )
        write("tmp/on")
        expect("setAuditRules", {"rules": [rule]}, ok=True, hot_reloaded=True)
        check(
            "keep unrelated options",
            cmd("uci", "-q", "get", "airoha_npu_audit.global.fixture").stdout.strip(),
            "keep",
        )
        write("tmp/fail-rules-load")
        expect(
            "setAuditRules",
            {"rules": [rule]},
            error="rules saved but hot reload failed",
        )
        (r / "tmp/fail-rules-load").unlink()
        expect("setAuditRules", {"rules": []}, ok=True, count=0)
        expect(
            "readOafFile", {"target": "cfg", "offset": 0, "length": 30}, exists=False
        )
        expect("compileOafDb", {}, ok=False)

        def upload(mode, hexdata="", target="cfg"):
            return call("uploadOafFile", target=target, mode=mode, hex=hexdata)

        for h in ["z1", "1"]:
            check("bad hex", upload("start", h), {"error": "invalid hex"})
        check(
            "missing staging",
            upload("append", "aa"),
            {"error": "no upload in progress"},
        )
        check("start upload", upload("start", "2320"), {"size": 2})
        check("append", upload("append", "74657374"), {"size": 6})
        check("commit", upload("commit", "0a"), {"ok": True})
        expect(
            "readOafFile",
            {"target": "cfg", "offset": 2, "length": 3},
            hex="746573",
            eof=False,
        )
        expect(
            "readOafFile",
            {"target": "cfg", "offset": 100, "length": 3},
            hex="",
            eof=True,
        )
        expect("compileOafDb", {}, ok=True)
        check("stage invalid db", upload("start", "424144", "db"), {"ok": True})
        check("invalid db", upload("commit", "", "db"), {"error": "invalid oaf.db"})
        expect("clearOafRules", {"target": "cfg"}, ok=True)
        expect(
            "readOafFile", {"target": "db", "offset": 0, "length": 4}, hex="4f414644"
        )
        expect("clearOafRules", {"target": "all"}, ok=True)
        for p, val in [
            ("scaling_available_governors", "performance schedutil"),
            ("scaling_available_frequencies", "500000 1000000 1400000"),
            ("scaling_min_freq", "500000"),
            ("scaling_max_freq", "1400000"),
            ("scaling_governor", "schedutil"),
        ]:
            write("sys/devices/system/cpu/cpufreq/policy0/" + p, val + "\n")
        expect("setGovernor", {"governor": "performance"}, result="ok")
        expect(
            "setGovernor", {"governor": "unknown"}, error="invalid governor: unknown"
        )
        expect("setMaxFreq", {"freq": 1000000}, result="ok")
        expect(
            "setMinFreq",
            {"freq": 1400000},
            error="min frequency 1400000 is above the current maximum 1000000",
        )
        expect("setMinFreq", {"freq": 500000}, result="ok")
        expect("setOverclock", {"freq_mhz": 1}, error="frequency must be 500-1600 MHz")
        expect("resetCpuFreq", {}, result="ok")
        expect("setQdmaPool", {"desc": 1024}, ok=False)
        expect("setQdmaPool", {"desc": 4096}, ok=True, reboot_required=True)
        write("sys/devices/platform/soc/1fb50000.ethernet/qdma_hfwd_desc", "2048\n")
        expect(
            "setQdmaPool", {"desc": 4096}, ok=True, active_desc=4096, applied_live=True
        )
        phase = r / "tmp/on"
        phase.unlink(missing_ok=True)
        expect("setAuditRules", {"rules": [rule]}, ok=True, hot_reloaded=False)
        readback = call("getAuditSnapshot").get("uci_rules")
        check("rule round trip", readback, [rule])
        check(
            "db clear final",
            call("readOafFile", target="db", offset=0, length=8),
            {"exists": False},
        )
        # A WED debugfs directory can predate the radio, and the radio can
        # disappear after the NPU has populated its boot-time metadata cache.
        write("proc/device-tree/compatible", "airoha,an7581\0")
        write("sys/bus/platform/drivers/airoha-npu/1e900000.npu")
        (r / "sys/kernel/debug/wed0").mkdir(exist_ok=True)
        phy = r / "sys/class/ieee80211/phy0"
        for radio in (False, True, False):
            if radio:
                phy.mkdir(parents=True, exist_ok=True)
            elif phy.exists():
                phy.rmdir()
            expect("getStatus", {"skip_ppe_counts": True}, has_wifi=radio, wed_active=radio)
        aux = r / "sys/kernel/debug/airoha_npu_aux/shm"
        cli = r / "usr/sbin/airoha-npu-audit"
        aux.unlink()
        cli.rename(cli.with_suffix(".off"))
        for method in ("getAuditSnapshot",):
            expect(method, {}, available=False, issue="audit_hooks_missing")
        for method in ("setAuditConfig",):
            expect(method, {"enabled": 1}, ok=False, error="audit_hooks_missing")
        print("TOTAL", count, "FAILURES", len(errors))
        for e in errors:
            print("FAIL", e)
        if errors:
            raise SystemExit(1)
    finally:
        for proc in reversed(daemons):
            proc.terminate()
            proc.wait(timeout=5)
        subprocess.run(["umount", str(r / "proc.real")], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "rootfs", type=Path, help="OpenWrt build root with the Airoha audit package"
    )
    args = parser.parse_args()
    image = args.rootfs.resolve()
    if image == Path("/") or not (image / "usr/sbin/airoha-npu-audit").is_file():
        parser.error("expected an OpenWrt staging root containing airoha-npu-audit")
    if os.geteuid() != 0:
        parser.error("run on the build host as root for chroot and mount namespaces")
    if "LUCI_NPU_TEST_NAMESPACE" not in os.environ:
        os.environ["LUCI_NPU_TEST_NAMESPACE"] = "1"
        os.execvp(
            "unshare",
            [
                "unshare",
                "--mount",
                "--pid",
                "--fork",
                sys.executable,
                __file__,
                str(image),
            ],
        )
    with tempfile.TemporaryDirectory(prefix="luci-npu-regression.") as temp:
        r = Path(temp) / "root"
        shutil.copytree(image, r, symlinks=True)
        plugin = (
            Path(__file__).resolve().parents[1]
            / "root/usr/libexec/rpcd/luci.airoha_npu"
        )
        shutil.copy2(plugin, r / "usr/libexec/rpcd/luci.airoha_npu")
        init = os.environ.get("AUDIT_INIT")
        if init:
            shutil.copy2(init, r / "etc/init.d/airoha-npu-audit")
            (r / "etc/init.d/airoha-npu-audit").chmod(0o755)
        (r / "dev/null").touch()
        run_checks(r)


if __name__ == "__main__":
    main()
