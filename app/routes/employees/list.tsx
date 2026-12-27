import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import type { Route } from "./+types/list";

const PAGE_SIZE = 4;

// Columns the table can be sorted by, with their header text.
const COLUMNS = {
  full_name: "Full Name",
  email: "Email",
  phone_number: "Phone",
  department: "Department",
  job_title: "Job Title",
} as const;
type Column = keyof typeof COLUMNS;

const isColumn = (value: string | null): value is Column => value !== null && value in COLUMNS;

type EmployeeRow = { id: number } & Record<Column, string>;

// Search, sorting and paging all happen in SQL, so only one page of rows is loaded.
export async function loader({ request }: Route.LoaderArgs) {
  const query = new URL(request.url).searchParams;
  const search = query.get("search")?.trim() ?? "";
  const sortBy: Column = isColumn(query.get("sortBy")) ? (query.get("sortBy") as Column) : "full_name";
  const sortOrder = query.get("sortOrder") === "desc" ? "desc" : "asc";
  const page = Math.max(1, Number.parseInt(query.get("page") ?? "1", 10) || 1);

  const columns = Object.keys(COLUMNS) as Column[];
  const where = search ? `WHERE ${columns.map((c) => `${c} LIKE ?`).join(" OR ")}` : "";
  const params = search ? columns.map(() => `%${search}%`) : [];

  const db = database();
  const counted = await db.get<{ total: number }>(`SELECT COUNT(*) AS total FROM employees ${where}`, params);
  const employees = await db.all<EmployeeRow>(
    `SELECT id, ${columns.join(", ")} FROM employees ${where}
     ORDER BY ${sortBy} COLLATE NOCASE ${sortOrder}, id
     LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  return { employees, total: counted?.total ?? 0, page, sortBy, sortOrder };
}

export default function EmployeeListPage({ loaderData }: Route.ComponentProps) {
  const { employees, total, page, sortBy, sortOrder } = loaderData;
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const show = (changes: Record<string, string>) =>
    setSearchParams({ search, sortBy, sortOrder, page: String(page), ...changes });

  const sortArrow = (column: Column) => (sortBy === column ? (sortOrder === "asc" ? "↑" : "↓") : "");
  const toggleSort = (column: Column) =>
    show({ sortBy: column, sortOrder: sortBy === column && sortOrder === "asc" ? "desc" : "asc", page: "1" });

  return (
    <div>
      <NavBar links={[["/employees/new", "New Employee"], ["/timesheets", "Timesheets"]]} />
      <div className="page-container">
        <h1>Employee List</h1>

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search by name, email, phone, department, job title"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSearchParams({ search: e.target.value, page: "1" });
            }}
          />
        </div>

        <div className="table-container">
          <table className="employee-table">
            <thead>
              <tr>
                {(Object.entries(COLUMNS) as [Column, string][]).map(([column, title]) => (
                  <th key={column} onClick={() => toggleSort(column)}>
                    {title} {sortArrow(column)}
                  </th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((person) => (
                <tr key={person.id}>
                  <td>{person.full_name}</td>
                  <td>{person.email}</td>
                  <td>{person.phone_number}</td>
                  <td>{person.department}</td>
                  <td>{person.job_title}</td>
                  <td>
                    <Link to={`/employees/${person.id}`} className="view-link">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <button onClick={() => show({ page: String(page - 1) })} disabled={page <= 1} className="pagination-button">
            Prev
          </button>
          <button
            onClick={() => show({ page: String(page + 1) })}
            disabled={page >= totalPages}
            className="pagination-button"
          >
            Next
          </button>
        </div>
        <span style={{ display: "block", textAlign: "center", width: "100%" }}>
          Page {page} of {totalPages}
        </span>
      </div>
    </div>
  );
}
