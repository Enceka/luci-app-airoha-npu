'use strict';
'require baseclass';

var messages = {
	"ppe_flag_missing": _("The PPE driver does not expose its initialization state. Check the firmware and audit package versions in NPU diagnostics."),
	"ppe_waiting": _("Hardware flow offloading is configured. Wait for the WAN connection and routed traffic, then refresh NPU diagnostics and retry when PPE shows 1."),
	"offload_disabled": _("Enable hardware flow offloading in Network → Firewall, apply the firewall settings, then retry."),
	"enable failed": _("The service could not enable autostart. Check /etc/rc.d and free space on /overlay."),
	"disable failed": _("The service could not disable autostart. Check /etc/rc.d and free space on /overlay."),
	"stop failed": _("Stopping the auditor failed. Check airoha-npu-audit status for the live core states."),
	"audit_cli_missing": _("Install the airoha-npu-audit package built for this firmware."),
	"audit_service_missing": _("Restore /etc/init.d/airoha-npu-audit by reinstalling airoha-npu-audit."),
	"audit_firmware_missing": _("Restore /lib/firmware/airoha/npu_audit.bin from the matching audit package."),
	"debugfs_missing": _("Mount debugfs at /sys/kernel/debug and refresh this page."),
	"audit_hooks_missing": _("This kernel lacks the auxiliary NPU or PPE DPI interface. Use SoC Status for wired monitoring. To enable audit and hardware SQM, use firmware with audit support for this board."),
	"sqm_hook_missing": _("The QDMA control interface is unavailable. Check /sys/kernel/debug/ppe/npu_sqm_qos and the SQM kernel patch."),
	"sqm_status_failed": _("Run airoha-npu-audit sqm-status --json on the router and check that the CLI and firmware both support SQM ABI v4."),
	"ppe_not_ready": _("PPE initialization timed out. Check ppe_initialized in /sys/kernel/debug/ppe/config and the hardware flow offload setting."),
	"audit_start_failed": _("Startup failed. Check the service output below or run /etc/init.d/airoha-npu-audit start over SSH for details."),
	"audit_state_mismatch": _("Check the live core states with airoha-npu-audit status before changing settings again."),
	"config write failed": _("Could not save the configuration. Check free space and write access on /overlay."),
	"sqm-apply failed": _("SQM apply failed. Check the QDMA register panel and the service output."),
	"sqm-stop failed": _("SQM reset failed. Check the QDMA register panel before changing the limits."),
	"transport": _("LuCI could not complete the RPC request. Check the connection and your LuCI session, then refresh."),
};

return baseclass.extend({
	describe: function (result) {
		var code = result && result.error || 'transport';
		var text = Object.prototype.hasOwnProperty.call(messages, code) ? messages[code] : _("Operation failed. Open NPU diagnostics for details.");
		if (result && result.saved) text += ' ' + _("Settings were saved. Check the live engine state.");
		return text;
	}
});
