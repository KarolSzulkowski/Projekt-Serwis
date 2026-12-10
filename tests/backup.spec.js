import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
test("Odtworzona kopia zachowuje saldo magazynu i liczbę zleceń", async ({}, info) => {
  const source = info.outputPath("original.sqlite"),
    copy = info.outputPath("copy.sqlite"),
    restored = info.outputPath("restored.sqlite");
  const run = (file, args) =>
    execFileSync(process.execPath, args, {
      env: { ...process.env, DATABASE_PATH: file },
      encoding: "utf8",
    });
  run(source, [
    "--input-type=module",
    "-e",
    `
 import {createOrder} from './lib/db.js';import {changeWorkshop} from './lib/workshop.js';
 const order=createOrder({plate:'WP 123',vehicle:'Ford Fiesta',customer:'Adam Kot',notes:'',cents:10000,service:'Serwis olejowy',due:'2027-01-20',status:'Przyjęte'});
 changeWorkshop('part',{sku:'FIL',name:'Filtr',cents:1000},'pracownik');
 for(const [kind,qty] of [['dostawa',5],['wydanie',2],['zwrot',1]])changeWorkshop('movement',{kind,qty,partId:1,orderId:order.id},'pracownik');
 `,
  ]);
  run(source, ["scripts/backup.js", copy]);
  copyFileSync(copy, restored);
  const read = (file) =>
    JSON.parse(
      run(file, [
        "--input-type=module",
        "-e",
        `import {stock,orderSheet} from './lib/workshop.js';import {db} from './lib/db.js';console.log(JSON.stringify([db().prepare('SELECT count(*) AS n FROM orders').get().n,stock()[0].quantity,orderSheet(1).parts[0].qty]));`,
      ]),
    );
  expect(read(restored)).toEqual([1, 4, 1]);
  expect(read(restored)).toEqual(read(source));
});
