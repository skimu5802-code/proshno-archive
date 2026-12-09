import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DB_DIR = join(process.cwd(), "db");
const MIGRATIONS_DIR = join(process.cwd(), "prisma/migrations");

function dbSqlFiles(): string[] {
  return readdirSync(DB_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

function migrationDirs(): string[] {
  return readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

describe("SQL migrations mirror db/*.sql", () => {
  it("has exactly one migration per SQL file and no orphan migrations", () => {
    expect(migrationDirs()).toEqual(dbSqlFiles().map((file) => file.replace(/\.sql$/, "")));
  });

  it("keeps every SQL file byte-identical to its migration copy", () => {
    for (const file of dbSqlFiles()) {
      const name = file.replace(/\.sql$/, "");
      const migration = join(MIGRATIONS_DIR, name, "migration.sql");
      expect(existsSync(migration), `${migration} is missing`).toBe(true);
      expect(readFileSync(join(DB_DIR, file), "utf8"), `${file} differs from migration`).toBe(
        readFileSync(migration, "utf8"),
      );
    }
  });
});
