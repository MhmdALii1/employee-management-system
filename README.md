# Employee Management System

A web app for HR staff to manage a company's employees and their timesheets.

## Features

- **Employees:** create and edit employees with personal and job details, a photo and an ID document path.
- **Validation:** required fields, email format, a minimum age of 18 and a minimum salary of 3000, with errors shown on the page.
- **Photos:** upload a JPEG, PNG, WebP or GIF up to 2 MB. Editing without choosing a new photo keeps the current one.
- **Employee list:** search, sort by any column and page through results.
- **Timesheets:** create and edit timesheets for an employee, with start and end times checked.
- **Timesheet views:** a table with search and an employee filter, or a calendar with day, week and month views.

## Tech stack

- React and TypeScript
- React Router (framework mode, server rendering)
- SQLite
- Schedule-X for the calendar

## Run it

You need Node.js 20.19 or later.

```bash
npm install
npm run db:setup   # creates the SQLite database and its tables
npm run db:seed    # adds sample employees and recent timesheets
npm run dev        # development server at http://localhost:5173
```

For a production build:

```bash
npm run build
npm run start      # serves the build at http://localhost:3000
```

`npm run db:setup` deletes and recreates all tables, so run it only when you want a fresh database.

The database (`data/app.db`) and uploaded photos (`data/uploads/`) stay on your machine and are not committed to Git.
To use other locations, set `DATABASE_FILE` or `UPLOADS_DIR`.

## Project layout

| Path | Contents |
|---|---|
| `app/routes.ts` | The list of pages and their URLs |
| `app/routes/employees/` | Employee list, new employee and edit employee pages |
| `app/routes/timesheets/` | Timesheet list and calendar, new timesheet and edit timesheet pages |
| `app/routes/uploads.ts` | Serves uploaded photos |
| `app/components/` | Navigation bar and form parts shared by the pages |
| `app/lib/` | Database access, form reading, validation rules and photo uploads |
| `db/` | Database connection, table schema, setup and sample data scripts |

## License

[MIT](LICENSE.md)
