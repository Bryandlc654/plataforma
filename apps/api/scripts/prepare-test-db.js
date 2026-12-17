#!/usr/bin/env node
/**
 * Crea las tablas en una base MySQL vacía y desechable aplicando las migraciones reales.
 * La migración inicial no entra en MySQL 8 con utf8mb4 (índice único sobre VARCHAR(1000) en
 * refresh_tokens); como ya está aplicada en producción no se modifica: se acorta en una copia.
 *
 *   TEST_DATABASE_URL=mysql://root:test@127.0.0.1:3306/klibix_test node scripts/prepare-test-db.js
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/i.test(new URL(url).pathname)) {
  console.error("TEST_DATABASE_URL debe apuntar a una base cuyo nombre contenga 'test'.");
  process.exit(1);
}
const source = path.resolve(__dirname, "../../../packages/database/prisma");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "klibix-prisma-"));
try {
  fs.cpSync(source, dir, { recursive: true });
  const baseline = path.join(dir, "migrations/20260918000000_init_baseline/migration.sql");
  const sql = fs.readFileSync(baseline, "utf8");
  const patched = sql.replace("`token` VARCHAR(1000)", "`token` VARCHAR(700)");
  if (patched === sql) throw new Error("La migración inicial cambió: revisa este script");
  fs.writeFileSync(baseline, patched);
  execFileSync(process.execPath, [require.resolve("prisma/build/index.js"), "migrate", "deploy", "--schema", path.join(dir, "schema.prisma")], {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: url },
  });
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
