-- Tables for the Employee Management System.
-- `npm run db:setup` runs this file. It removes the old tables and their rows.

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS timesheets;
DROP TABLE IF EXISTS employees;

CREATE TABLE employees (
  id             INTEGER PRIMARY KEY,
  full_name      TEXT    NOT NULL,
  email          TEXT    NOT NULL UNIQUE,
  phone_number   TEXT    NOT NULL,
  date_of_birth  TEXT,                -- YYYY-MM-DD
  department     TEXT    NOT NULL,
  job_title      TEXT    NOT NULL,
  salary         INTEGER NOT NULL CHECK (salary >= 0),
  start_date     TEXT    NOT NULL,    -- YYYY-MM-DD
  end_date       TEXT,                -- YYYY-MM-DD, empty while still employed
  photo          TEXT,                -- /uploads/<file name>, or empty
  documents_path TEXT
);

CREATE TABLE timesheets (
  id          INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES employees (id) ON DELETE CASCADE,
  start_time  TEXT    NOT NULL,       -- YYYY-MM-DDTHH:mm
  end_time    TEXT    NOT NULL,       -- YYYY-MM-DDTHH:mm
  summary     TEXT,
  project     TEXT,
  CHECK (end_time > start_time),
  UNIQUE (employee_id, start_time, end_time)
);

CREATE INDEX timesheets_employee_idx ON timesheets (employee_id);
