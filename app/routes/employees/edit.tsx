import { useState, type InputHTMLAttributes } from "react";
import { Form, redirect } from "react-router";
import { FormAlert, SubmitButton } from "~/components/Field";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import { formError, isDuplicateEmail, readEmployee } from "~/lib/forms.server";
import { bodyTooLarge, deletePhoto, savePhoto } from "~/lib/photos.server";
import { PHOTO_TYPES, checkAge, checkPhoto, checkSalary } from "~/lib/validation";
import type { Route } from "./+types/edit";

type Employee = {
  id: number;
  full_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string | null;
  department: string;
  job_title: string;
  salary: number;
  start_date: string;
  end_date: string | null;
  photo: string | null;
  documents_path: string | null;
};

export async function loader({ params }: Route.LoaderArgs) {
  const employee = await database().get<Employee>("SELECT * FROM employees WHERE id = ?", [params.employeeId]);
  return { employee };
}

export async function action({ request, params }: Route.ActionArgs) {
  if (bodyTooLarge(request)) return formError("Photo must be 2 MB or smaller.");

  const form = await request.formData();
  const { values, error } = readEmployee(form);
  if (error) return formError(error);

  const db = database();
  const saved = await db.get<Pick<Employee, "photo">>("SELECT photo FROM employees WHERE id = ?", [params.employeeId]);
  if (!saved) return formError("Employee not found.");

  // No new file chosen: the employee keeps the photo they already have.
  const upload = await savePhoto(form.get("photo"));
  if (upload.error) return formError(upload.error);
  const row = { ...values, photo: upload.path ?? saved.photo };

  try {
    await db.run(
      `UPDATE employees SET ${Object.keys(row).map((column) => `${column} = ?`).join(", ")} WHERE id = ?`,
      [...Object.values(row), params.employeeId]
    );
  } catch (e) {
    await deletePhoto(upload.path);
    if (isDuplicateEmail(e)) return formError("An employee with this email already exists.");
    throw e;
  }

  // The replaced file is removed only once the new one is saved.
  if (upload.path && saved.photo !== upload.path) await deletePhoto(saved.photo);

  return redirect("/employees");
}

// One editable line of the details card.
function Detail({ label, problem, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; problem?: string | null }) {
  return (
    <li>
      <label>
        {label}:
        <input {...input} />
      </label>
      {problem && <p style={{ color: "red" }}>{problem}</p>}
    </li>
  );
}

export default function EditEmployeePage({ loaderData, actionData }: Route.ComponentProps) {
  const { employee } = loaderData;
  const [ageProblem, setAgeProblem] = useState<string | null>(null);
  const [salaryProblem, setSalaryProblem] = useState<string | null>(null);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);

  if (!employee) return <div>Employee not found</div>;

  return (
    <div>
      <NavBar
        links={[
          ["/employees", "Employees"],
          ["/employees/new", "New Employee"],
          ["/timesheets", "Timesheets"],
        ]}
      />
      <div className="page-container">
        <h1>Employee ID: {employee.id}</h1>
        {employee.photo && (
          <img
            src={employee.photo}
            alt={`Photo of ${employee.full_name}`}
            style={{
              width: "120px",
              height: "120px",
              objectFit: "cover",
              borderRadius: "50%",
              margin: "0 auto 16px",
              display: "block",
            }}
          />
        )}
        <FormAlert message={actionData?.error} />
        <div className="form-card-container">
          <div className="details-container">
            <Form method="post" encType="multipart/form-data">
              <ul>
                <Detail label="Full Name" type="text" name="full_name" defaultValue={employee.full_name} />
                <Detail label="Email" type="email" name="email" defaultValue={employee.email} />
                <Detail label="Phone" type="tel" name="phone_number" defaultValue={employee.phone_number} />
                <Detail label="Department" type="text" name="department" defaultValue={employee.department} />
                <Detail label="Job Title" type="text" name="job_title" defaultValue={employee.job_title} />
                <Detail
                  label="Salary"
                  type="number"
                  name="salary"
                  defaultValue={employee.salary}
                  problem={salaryProblem}
                  onChange={(e) => setSalaryProblem(checkSalary(e.target.value))}
                />
                <Detail label="Start Date" type="date" name="start_date" defaultValue={employee.start_date} />
                <Detail label="End Date" type="date" name="end_date" defaultValue={employee.end_date ?? ""} />
                <Detail
                  label="Date of Birth"
                  type="date"
                  name="date_of_birth"
                  defaultValue={employee.date_of_birth ?? ""}
                  problem={ageProblem}
                  onChange={(e) => setAgeProblem(checkAge(e.target.value))}
                />
                <li>
                  <label>
                    Photo:
                    <input
                      type="file"
                      name="photo"
                      accept={PHOTO_TYPES.join(",")}
                      onChange={(e) => setPhotoProblem(checkPhoto(e.target.files?.[0]))}
                    />
                  </label>
                  <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>
                    JPEG, PNG, WebP or GIF, up to 2 MB.
                    {employee.photo ? " Leave empty to keep the current photo." : ""}
                  </p>
                  {photoProblem && <p style={{ color: "red" }}>{photoProblem}</p>}
                </li>
                <Detail label="Documents Path" type="text" name="documents_path" defaultValue={employee.documents_path ?? ""} />
              </ul>
              <SubmitButton disabled={!!ageProblem || !!salaryProblem || !!photoProblem}>Update Employee</SubmitButton>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
