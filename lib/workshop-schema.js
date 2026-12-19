export function transaction(sql, work) {
  sql.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    sql.exec("COMMIT");
    return result;
  } catch (error) {
    sql.exec("ROLLBACK");
    throw error;
  }
}

export function migrateWorkshop(sql) {
  sql.exec("PRAGMA foreign_keys=ON");
  transaction(sql, () => {
    const version = sql.prepare("PRAGMA user_version").get().user_version;
    if (version < 1)
      sql.exec(`
 CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', nameKey TEXT UNIQUE NOT NULL);
 CREATE TABLE vehicles(id INTEGER PRIMARY KEY, model TEXT NOT NULL, plate TEXT NOT NULL, plateKey TEXT UNIQUE NOT NULL);
 ALTER TABLE orders ADD COLUMN customerId INTEGER REFERENCES customers(id);
 ALTER TABLE orders ADD COLUMN vehicleId INTEGER REFERENCES vehicles(id);
 ALTER TABLE orders ADD COLUMN mileage INTEGER;
 ALTER TABLE orders ADD COLUMN diagnosis TEXT NOT NULL DEFAULT '';
 ALTER TABLE orders ADD COLUMN workDone TEXT NOT NULL DEFAULT '';
 ALTER TABLE orders ADD COLUMN waiting INTEGER NOT NULL DEFAULT 0;
 ALTER TABLE orders ADD COLUMN supplied TEXT NOT NULL DEFAULT '';
 ALTER TABLE orders ADD COLUMN belongings TEXT NOT NULL DEFAULT '';
 INSERT INTO customers(name,nameKey) SELECT min(customer),fold_pl(trim(customer)) FROM orders GROUP BY fold_pl(trim(customer));
 INSERT INTO vehicles(model,plate,plateKey) SELECT o.vehicle,o.plate,replace(upper(trim(o.plate)),' ','') FROM orders o WHERE o.id IN (SELECT max(id) FROM orders GROUP BY replace(upper(trim(plate)),' ',''));
 UPDATE orders SET customerId=(SELECT id FROM customers WHERE nameKey=fold_pl(trim(orders.customer))),vehicleId=(SELECT id FROM vehicles WHERE plateKey=replace(upper(trim(orders.plate)),' ',''));
 CREATE TABLE customer_vehicles(customerId INTEGER NOT NULL REFERENCES customers(id),vehicleId INTEGER NOT NULL REFERENCES vehicles(id),PRIMARY KEY(customerId,vehicleId));
 INSERT INTO customer_vehicles SELECT DISTINCT customerId,vehicleId FROM orders;
 CREATE INDEX vehicle_history ON orders(vehicleId,created DESC,id DESC);
 CREATE TABLE bays(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL);
 INSERT INTO bays(name) VALUES ('Podnośnik 1'),('Podnośnik 2'),('Diagnostyka');
 CREATE TABLE visits(id INTEGER PRIMARY KEY, bayId INTEGER NOT NULL REFERENCES bays(id), customerId INTEGER NOT NULL REFERENCES customers(id),vehicleId INTEGER NOT NULL REFERENCES vehicles(id), day TEXT NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, reason TEXT NOT NULL, cancelled INTEGER NOT NULL DEFAULT 0, orderId INTEGER UNIQUE REFERENCES orders(id) ON DELETE RESTRICT);
 CREATE INDEX visits_calendar ON visits(day,bayId,start);
 CREATE TABLE decisions(id INTEGER PRIMARY KEY, orderId INTEGER NOT NULL REFERENCES orders(id) ON DELETE RESTRICT, scope TEXT NOT NULL, cents INTEGER NOT NULL, outcome TEXT NOT NULL, day TEXT NOT NULL);
 CREATE TABLE parts(id INTEGER PRIMARY KEY,sku TEXT UNIQUE NOT NULL,name TEXT NOT NULL,cents INTEGER NOT NULL);
 CREATE TABLE movements(id INTEGER PRIMARY KEY,partId INTEGER NOT NULL REFERENCES parts(id),orderId INTEGER REFERENCES orders(id) ON DELETE RESTRICT,kind TEXT NOT NULL,qty INTEGER NOT NULL CHECK(qty>0),day TEXT NOT NULL);
 CREATE INDEX movement_part ON movements(partId);
 CREATE INDEX movement_order ON movements(orderId);
 CREATE TABLE mechanics(login TEXT PRIMARY KEY, salt TEXT NOT NULL,password_hash TEXT NOT NULL, failures INTEGER NOT NULL DEFAULT 0,cooldown INTEGER NOT NULL DEFAULT 0);
 ALTER TABLE sessions ADD COLUMN login TEXT NOT NULL DEFAULT 'pracownik';
 PRAGMA user_version=1;
 `);
    if (version < 2)
      sql.exec(
        `CREATE TABLE deliveries(id INTEGER PRIMARY KEY, supplier TEXT NOT NULL, reference TEXT NOT NULL, UNIQUE(supplier,reference)); ALTER TABLE movements ADD COLUMN deliveryId INTEGER REFERENCES deliveries(id); PRAGMA user_version=2;`,
      );
    if (version < 3)
      sql.exec(
        "ALTER TABLE mechanics ADD COLUMN role TEXT NOT NULL DEFAULT 'mechanic' CHECK(role IN ('mechanic','admin')); PRAGMA user_version=3;",
      );
    if (version < 4)
      sql.exec(`
      CREATE TABLE IF NOT EXISTS employee (
        id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, password_hash TEXT NOT NULL,
        failures INTEGER NOT NULL DEFAULT 0, cooldown INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE staff(
        login TEXT PRIMARY KEY NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('admin','advisor','mechanic')),
        blocked INTEGER NOT NULL DEFAULT 0 CHECK(blocked IN (0,1)),
        display_name TEXT,
        salt TEXT NOT NULL, password_hash TEXT NOT NULL,
        failures INTEGER NOT NULL DEFAULT 0, cooldown INTEGER NOT NULL DEFAULT 0
      );
      INSERT INTO staff(login,role,salt,password_hash,failures,cooldown)
        SELECT login,role,salt,password_hash,failures,cooldown FROM mechanics;
      INSERT INTO staff(login,role,salt,password_hash,failures,cooldown,display_name)
        SELECT 'pracownik','advisor',salt,password_hash,failures,cooldown,
          (SELECT json_extract(value,'$.name') FROM settings WHERE section='account' AND json_valid(value))
        FROM employee;
      DELETE FROM settings WHERE section='account';
      DELETE FROM sessions WHERE login NOT IN (SELECT login FROM staff);
      CREATE INDEX staff_sessions ON sessions(login);
      DROP TABLE employee;
      DROP TABLE mechanics;
      PRAGMA user_version=4;
    `);
  });
}

export function identify(sql, customer, vehicle, plate) {
  sql
    .prepare(
      "INSERT INTO customers(name,nameKey) VALUES(?,fold_pl(trim(?))) ON CONFLICT(nameKey) DO NOTHING",
    )
    .run(customer.trim(), customer);
  sql
    .prepare(
      "INSERT INTO vehicles(model,plate,plateKey) VALUES(?,?,replace(upper(trim(?)),' ','')) ON CONFLICT(plateKey) DO NOTHING",
    )
    .run(vehicle.trim(), plate.trim(), plate);
  const ids = {
    customerId: sql
      .prepare("SELECT id FROM customers WHERE nameKey=fold_pl(trim(?))")
      .get(customer).id,
    vehicleId: sql
      .prepare(
        "SELECT id FROM vehicles WHERE plateKey=replace(upper(trim(?)),' ','')",
      )
      .get(plate).id,
  };
  sql
    .prepare(
      "INSERT OR IGNORE INTO customer_vehicles(customerId,vehicleId) VALUES(?,?)",
    )
    .run(ids.customerId, ids.vehicleId);
  return ids;
}
