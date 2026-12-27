import { type RouteConfig, index, prefix, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  ...prefix("employees", [
    index("routes/employees/list.tsx"),
    route("new", "routes/employees/new.tsx"),
    route(":employeeId", "routes/employees/edit.tsx"),
  ]),

  ...prefix("timesheets", [
    index("routes/timesheets/list.tsx"),
    route("new", "routes/timesheets/new.tsx"),
    route(":timesheetId", "routes/timesheets/edit.tsx"),
  ]),

  // Employee photos saved by the forms.
  route("uploads/:file", "routes/uploads.ts"),
] satisfies RouteConfig;
