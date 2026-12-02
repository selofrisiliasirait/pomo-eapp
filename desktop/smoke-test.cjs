"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function runSmokeTest(window, storage, runtimeErrors) {
  const checks = [];
  const evaluate = (code) => window.webContents.executeJavaScript(code, true);
  const check = async (code, description) => { assert.ok(await evaluate(code), description); checks.push(description); };
  const waitFor = async (code) => {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      if (await evaluate(code)) return;
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    throw new Error("Timeout: " + code);
  };
  const click = async (selector) => {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    await new Promise((resolve) => setTimeout(resolve, 30));
  };
  const fill = (id, values) => evaluate(`(() => { const f = document.getElementById(${JSON.stringify(id)}); for (const [key,value] of Object.entries(${JSON.stringify(values)})) { const field = f.elements.namedItem(key); if (typeof value === 'boolean') field.checked = value; else field.value = value; } f.requestSubmit(); })()`);
  const reload = async () => {
    const loaded = new Promise((resolve) => window.webContents.once("did-finish-load", resolve));
    window.webContents.reload(); await loaded;
    await waitFor("!!window.PomoLearning && !!window.PomoApp");
  };
  const phase = process.env.POMO_SMOKE_PHASE || "write";
  await waitFor("!!window.PomoLearning && !!window.PomoApp");
  await check("!!window.pomoDesktop && PomoStore.persistent && PomoStore.dbStatus.info.engine === 'sqlite'", "Desktop starts offline with native persistent storage");
  await check("typeof require === 'undefined' && typeof process === 'undefined' && !window.eel", "Renderer is isolated and does not require Python or Eel");
  await check("!PomoStore.warning && !document.getElementById('data-mode-label').textContent.includes('MySQL')", "Desktop storage status is accurate");

  if (phase === "write") {
    await check("PomoStore.state.courses.length === 0 && PomoStore.state.sessions.length === 0", "New users start without sample data");
    await click('.navigation a[href="#materi"]');
    await click('#materials-page header [data-action="course-add"]');
    await fill("course-form", { name: "Basis Data Portable", goal: "Belajar tanpa instalasi", color: "green" });
    await check("PomoStore.state.courses.length === 1", "Course form writes to SQLite");
    const courseId = await evaluate("PomoStore.state.courses[0].id");
    await click('#materials-page header [data-action="topic-add"]');
    await fill("topic-form", { courseId, title: "SQL <dasar>", estimate: 2, priority: "high", notes: "<img src=x onerror=alert(1)> tersimpan sebagai teks", outcome: "Menulis SELECT", deadline: "" });
    await check("PomoStore.state.topics.length === 1 && !document.querySelector('img[src=x]')", "Topic form saves content safely");
    await click('.sidebar .settings-trigger');
    await fill("settings-form", { "focus-duration": 1, "short-duration": 1, "long-duration": 2 });
    await click('.navigation a[href="#rencana"]');
    await evaluate("document.getElementById('plan-budget').value = '5'");
    await click('#planner-page [data-action="plan-generate"]');
    await check("PomoStore.state.plans.length === 2", "Planner builds study sessions");
    await click('[data-action="plan-start"]');
    await waitFor("PomoStore.state.timer.running");
    await check("PomoStore.state.timer.minutes === 1 && !!PomoStore.state.timer.planId", "Plan starts a linked focus timer");
    await reload();
    await check("PomoStore.state.timer.running && PomoStore.state.topics.length === 1", "Running timer and material survive a reload");
    // Advance just this timer, leaving the machine clock untouched.
    await evaluate("PomoStore.update(s => { s.timer.deadline = Date.now() - 1; s.timer.startedAt = Date.now() - 60001; })");
    await waitFor("PomoStore.state.sessions.length === 1 && document.getElementById('checkpoint-dialog').open");
    await fill("checkpoint-form", { summary: "Query menggunakan parameter agar data aman.", rating: "understood", completeTopic: true });
    await check("PomoStore.state.checkpoints[0].submitted && PomoStore.state.reviews.length === 1", "Completing focus saves a checkpoint and schedules a review");

    const backupFile = path.join(path.dirname(process.env.POMO_SMOKE_REPORT), "pomo-export.json");
    const downloaded = new Promise((resolve, reject) => {
      window.webContents.session.once("will-download", (_event, item) => {
        item.setSavePath(backupFile);
        item.once("done", (_done, status) => status === "completed" ? resolve() : reject(new Error(status)));
      });
    });
    await click("#data-button"); await click("#export-data"); await downloaded;
    const backup = JSON.parse(fs.readFileSync(backupFile, "utf8"));
    assert.equal(backup.data.sessions.length, 1); checks.push("Backup button exports a real JSON file");
    await evaluate(`(() => { const input = document.getElementById('import-file'); const files = new DataTransfer(); files.items.add(new File([${JSON.stringify(JSON.stringify(backup))}], 'pomo-export.json', {type:'application/json'})); input.files = files.files; input.dispatchEvent(new Event('change')); })()`);
    await waitFor("!document.getElementById('import-apply').hidden");
    await click("#import-apply"); await waitFor("document.getElementById('confirm-dialog').open"); await click("#confirm-accept");
    await check("PomoStore.state.sessions.length === 1 && !PomoStore.state.timer.running", "Backup import restores study records");
    await click('.navigation a[href="#materi"]');
    await click('[data-action="course-delete"]'); await waitFor("document.getElementById('confirm-dialog').open"); await click("#confirm-accept");
    await check("PomoStore.state.courses.length === 0 && PomoStore.state.topics.length === 0 && PomoStore.state.sessions.length === 1", "Deleting course retains completed study history");
    await evaluate("PomoStore.update(s => { s.scene='night'; s.preferences.goal=90; })");
    await click('.navigation a[href="#ringkasan"]');
    await click("#start-button"); await waitFor("PomoStore.state.timer.running");
    await check("PomoStore.persistent && !PomoStore.warning", "All edits reach persistent storage before closing");
  } else {
    await check("PomoStore.state.sessions.length === 1 && PomoStore.state.checkpoints[0].submitted", "Study history survives process restart");
    await check("PomoStore.state.courses.length === 0 && PomoStore.state.topics.length === 0", "Deleted records remain deleted after restart");
    await check("PomoStore.state.scene === 'night' && PomoStore.state.preferences.goal === 90", "Settings survive process restart");
    await check("PomoStore.state.timer.running && !!PomoStore.state.timer.startedAt", "Active timer survives process restart");
    await evaluate("PomoStore.update(s => { s.timer.running=false; s.timer.deadline=null; })");
  }
  assert.equal(storage.load().sessions.length, 1);
  checks.push("Persisted SQLite snapshot matches the displayed study history");
  await check("document.getElementById('goal-total').textContent === '90' && document.getElementById('focus-studio').dataset.scene === 'night' && document.getElementById('today-total').textContent.trim().startsWith('1')", "Rendered dashboard reflects saved totals, settings, and scene");
  // Hidden windows may still have their initial compositor frame. Wake the capturer
  // and repaint before taking the image used for visual review.
  await window.webContents.capturePage(undefined, { stayHidden: true, stayAwake: true });
  window.webContents.invalidate();
  await new Promise((resolve) => setTimeout(resolve, 300));
  const image = await window.webContents.capturePage(undefined, { stayHidden: true, stayAwake: true });
  const screenshot = process.env.POMO_SMOKE_REPORT.replace(/\.json$/, ".png");
  fs.writeFileSync(screenshot, image.toPNG());
  assert.deepEqual(runtimeErrors, [], "No renderer or preload errors");
  checks.push("No renderer or preload errors");
  fs.writeFileSync(process.env.POMO_SMOKE_REPORT, JSON.stringify({ ok: true, phase, checks, screenshot, versions: process.versions, packaged: require("electron").app.isPackaged }, null, 2));
}

module.exports = { runSmokeTest };
