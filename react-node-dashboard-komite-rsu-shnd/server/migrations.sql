CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS nurses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT,
  email TEXT,
  nip TEXT,
  nik TEXT,
  tgl_lahir TEXT,
  tgl_bergabung TEXT,
  unit_bisnis TEXT,
  unit_kerja TEXT,
  grade_pk TEXT,
  foto_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nurse_id INTEGER,
  type TEXT,
  terbit TEXT,
  ed TEXT,
  seumur_hidup INTEGER DEFAULT 0,
  file_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(nurse_id) REFERENCES nurses(id) ON DELETE CASCADE
);
