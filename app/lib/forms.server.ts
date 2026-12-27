import { data } from "react-router";
import { checkAge, checkSalary, checkShift } from "./validation";

// A 400 response with a message that the page shows next to the form.
export const formError = (error: string) => data({ error }, { status: 400 });

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
};

const EMPLOYEE_FIELDS = [
  "full_name",
  "email",
  "phone_number",
  "date_of_birth",
  "department",
  "job_title",
  "salary",
  "start_date",
  "end_date",
  "documents_path",
] as const;

const EMPLOYEE_LABELS: Partial<Record<(typeof EMPLOYEE_FIELDS)[number], string>> = {
  full_name: "Full name",
  email: "Email",
  phone_number: "Phone number",
  department: "Department",
  job_title: "Job title",
  salary: "Salary",
  start_date: "Start date",
};

export type EmployeeInput = Record<(typeof EMPLOYEE_FIELDS)[number], string | null>;

// Reads the employee fields from a submitted form and checks the rules.
// Dates stay as the "YYYY-MM-DD" text the date inputs send.
export function readEmployee(form: FormData): { values: EmployeeInput; error: string | null } {
  const values = Object.fromEntries(EMPLOYEE_FIELDS.map((name) => [name, text(form, name)])) as EmployeeInput;
  const missing = Object.entries(EMPLOYEE_LABELS).find(([name]) => !values[name as keyof EmployeeInput]);
  const error = missing ? `${missing[1]} is required.` : checkAge(values.date_of_birth) ?? checkSalary(values.salary);
  return { values, error };
}

export type TimesheetInput = {
  employee_id: string | null;
  start_time: string | null;
  end_time: string | null;
  summary: string | null;
  project: string | null;
};

export function readTimesheet(form: FormData): TimesheetInput {
  return {
    employee_id: text(form, "employee_id"),
    start_time: text(form, "start_time"),
    end_time: text(form, "end_time"),
    summary: text(form, "summary"),
    project: text(form, "project"),
  };
}

export { checkShift };

export const isDuplicateEmail = (error: unknown) =>
  error instanceof Error && error.message.includes("UNIQUE constraint failed: employees.email");
