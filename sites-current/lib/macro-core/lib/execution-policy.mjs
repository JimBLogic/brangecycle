/** Recorded deployment architecture, not live task status or proof of a scheduled run. */
export const EXECUTION_POLICY = Object.freeze({
  compute: "Sites Worker",
  storage: "Sites D1",
  providerAccess: "direct-server-to-provider",
  githubRequired: false,
  githubRole: "optional-source-mirror-and-CI",
  dailySchedule: Object.freeze({
    mechanism: "hosting-scheduler-not-yet-verified",
    timezone: "Europe/Madrid",
    primary: "05:00",
    verificationAndRecovery: "06:00",
    configurationRecordedOn: null,
    declarationOnly: true,
    note: "Enabled state and scheduled-run evidence belong to the linked task history; a fresh edition alone does not prove an automatic run.",
  }),
  updateEndpoint: {method:"POST", path:"/api/macro/data", dailyModeHeader:"X-ABCM-Update-Mode: daily", sharedMinimumIntervalSeconds:900, crossIsolateLeaseSeconds:180},
  readbackEndpoints: ["/api/macro/data", "/api/macro/health"],
});
