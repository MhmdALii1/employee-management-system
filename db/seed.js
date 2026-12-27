// Fills the database with sample employees and timesheets.
// Run `npm run db:setup` first. Running the seed again replaces the sample rows.
import { connect, DATABASE_FILE } from "./client.js";

// Fictional people. Emails use example.com, which is reserved for examples.
const people = [
  ["Lina Haddad", "Engineering", "Frontend Developer", 4200, "1994-03-12", "2022-02-01"],
  ["Omar Saleh", "Engineering", "Backend Developer", 4500, "1991-11-04", "2021-06-14"],
  ["Sara Mansour", "Human Resources", "HR Specialist", 3600, "1989-07-23", "2020-09-01"],
  ["Karim Nassar", "Finance", "Accountant", 3900, "1986-01-30", "2019-04-08"],
  ["Maya Khoury", "Marketing", "Content Manager", 3800, "1996-05-17", "2023-01-09"],
  ["Hadi Fares", "IT Support", "Support Technician", 3200, "1999-09-02", "2024-03-18"],
  ["Nour Aziz", "Sales", "Account Executive", 4100, "1993-12-08", "2021-10-25"],
  ["Rami Daher", "Operations", "Office Manager", 3500, "1984-08-19", "2018-05-02"],
];

const employees = people.map(([full_name, department, job_title, salary, date_of_birth, start_date], i) => ({
  full_name,
  email: `${full_name.toLowerCase().replace(" ", ".")}@example.com`,
  phone_number: `555-01${10 + i}`, // 555-0100 to 555-0199 are numbers kept for fiction
  date_of_birth,
  department,
  job_title,
  salary,
  start_date,
}));

// [employee number, from, to, project, summary]. Each one is a normal shift on one day.
const shifts = [
  [1, "08:30", "17:00", "Customer Portal", "Built the new profile settings screen"],
  [2, "09:00", "17:30", "Customer Portal", "Added the API for saved addresses"],
  [3, "08:00", "16:00", "Hiring", "Screened applicants and planned interviews"],
  [4, "09:00", "17:00", "Month-end Close", "Checked invoices and prepared the report"],
  [5, "10:00", "18:00", "Spring Campaign", "Wrote posts and the email newsletter"],
  [6, "07:30", "15:30", "Laptop Refresh", "Set up new laptops for the sales team"],
  [7, "09:30", "17:30", "Key Accounts", "Called clients about contract renewals"],
  [8, "08:00", "16:30", "Office Move", "Planned desks and moving dates"],
  [1, "09:00", "17:00", "Customer Portal", "Fixed layout issues on small screens"],
  [2, "08:30", "16:30", "Internal Tools", "Reviewed pull requests and wrote tests"],
];

// Weekdays before today, newest first, so the calendar always has current data.
function lastWorkdays(count) {
  const days = [];
  const day = new Date();
  while (days.length < count) {
    day.setDate(day.getDate() - 1);
    const weekday = day.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(day.toLocaleDateString("sv-SE"));
  }
  return days;
}

const days = lastWorkdays(shifts.length);

async function insert(conn, table, row) {
  const columns = Object.keys(row);
  const sql = `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`;
  const { lastId } = await conn.run(sql, Object.values(row));
  return lastId;
}

const conn = connect();
try {
  await conn.exec("BEGIN");
  await conn.exec("DELETE FROM timesheets; DELETE FROM employees;");

  const ids = [];
  for (const employee of employees) ids.push(await insert(conn, "employees", employee));

  for (const [i, [employee, from, to, project, summary]] of shifts.entries()) {
    await insert(conn, "timesheets", {
      employee_id: ids[employee - 1],
      start_time: `${days[i]}T${from}`,
      end_time: `${days[i]}T${to}`,
      project,
      summary,
    });
  }

  await conn.exec("COMMIT");
  console.log(`Added ${employees.length} employees and ${shifts.length} timesheets to ${DATABASE_FILE}`);
} catch (error) {
  await conn.exec("ROLLBACK");
  throw error;
} finally {
  await conn.close();
}
