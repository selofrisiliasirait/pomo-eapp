"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const root = path.resolve(__dirname, "..");

async function main() {
  const output = path.join(root, ".preview", "desktop-" + Date.now());
  fs.mkdirSync(output, { recursive: true });
  let executable = require("electron");
  let args = [root];
  if (process.argv[2]) {
    const isolated = path.join(output, "exe-only");
    fs.mkdirSync(isolated);
    executable = path.join(isolated, "Pomo.exe");
    fs.copyFileSync(path.resolve(root, process.argv[2]), executable);
    args = [];
    console.log("Testing a folder containing only Pomo.exe: " + isolated);
  }
  for (const phase of ["write", "read"]) {
    const report = path.join(output, phase + ".json");
    const env = { ...process.env, POMO_DATA_DIR: path.join(output, "user-data"), POMO_SMOKE_TEST: "1", POMO_SMOKE_PHASE: phase, POMO_SMOKE_REPORT: report };
    delete env.ELECTRON_RUN_AS_NODE;
    // The application must not depend on Python, Node, XAMPP, or any development tools in PATH.
    env.PATH = path.join(process.env.SystemRoot || "C:\\Windows", "System32");
    const child = spawn(executable, args, { cwd: path.dirname(executable), env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let log = "", launchError;
    child.stdout.on("data", (chunk) => { log += chunk; });
    child.stderr.on("data", (chunk) => { log += chunk; });
    child.on("error", (error) => { launchError = error; });
    child.on("exit", (code) => {
      if (!fs.existsSync(report) && (args.length || code !== 0)) launchError = new Error("Application exited before reporting (" + code + ").\n" + log);
    });
    const exited = new Promise((resolve) => { child.once("exit", resolve); child.once("error", resolve); });
    const deadline = Date.now() + 90000;
    while (!fs.existsSync(report) && !launchError && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 200));
    if (launchError) throw launchError;
    if (!fs.existsSync(report)) { child.kill(); throw new Error("Smoke test timed out.\n" + log); }
    const result = JSON.parse(fs.readFileSync(report, "utf8"));
    if (!result.ok) { child.kill(); throw new Error(result.error + "\n" + log); }
    await exited;
    for (const check of result.checks) console.log("PASS " + check);
    console.log("Report: " + report);
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
