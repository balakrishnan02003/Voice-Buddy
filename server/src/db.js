import net from "node:net";
import pg from "pg";
import { config } from "./config.js";

// Node gives each address of a host only 250 ms to connect by default. That is too short
// on a small cloud instance, and every attempt to reach the database then times out.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000);

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  connectionTimeoutMillis: 20000,
  keepAlive: true,
});

// A hosted database closes idle connections. Without a listener that would crash the server.
pool.on("error", (error) => console.error("Idle database connection lost:", error.message));

export const query = (text, params) => pool.query(text, params);

export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
