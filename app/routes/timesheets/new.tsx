import { useState, type CSSProperties } from "react";
import { Form, redirect } from "react-router";
import { Field, SubmitButton } from "~/components/Field";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import { checkShift, formError, readTimesheet } from "~/lib/forms.server";
import type { Route } from "./+types/new";

export async function loader() {
  const employees = await database().all<{ id: number; full_name: string }>(
    "SELECT id, full_name FROM employees ORDER BY full_name COLLATE NOCASE"
  );
  return { employees };
}

export async function action({ request }: Route.ActionArgs) {
  const sheet = readTimesheet(await request.formData());

  const problem = checkShift(sheet.start_time, sheet.end_time);
  if (problem) return formError(problem);
  if (Object.values(sheet).some((value) => value === null)) return formError("All fields are required.");

  await database().run(
    "INSERT INTO timesheets (employee_id, start_time, end_time, summary, project) VALUES (?, ?, ?, ?, ?)",
    [sheet.employee_id, sheet.start_time, sheet.end_time, sheet.summary, sheet.project]
  );
  return redirect("/timesheets");
}

const controlStyle: CSSProperties = {
  width: "100%",
  padding: "10px",
  borderRadius: "5px",
  border: "1px solid #ccc",
  fontSize: "1rem",
  marginTop: "5px",
  marginBottom: "15px",
};

// "YYYY-MM-DDTHH:mm" in local time, the format datetime-local inputs use.
const toLocalInput = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export default function NewTimesheetPage({ loaderData, actionData }: Route.ComponentProps) {
  const { employees } = loaderData;
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  // The end must be at least one hour after the start.
  const earliestEnd = start ? toLocalInput(new Date(new Date(start).getTime() + 3_600_000)) : undefined;

  const changeStart = (value: string) => {
    setStart(value);
    setProblem(end && value && new Date(value) >= new Date(end) ? "Start time must be before end time." : null);
  };

  const changeEnd = (value: string) => {
    if (!value) return;
    if (new Date(value) <= new Date(start)) {
      setProblem("End time must be after start time.");
      return;
    }
    setEnd(value);
    setProblem(null);
  };

  const message = problem ?? actionData?.error;

  return (
    <div>
      <NavBar links={[["/timesheets", "Timesheets"], ["/employees", "Employees"]]} />
      <div className="page-container">
        <h1>New Timesheet</h1>
        <Form method="post">
          <Field name="employee_id" label="Select Employee">
            <select name="employee_id" id="employee_id" required style={controlStyle}>
              <option value="">Select Employee</option>
              {employees.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.full_name}
                </option>
              ))}
            </select>
          </Field>
          <Field
            name="start_time"
            label="Start Time"
            type="datetime-local"
            required
            value={start}
            max={end || undefined}
            onChange={(e) => changeStart(e.target.value)}
            style={controlStyle}
          />
          <Field
            name="end_time"
            label="End Time"
            type="datetime-local"
            required
            value={end}
            min={earliestEnd ?? (start || undefined)}
            onChange={(e) => changeEnd(e.target.value)}
            style={controlStyle}
          />
          <Field name="summary" label="Summary">
            <textarea
              name="summary"
              id="summary"
              placeholder="Describe the work done"
              style={{ ...controlStyle, height: "100px", resize: "vertical" }}
            />
          </Field>
          <Field name="project" label="Project" type="text" placeholder="Project name" style={controlStyle} />

          {message && <p style={{ color: "red" }}>{message}</p>}
          <SubmitButton>Create Timesheet</SubmitButton>
        </Form>
      </div>
    </div>
  );
}
