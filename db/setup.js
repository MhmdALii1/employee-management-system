// Creates the database file (if needed) and builds the tables from schema.sql.
import { readFile } from "node:fs/promises";
import { connect, DATABASE_FILE } from "./client.js";

const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
const conn = connect();

try {
  await conn.exec(schema);
  console.log(`Tables created in ${DATABASE_FILE}`);
} finally {
  await conn.close();
}
