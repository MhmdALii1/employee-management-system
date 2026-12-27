import type { InputHTMLAttributes, ReactNode } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  label: string;
  hint?: string | null;
  /** Shown in red under the field. */
  problem?: string | null;
  /** A select or textarea to show instead of the default input. */
  children?: ReactNode;
};

// A label with its input, for the "new" forms.
export function Field({ name, label, hint, problem, children, ...input }: FieldProps) {
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      {children ?? <input id={name} name={name} {...input} />}
      {hint && <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>{hint}</p>}
      {problem && <p style={{ color: "red" }}>{problem}</p>}
    </div>
  );
}

// The message from a failed save, shown at the top of a form.
export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" style={{ color: "red" }}>
      {message}
    </p>
  );
}

// The centered submit button used by every form.
export function SubmitButton({ children, disabled }: { children: ReactNode; disabled?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <button type="submit" disabled={disabled} style={{ width: "180px", height: "55px", marginBottom: "40px" }}>
        {children}
      </button>
    </div>
  );
}
