import { createApp } from "./app.js";
import { closePool } from "./lib/db-client.js";
import { bootstrapSuperUser } from "./lib/auth/bootstrap.js";
import { bootstrapDemoAccounts } from "./lib/auth/bootstrap-demo.js";
import { purgeExpiredSessions } from "./lib/auth/sessions.js";
import { purgeExpiredResetTokens } from "./lib/auth/password-reset.js";
import { warmComplianceIndex } from "./lib/compliance/search-index.js";
import { startIngestionWorker, stopBoss } from "./lib/ingestion/queue.js";
import { startEvaluationWorker } from "./lib/eval/queue.js";
import { startEvidenceWorker } from "./lib/evidence/queue.js";
import { startWorkerHeartbeat } from "./lib/monitoring/heartbeat.js";
import { startSecurityMonitor } from "./lib/monitoring/security-monitor.js";
import {
  installProcessErrorLogging,
  recordAppError,
  safeErrorMessage
} from "./lib/observability/error-log.js";

const PORT = Number(process.env.API_PORT) || 5000;
installProcessErrorLogging("api-server");

async function main(): Promise<void> {
  // Production guard: refuse to boot without APP_BASE_URL. The reset-
  // email path falls back to X-Forwarded-Host when this is unset,
  // which is attacker-controlled — a `POST /forgot-password` with a
  // spoofed header would otherwise deliver a reset link pointing at
  // the attacker's domain. The route handler also defends against
  // this, but failing at startup makes the misconfiguration obvious
  // in the deploy log instead of silent until someone tries to reset.
  if (process.env.NODE_ENV === "production" && !process.env.APP_BASE_URL) {
    console.error(
      "[api-server] APP_BASE_URL must be set when NODE_ENV=production. " +
        "This is the public origin used in password-reset emails; " +
        "falling back to request headers would let an attacker control " +
        "the URL embedded in a victim's reset email."
    );
    process.exit(1);
  }

  // Ensure a super_user exists for first login. Idempotent — runs every
  // boot but only writes when the table is empty of super_users. A failure
  // here is logged but does NOT prevent the server from starting; the
  // operator can recover by setting the bootstrap env vars and restarting.
  try {
    await bootstrapSuperUser();
  } catch (err) {
    console.error("[api-server] bootstrap failed:", safeErrorMessage(err));
    void recordAppError({
      source: "startup",
      operation: "bootstrap-super-user",
      error: err
    });
  }

  // Demo accounts for the pre-filled login (DEMO_LOGIN_ACCOUNTS). Same
  // failure posture as the super_user bootstrap: log and keep booting.
  try {
    await bootstrapDemoAccounts();
  } catch (err) {
    console.error(
      "[api-server] demo-account bootstrap failed:",
      safeErrorMessage(err)
    );
    void recordAppError({
      source: "startup",
      operation: "bootstrap-demo-accounts",
      error: err
    });
  }

  const app = createApp();
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[api-server] listening on http://0.0.0.0:${PORT}`);
  });

  // Compliance assistant: load or build its index now, not on the first question.
  warmComplianceIndex();

  // Optional in-process worker mode (TRUENOTE_EMBED_WORKER=1) lets a single
  // Railway container serve both HTTP traffic and pg-boss background jobs.
  let stopEmbeddedWorker: (() => Promise<void>) | null = null;
  if (process.env.TRUENOTE_EMBED_WORKER === "1") {
    console.log("[api-server] starting embedded background workers");
    await startIngestionWorker();
    const stopEvaluationReconciler = await startEvaluationWorker();
    await startEvidenceWorker();
    const stopHeartbeat = startWorkerHeartbeat();
    const stopSecurityMonitor = startSecurityMonitor();
    console.log("[api-server] embedded worker ready");
    stopEmbeddedWorker = async () => {
      stopHeartbeat();
      stopSecurityMonitor();
      stopEvaluationReconciler();
      await stopBoss();
    };
  }

  // Hourly hygiene: drop expired session rows AND expired password-
  // reset tokens. Both tables grow unbounded otherwise (their queries
  // filter expired rows but the rows themselves stick around). The
  // interval is unref'd so it doesn't keep the process alive during
  // shutdown. Both sweeps are independent — a failure in one logs a
  // warning but doesn't block the other.
  const PURGE_INTERVAL_MS = 60 * 60 * 1000;
  const purgeTimer = setInterval(() => {
    purgeExpiredSessions()
      .then((n) => {
        if (n > 0) console.log(`[auth] purged ${n} expired sessions`);
      })
      .catch((err: unknown) => {
        console.warn(
          "[auth] purgeExpiredSessions failed:",
          safeErrorMessage(err)
        );
        void recordAppError({
          severity: "warning",
          source: "maintenance",
          operation: "purge-expired-sessions",
          error: err
        });
      });
    purgeExpiredResetTokens()
      .then((n) => {
        if (n > 0) console.log(`[auth] purged ${n} expired reset tokens`);
      })
      .catch((err: unknown) => {
        console.warn(
          "[auth] purgeExpiredResetTokens failed:",
          safeErrorMessage(err)
        );
        void recordAppError({
          severity: "warning",
          source: "maintenance",
          operation: "purge-expired-reset-tokens",
          error: err
        });
      });
  }, PURGE_INTERVAL_MS);
  purgeTimer.unref();

  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[api-server] received ${signal}, draining…`);
    clearInterval(purgeTimer);
    // Force-exit if graceful draining stalls.
    setTimeout(() => process.exit(1), stopEmbeddedWorker ? 35_000 : 10_000).unref();
    server.close(() => {
      Promise.resolve(stopEmbeddedWorker?.())
        .catch((err: unknown) => {
          console.warn(
            "[api-server] embedded worker drain failed:",
            safeErrorMessage(err)
          );
        })
        .then(() => closePool())
        .finally(() => process.exit(0));
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("[api-server] fatal:", safeErrorMessage(err));
  void Promise.race([
    recordAppError({
      severity: "fatal",
      source: "startup",
      operation: "api-server-main",
      error: err
    }),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 1_000))
  ]).finally(() => process.exit(1));
});
