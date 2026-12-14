// Creates the database if it is missing, then creates the tables. Safe to run again.
import { readFile } from "node:fs/promises";
import pg from "pg";
import { config } from "./config.js";

async function run(connectionString, work) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

const url = new URL(config.databaseUrl);
const database = decodeURIComponent(url.pathname.slice(1));

try {
  await run(config.databaseUrl, async () => {});
} catch (error) {
  if (error.code !== "3D000") throw error; // 3D000: database does not exist
  const admin = new URL(url);
  admin.pathname = "/postgres";
  await run(admin.href, (client) => client.query(`CREATE DATABASE ${client.escapeIdentifier(database)}`));
  console.log(`Created database "${database}"`);
}

const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf8");
await run(config.databaseUrl, (client) => client.query(schema));
console.log("Tables are ready");
