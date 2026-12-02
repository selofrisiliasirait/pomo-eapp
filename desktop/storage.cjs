"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const Core = require("../web/learning-core.js");

// A complete snapshot retains running timers and deletions as well as study records.
// Both snapshots are committed together, so a failed write leaves the old data intact.
class StudyStorage {
  constructor(directory) {
    fs.mkdirSync(directory, { recursive: true });
    this.filename = path.join(directory, "pomo.sqlite");
    this.database = new DatabaseSync(this.filename);
    try {
      this.database.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = FULL;
        PRAGMA busy_timeout = 5000;
        CREATE TABLE IF NOT EXISTS app_state (
          id INTEGER PRIMARY KEY CHECK (id IN (1, 2)),
          payload TEXT NOT NULL CHECK (json_valid(payload)),
          updated_at INTEGER NOT NULL
        );
      `);
      // Validate existing data before opening the UI. Never overwrite unreadable data.
      this.load();
    } catch (error) {
      this.database.close();
      throw error;
    }
  }

  load() {
    const row = this.database.prepare("SELECT payload FROM app_state WHERE id = 1").get();
    return row ? Core.validateState(JSON.parse(row.payload)) : null;
  }

  save(raw) {
    const state = Core.validateState(raw);
    const payload = JSON.stringify(state);
    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.database.exec(`
        INSERT INTO app_state (id, payload, updated_at)
        SELECT 2, payload, updated_at FROM app_state WHERE id = 1
        ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at;
      `);
      this.database.prepare(`
        INSERT INTO app_state (id, payload, updated_at) VALUES (1, ?, ?)
        ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at
      `).run(payload, state.updatedAt);
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
    return true;
  }

  close() {
    this.database.close();
  }
}

module.exports = { StudyStorage };
