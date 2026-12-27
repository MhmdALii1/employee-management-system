import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  createViewDay,
  createViewMonthAgenda,
  createViewMonthGrid,
  createViewWeek,
} from "@schedule-x/calendar";
import { createEventsServicePlugin } from "@schedule-x/events-service";
import { ScheduleXCalendar, useCalendarApp } from "@schedule-x/react";
import { format } from "date-fns";
import "@schedule-x/theme-default/dist/index.css";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import type { Route } from "./+types/list";

type Shift = {
  id: number;
  employee_id: number;
  full_name: string;
  start_time: string;
  end_time: string;
  summary: string | null;
  project: string | null;
  seconds: number;
};

export async function loader() {
  const shifts = await database().all<Shift>(
    `SELECT t.id, t.employee_id, e.full_name, t.start_time, t.end_time, t.summary, t.project,
            unixepoch(t.end_time) - unixepoch(t.start_time) AS seconds
     FROM timesheets AS t
     INNER JOIN employees AS e ON e.id = t.employee_id
     ORDER BY t.start_time DESC`
  );
  return { shifts };
}

const calendarTime = (value: string) => format(new Date(value), "yyyy-MM-dd HH:mm");

export default function TimesheetListPage({ loaderData }: Route.ComponentProps) {
  const { shifts } = loaderData;
  const [search, setSearch] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [view, setView] = useState<"table" | "calendar">("table");

  const [eventsService] = useState(createEventsServicePlugin);
  const calendar = useCalendarApp({
    views: [createViewDay(), createViewWeek(), createViewMonthGrid(), createViewMonthAgenda()],
    events: shifts.map((shift) => ({
      id: String(shift.id),
      title: shift.project ?? "",
      start: calendarTime(shift.start_time),
      end: calendarTime(shift.end_time),
    })),
    plugins: [eventsService],
  });

  // Each employee once, for the filter list.
  const people = useMemo(
    () => [...new Map(shifts.map((s) => [s.employee_id, s.full_name])).entries()],
    [shifts]
  );

  const term = search.toLowerCase();
  const visible = shifts.filter(
    (s) =>
      (!employeeId || s.employee_id === Number(employeeId)) &&
      [s.full_name, s.project ?? "", s.start_time, s.end_time].some((text) => text.toLowerCase().includes(term))
  );

  return (
    <div>
      <NavBar links={[["/timesheets/new", "New Timesheet"], ["/employees", "Employees"]]} />

      <div className="page-container">
        {view === "table" && (
          <div className="filters">
            <div className="search-bar-timesheet">
              <input
                type="text"
                placeholder="Search by employee name or project"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <label htmlFor="employee-filter">Filter by Name</label>
            <select
              id="employee-filter"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="employee-filter-select"
            >
              <option value="">All Employees</option>
              {people.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="view-toggle-buttons">
          <button onClick={() => setView("table")} className={view === "table" ? "active" : ""}>
            Table View
          </button>
          <button onClick={() => setView("calendar")} className={view === "calendar" ? "active" : ""}>
            Calendar View
          </button>
        </div>

        {view === "table" ? (
          <div className="timesheet-table-container">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Start Time</th>
                  <th>End Time</th>
                  <th>Summary</th>
                  <th>Project</th>
                  <th>Total Hours</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.id}>
                    <td>{s.full_name}</td>
                    <td>{s.start_time}</td>
                    <td>{s.end_time}</td>
                    <td>{s.summary || "N/A"}</td>
                    <td>{s.project || "N/A"}</td>
                    <td>{(s.seconds / 3600).toFixed(2)} hrs</td>
                    <td>
                      <Link to={`/timesheets/${s.id}`}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="calendar-view-container">
            <ScheduleXCalendar calendarApp={calendar} />
          </div>
        )}
      </div>
    </div>
  );
}
