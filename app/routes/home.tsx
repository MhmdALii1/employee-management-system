import { redirect } from "react-router";

// The employee list is the start page.
export const loader = () => redirect("/employees");
