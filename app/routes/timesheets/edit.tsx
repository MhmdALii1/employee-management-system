import { useState, type CSSProperties } from "react";
import { Form, data, redirect } from "react-router";
import { FormAlert, SubmitButton } from "~/components/Field";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import { checkShift, formError, readTimesheet } from "~/lib/forms.server";
import type { Route } from "./+types/edit";

type Sheet = {
  id: number;
  full_name: string;
  start_time: string;
  end_time: string;
  summary: string | null;
  project: string | null;
};

export async function loader({ params }: Route.LoaderArgs) {
  const sheet = await database().get<Sheet>(
    `SELECT t.id, e.full_name, t.start_time, t.end_time, t.summary, t.project
     FROM timesheets AS t
     INNER JOIN employees AS e ON e.id = t.employee_id
     WHERE t.id = ?`,
    [params.timesheetId]
  );
  if (!sheet) throw data("Timesheet not found", { status: 404 });
  return { sheet };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { start_time, end_time, summary, project } = readTimesheet(await request.formData());

  if (!start_time || !end_time) return formError("Start time and end time are required.");
  const problem = checkShift(start_time, end_time);
  if (problem) return formError(problem);

  await database().run(
    "UPDATE timesheets SET start_time = ?, end_time = ?, summary = ?, project = ? WHERE id = ?",
    [start_time, end_time, summary, project, params.timesheetId]
  );
  return redirect("/timesheets");
}

const boxStyle: CSSProperties = {
  width: "100%",
  padding: "8px",
  fontSize: "14px",
  borderRadius: "4px",
  border: "1px solid #ccc",
};

// datetime-local inputs need "YYYY-MM-DDTHH:mm"; older rows may have a space instead of "T".
const forInput = (value: string) => value.replace(" ", "T").slice(0, 16);

export default function EditTimesheetPage({ loaderData, actionData }: Route.ComponentProps) {
  const { sheet } = loaderData;
  const [start, setStart] = useState(forInput(sheet.start_time));
  const [end, setEnd] = useState(forInput(sheet.end_time));
  const [problem, setProblem] = useState<string | null>(null);

  const change = (nextStart: string, nextEnd: string, message: string) => {
    setStart(nextStart);
    setEnd(nextEnd);
    setProblem(new Date(nextStart) >= new Date(nextEnd) ? message : null);
  };

  return (
    <div>
      <NavBar
        links={[
          ["/timesheets", "Timesheets"],
          ["/timesheets/new", "New Timesheet"],
          ["/employees", "Employees"],
        ]}
      />

      <div className="page-container">
        <h1>Edit Timesheet</h1>
        <div className="form-card-container">
          <div className="details-container">
            <Form method="post">
              <div>
                <label>
                  Employee:
                  <input type="text" value={sheet.full_name} readOnly />
                </label>
              </div>
              <div>
                <label>
                  Start Time:
                  <input
                    type="datetime-local"
                    name="start_time"
                    value={start}
                    max={end}
                    onChange={(e) => change(e.target.value, end, "Start time must be before end time.")}
                  />
                </label>
              </div>
              <div>
                <label>
                  End Time:
                  <input
                    type="datetime-local"
                    name="end_time"
                    value={end}
                    min={start}
                    onChange={(e) => change(start, e.target.value, "End time must be after start time.")}
                  />
                </label>
              </div>
              <div>
                <label htmlFor="summary">Summary:</label>
                <textarea
                  id="summary"
                  name="summary"
                  rows={4}
                  defaultValue={sheet.summary ?? ""}
                  style={{ ...boxStyle, resize: "vertical" }}
                />
              </div>
              <div>
                <label>
                  Project:
                  <input type="text" name="project" defaultValue={sheet.project ?? ""} style={boxStyle} />
                </label>
              </div>

              <FormAlert message={problem ?? actionData?.error} />
              <SubmitButton disabled={!!problem}>Update Timesheet</SubmitButton>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
