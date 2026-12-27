import { connect, type Connection } from "../../db/client.js";

// One connection for the whole server process, opened on first use.
let connection: Connection | undefined;

export function database() {
  connection ??= connect();
  return connection;
}
