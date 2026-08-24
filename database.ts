import Database from 'better-sqlite3';

const db = new Database('keys.db');

export function setupDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      building TEXT NOT NULL,
      resident_name TEXT NOT NULL,
      key_code TEXT NOT NULL UNIQUE,
      notes TEXT
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key_id INTEGER NOT NULL,
      person_name TEXT NOT NULL,
      checkout_date TEXT NOT NULL,
      checkin_date TEXT,
      notes TEXT,
      FOREIGN KEY (key_id) REFERENCES keys (id)
    );
  `);

  console.log('Database setup complete.');
}

export default db;
