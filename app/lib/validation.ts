// Rules shared by the forms (instant feedback) and the server (final check).
export const MIN_AGE = 18;
export const MIN_SALARY = 3000;

// Full years between a "YYYY-MM-DD" birth date and today.
export function ageOn(dateOfBirth: string, today = new Date()) {
  const born = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const hadBirthday =
    today.getMonth() > born.getMonth() ||
    (today.getMonth() === born.getMonth() && today.getDate() >= born.getDate());
  return today.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1);
}

export function checkAge(dateOfBirth: string | null | undefined) {
  if (!dateOfBirth) return null;
  const age = ageOn(dateOfBirth);
  return age !== null && age < MIN_AGE ? `Employee must be at least ${MIN_AGE} years old.` : null;
}

export function checkSalary(salary: string | number | null | undefined) {
  if (salary === null || salary === undefined || salary === "") return null;
  return Number(salary) < MIN_SALARY ? `Salary must be above ${MIN_SALARY}.` : null;
}

export function checkShift(start: string | null | undefined, end: string | null | undefined) {
  if (!start || !end) return null;
  return new Date(start) >= new Date(end) ? "Start time must be before end time." : null;
}

export const MAX_PHOTO_MB = 2;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// A first check in the browser. The server checks the file's bytes again.
export function checkPhoto(file: File | null | undefined) {
  if (!file) return null;
  if (!PHOTO_TYPES.includes(file.type)) return "Photo must be a JPEG, PNG, WebP or GIF image.";
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) return `Photo must be ${MAX_PHOTO_MB} MB or smaller.`;
  return null;
}
