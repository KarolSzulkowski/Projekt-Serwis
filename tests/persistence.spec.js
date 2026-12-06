import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

test("SQLite przechowuje zlecenie po zakończeniu procesu zapisującego", async ({}, testInfo) => {
  const env = {
    ...process.env,
    DATABASE_PATH: testInfo.outputPath("restart.sqlite"),
  };
  function run(source) {
    return execFileSync(
      process.execPath,
      ["--input-type=module", "-e", source],
      { cwd: resolve("."), env, encoding: "utf8" },
    ).trim();
  }
  const id = run(`import {createOrder} from './lib/db.js';
    process.stdout.write(String(createOrder({vehicle:'Opel Astra',plate:'WA TEST',customer:'Anna Kot',service:'Badanie hamulców',
      notes:'',status:'Przyjęte',due:'2027-01-21',cents:35000}).id));`);
  const order = JSON.parse(
    run(
      "import {getOrder} from './lib/db.js'; console.log(JSON.stringify(getOrder(" +
        Number(id) +
        ")));",
    ),
  );
  expect(order.vehicle).toBe("Opel Astra");
  expect(order.cents).toBe(35000);
});
