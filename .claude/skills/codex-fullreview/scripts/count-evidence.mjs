#!/usr/bin/env node
// Counts the Manager's sub-reviewer evidence in Codex session files. Node only, no dependencies.
//
//   node count-evidence.mjs <threadId> <sessions root> <brief marker | --no-brief> <absolute Manager skill path>
//
// --no-brief stands in for an empty marker: Windows PowerShell 5.1 drops an empty "" argument.
//
// Prints one summary object, one line per spawn call (task, fork_turns, model, effort) and one
// line per skill-read candidate. Exit 2 when the Manager's session file is missing.
import fs from "node:fs";
import path from "node:path";

const [sid, root, rawMarker, managerSkill] = process.argv.slice(2);
if (!sid || !root) throw new Error("Usage: node count-evidence.mjs <threadId> <sessions root> <brief marker> <Manager skill path>");
if (!managerSkill) throw new Error("Pass the absolute Manager skill path from the manifest");
const marker = rawMarker === "--no-brief" ? "" : (rawMarker ?? "").trim();

const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/^rollout-.*\.jsonl$/.test(e.name)) files.push(p);
  }
};
walk(root);

const own = files.find((f) => f.endsWith(`-${sid}.jsonl`));
if (!own) {
  console.log("session file missing: spawn count and skill load unverified");
  process.exitCode = 2;
} else {
  const recs = fs.readFileSync(own, "utf8").split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
  const calls = recs.filter((j) => j.payload?.type === "function_call" && j.payload.name === "spawn_agent").map((j) => parse(j.payload.arguments));
  const toolText = (j) => j.payload?.type === "custom_tool_call" && j.payload.name === "exec" ? String(j.payload.input ?? "") : j.payload?.type === "function_call" ? String(j.payload.arguments ?? "") : "";
  const normalize = (value) => value.replace(/[\\/]+/g, "/");
  const chosenPath = normalize(managerSkill);
  const skillReads = recs.filter((j) => normalize(toolText(j)).includes(chosenPath)).map((j) => j.payload);
  const outputs = new Map(recs.filter((j) => ["function_call_output", "custom_tool_call_output"].includes(j.payload?.type)).map((j) => [j.payload.call_id, j.payload]));
  const injected = recs.filter((j) => j.payload?.type === "message" && j.payload.role === "user" && JSON.stringify(j.payload.content).includes("<name>impartial-review</name>")).length;
  const stamp = path.basename(own).slice(8, 27);
  const firstLine = (f) => {
    const fd = fs.openSync(f, "r"), b = Buffer.alloc(65536), parts = [];
    try {
      for (let n; (n = fs.readSync(fd, b, 0, b.length, null)) > 0;) {
        const i = b.subarray(0, n).indexOf(10);
        parts.push(Buffer.from(b.subarray(0, i < 0 ? n : i)));
        if (i >= 0) break;
      }
    } finally { fs.closeSync(fd); }
    return Buffer.concat(parts).toString("utf8");
  };
  const children = files.filter((f) => f !== own && path.basename(f).slice(8, 27) >= stamp && firstLine(f).includes(`"thread_spawn":{"parent_thread_id":"${sid}"`));
  const briefed = marker ? children.filter((f) => fs.readFileSync(f, "utf8").includes(marker)).length : null;
  console.log({ session: own, spawnCalls: calls.length, malformedSpawnArgs: calls.filter((a) => !a).length, spawnedChildren: children.length, failedSpawns: calls.length - children.length, briefedChildren: briefed, skillReads: skillReads.length, skillInjected: injected });
  for (const a of calls) console.log(a ? [a.task_name, a.fork_turns, a.model, a.reasoning_effort].join(" ") : "malformed spawn arguments: settings unverified");
  for (const call of skillReads) console.log("skill read candidate:", call.call_id, outputs.has(call.call_id) ? "paired result" : "result missing");
}
