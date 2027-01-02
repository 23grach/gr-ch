import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";

type SqlClient = {
  (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<Record<string, unknown>[]>;
};

let localPool: Pool | null = null;

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function isLocalDatabase(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function localSql(url: string): SqlClient {
  if (!localPool) {
    localPool = new Pool({ connectionString: url });
  }
  const pool = localPool;
  return async (strings, ...values) => {
    let text = strings[0] ?? "";
    for (let index = 0; index < values.length; index += 1) {
      text += `$${index + 1}${strings[index + 1] ?? ""}`;
    }
    const result = await pool.query(text, values);
    return result.rows as Record<string, unknown>[];
  };
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (isLocalDatabase(url)) {
    return localSql(url);
  }
  return neon(url, {
    fetchOptions: { cache: "no-store" },
  });
}
