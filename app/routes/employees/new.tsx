import { useState } from "react";
import { Form, redirect } from "react-router";
import { Field, FormAlert, SubmitButton } from "~/components/Field";
import { NavBar } from "~/components/NavBar";
import { database } from "~/lib/db.server";
import { formError, isDuplicateEmail, readEmployee } from "~/lib/forms.server";
import { bodyTooLarge, deletePhoto, savePhoto } from "~/lib/photos.server";
import { PHOTO_TYPES, checkAge, checkPhoto, checkSalary } from "~/lib/validation";
import type { Route } from "./+types/new";

export async function action({ request }: Route.ActionArgs) {
  if (bodyTooLarge(request)) return formError("Photo must be 2 MB or smaller.");

  const form = await request.formData();
  const { values, error } = readEmployee(form);
  if (error) return formError(error);
  if (!values.documents_path) return formError("ID document is required.");

  const photo = await savePhoto(form.get("photo"));
  if (photo.error) return formError(photo.error);

  const row = { ...values, photo: photo.path };
  const columns = Object.keys(row);
  try {
    await database().run(
      `INSERT INTO employees (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      Object.values(row)
    );
  } catch (e) {
    await deletePhoto(photo.path);
    if (isDuplicateEmail(e)) return formError("An employee with this email already exists.");
    throw e;
  }

  return redirect("/employees");
}

export default function NewEmployeePage({ actionData }: Route.ComponentProps) {
  const [ageProblem, setAgeProblem] = useState<string | null>(null);
  const [salaryProblem, setSalaryProblem] = useState<string | null>(null);
  const [photoProblem, setPhotoProblem] = useState<string | null>(null);

  return (
    <div>
      <NavBar links={[["/employees", "Employees"], ["/timesheets", "Timesheets"]]} />

      <div className="page-container">
        <h1>New Employee</h1>
        <FormAlert message={actionData?.error} />
        <div className="form-card-container">
          <div className="details-container">
            <Form method="post" encType="multipart/form-data">
              <Field name="full_name" label="Full Name" type="text" required />
              <Field name="email" label="Email" type="email" required />
              <Field name="phone_number" label="Phone Number" type="tel" required />
              <Field
                name="date_of_birth"
                label="Date of Birth"
                type="date"
                required
                problem={ageProblem}
                onChange={(e) => setAgeProblem(checkAge(e.target.value))}
              />
              <Field name="department" label="Department" type="text" required />
              <Field name="job_title" label="Job Title" type="text" required />
              <Field
                name="salary"
                label="Salary"
                type="number"
                required
                problem={salaryProblem}
                onChange={(e) => setSalaryProblem(checkSalary(e.target.value))}
              />
              <Field name="start_date" label="Start Date" type="date" required />
              <Field name="end_date" label="End Date (Optional)" type="date" />
              <Field
                name="photo"
                label="Upload Photo"
                type="file"
                accept={PHOTO_TYPES.join(",")}
                hint="JPEG, PNG, WebP or GIF, up to 2 MB."
                problem={photoProblem}
                onChange={(e) => setPhotoProblem(checkPhoto(e.target.files?.[0]))}
              />
              <Field name="documents_path" label="Documents Path" type="text" />
              <SubmitButton disabled={!!ageProblem || !!salaryProblem || !!photoProblem}>Create Employee</SubmitButton>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
