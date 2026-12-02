const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { StudyStorage } = require("../desktop/storage.cjs");
const Core = require("../web/learning-core.js");

function fixture(t) {
  const parent = path.join(__dirname, "..", ".preview", "storage-tests");
  fs.mkdirSync(parent, { recursive: true });
  const directory = fs.mkdtempSync(path.join(parent, "case-"));
  let storage = new StudyStorage(directory);
  t.after(() => storage.close());
  return { get storage() { return storage; }, reopen() { storage.close(); storage = new StudyStorage(directory); return storage; }, directory };
}

test("a clean database has no sample records and round-trips Unicode and SQL text", (t) => {
  const f = fixture(t);
  assert.equal(f.storage.load(), null);
  const state = Core.emptyState();
  state.courses.push({ id: "course-1", name: "Belajar 日本語", goal: "'); DROP TABLE app_state; --", color: "green", createdAt: Date.now() });
  state.scene = "night";
  state.preferences.focus = 40;
  f.storage.save(state);
  assert.deepEqual(f.reopen().load(), state);
});

test("a running timer survives closing and reopening the database", (t) => {
  const f = fixture(t), state = Core.emptyState(), now = Date.now();
  state.timer = { id: "timer-1", mode: "focus", minutes: 25, remaining: 1500, running: true, deadline: now + 1500000, startedAt: now, title: "Sesi fokus", courseName: "", topicId: null, planId: null, reviewId: null };
  f.storage.save(state);
  assert.deepEqual(f.reopen().load().timer, state.timer);
});

test("deletions and imported settings replace the snapshot without resurrecting records", (t) => {
  const f = fixture(t), state = Core.emptyState();
  state.courses.push({ id: "course-1", name: "Matematika", goal: "", color: "blue", createdAt: Date.now() });
  f.storage.save(state);
  state.courses = [];
  state.preferences.goal = 90;
  state.scene = "sunset";
  f.storage.save(state);
  assert.deepEqual(f.reopen().load(), state);
});

test("invalid writes cannot replace valid data", (t) => {
  const f = fixture(t), state = Core.emptyState();
  f.storage.save(state);
  const invalid = structuredClone(state);
  invalid.preferences.focus = 0;
  assert.throws(() => f.storage.save(invalid));
  assert.deepEqual(f.reopen().load(), state);
});

test("SQLite failures roll back the entire write including its previous snapshot", (t) => {
  const f = fixture(t), state = Core.emptyState();
  f.storage.save(state);
  f.storage.database.exec("CREATE TRIGGER reject_update BEFORE UPDATE ON app_state WHEN NEW.id = 1 BEGIN SELECT RAISE(ABORT, 'disk write test'); END;");
  const changed = { ...state, scene: "night" };
  assert.throws(() => f.storage.save(changed), /disk write test/);
  assert.deepEqual(f.storage.load(), state);
  assert.equal(f.storage.database.prepare("SELECT COUNT(*) AS count FROM app_state WHERE id = 2").get().count, 0);
});

test("an unreadable existing database is preserved rather than reset", (t) => {
  const f = fixture(t), state = Core.emptyState();
  f.storage.save(state);
  f.storage.database.prepare("UPDATE app_state SET payload = ? WHERE id = 1").run('{"version":999}');
  assert.throws(() => new StudyStorage(f.directory), /Versi/);
  assert.equal(f.storage.database.prepare("SELECT payload FROM app_state WHERE id = 1").get().payload, '{"version":999}');
});
