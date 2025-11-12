// migrate.js - run migrations to create SQLite database (data.db)
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const dbFile = __dirname + '/data.db';
const sql = fs.readFileSync(__dirname + '/migrations.sql','utf8');
const db = new sqlite3.Database(dbFile);
db.exec(sql, (err)=>{
  if (err) { console.error('Migration error', err); process.exit(1); }
  console.log('Migrations applied to', dbFile);
  db.close();
});
