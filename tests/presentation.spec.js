import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

test("Import pokazu zachowuje stan, wizyty i osobne konto administratora", async ({}, info) => {
  const file = info.outputPath("demo.sqlite"),
    env = { ...process.env, DATABASE_PATH: file };
  const seed = (...flags) =>
    execFileSync(process.execPath, ["scripts/demo.js", ...flags], {
      env,
      stdio: "pipe",
    });
  seed();
  const sql = new DatabaseSync(file);
  try {
    const count = (table) =>
      sql.prepare("SELECT COUNT(*) AS n FROM " + table).get().n;
    const admin = () =>
      sql.prepare("SELECT * FROM staff WHERE login='admin'").get();
    expect(admin()).toBeUndefined();
    expect(count("parts")).toBe(10);
    expect(count("visits")).toBe(12);
    seed("--presentation");
    const account = admin();
    expect(account.role).toBe("admin");
    expect(scryptSync("admin123", account.salt, 64).toString("hex")).toBe(
      account.password_hash,
    );
    sql
      .prepare(
        "UPDATE visits SET cancelled=1 WHERE id=(SELECT MIN(id) FROM visits)",
      )
      .run();
    seed("--presentation");
    expect(admin().password_hash).toBe(account.password_hash);
    sql.prepare("UPDATE staff SET blocked=1 WHERE login='admin'").run();
    seed("--presentation");
    expect(admin().blocked).toBe(1);
    expect(count("deliveries")).toBe(2);
    expect(count("movements")).toBe(10);
    expect(count("visits")).toBe(12);
    expect(
      sql.prepare("SELECT COUNT(*) AS n FROM visits WHERE cancelled=1").get().n,
    ).toBe(1);
  } finally {
    sql.close();
  }
});
