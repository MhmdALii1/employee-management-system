// One small promise-based wrapper around sqlite3.
// The app (through app/lib/db.server.ts) and the setup and seed scripts all use it.
import fs from "node:fs";
import path from "node:path";
import sqlite3 from "sqlite3";

// Set DATABASE_FILE to use another file. Relative paths start from the project folder.
export const DATABASE_FILE = path.resolve(process.env.DATABASE_FILE ?? "data/app.db");

export function connect(file = DATABASE_FILE) {
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const handle = new sqlite3.Database(file);
  // Run statements one after another, and check every employee_id that is written.
  handle.serialize();
  handle.run("PRAGMA foreign_keys = ON");

  const query = (method, sql, params = []) =>
    new Promise((resolve, reject) => {
      handle[method](sql, params, function (err, result) {
        if (err) return reject(err);
        // For run(), sqlite3 puts the new row id and the change count on `this`.
        resolve(method === "run" ? { lastId: this.lastID, changes: this.changes } : result);
      });
    });

  return {
    all: (sql, params) => query("all", sql, params),
    get: (sql, params) => query("get", sql, params),
    run: (sql, params) => query("run", sql, params),
    exec: (sql) => new Promise((resolve, reject) => handle.exec(sql, (err) => (err ? reject(err) : resolve()))),
    close: () => new Promise((resolve, reject) => handle.close((err) => (err ? reject(err) : resolve()))),
  };
}
