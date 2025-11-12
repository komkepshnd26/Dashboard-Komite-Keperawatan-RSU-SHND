require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use(cors());
app.use(express.json({limit: '10mb'}));

const DBFILE = path.join(__dirname,'data.db');
const db = new sqlite3.Database(DBFILE);
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

const storage = multer.diskStorage({
  destination: (req,file,cb)=>cb(null, UPLOAD_DIR),
  filename: (req,file,cb)=>cb(null, Date.now() + '_' + file.originalname.replace(/[^a-zA-Z0-9.\-]/g,'_'))
});
const upload = multer({ storage, limits: { fileSize: 20*1024*1024 } });

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change';

// helper: run SQL with promise
function run(sql, params=[]) { return new Promise((resolve,reject)=> db.run(sql, params, function(err){ if (err) reject(err); else resolve(this); })); }
function all(sql, params=[]) { return new Promise((resolve,reject)=> db.all(sql, params, (err,rows)=> err?reject(err):resolve(rows))); }
function get(sql, params=[]) { return new Promise((resolve,reject)=> db.get(sql, params, (err,row)=> err?reject(err):resolve(row))); }

// create admin if none exists
db.get('SELECT COUNT(*) as c FROM users', [], (err,row)=>{
  if (!err && row && row.c===0) {
    (async ()=>{
      const pw = await bcrypt.hash('admin123', 10);
      await run('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)', ['Admin','admin@rsu-shnd.local', pw, 'admin']);
      console.log('Default admin created: admin@rsu-shnd.local / admin123');
    })();
  }
});

// auth
app.post('/api/login', async (req,res)=>{
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({error:'email & password required'});
  try {
    const row = await get('SELECT * FROM users WHERE email = ?', [email]);
    if (!row) return res.status(401).json({error:'invalid'});
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({error:'invalid'});
    const token = jwt.sign({ id: row.id, email: row.email, role: row.role }, JWT_SECRET, { expiresIn: '8h' });
    res.json({ token, email: row.email });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

function auth(req,res,next){
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({error:'no auth'});
  const t = h.split(' ')[1];
  try { req.user = jwt.verify(t, JWT_SECRET); next(); } catch(e){ return res.status(401).json({error:'invalid token'}); }
}

// CRUD nurses
app.post('/api/nurses', auth, async (req,res)=>{
  const p = req.body;
  try {
    const r = await run('INSERT INTO nurses (nama,email,nip,nik,tgl_lahir,tgl_bergabung,unit_bisnis,unit_kerja,grade_pk,foto_path) VALUES (?,?,?,?,?,?,?,?,?,?)', [p.nama,p.email,p.nip,p.nik,p.tgl_lahir||null,p.tgl_bergabung||null,p.unit_bisnis,p.unit_kerja,p.grade_pk,p.foto_path||null]);
    res.json({ id: r.lastID });
  } catch(e){ res.status(500).json({error:e.message}); }
});
app.get('/api/nurses', auth, async (req,res)=>{
  try { const rows = await all('SELECT * FROM nurses ORDER BY nama', []); res.json(rows); } catch(e){ res.status(500).json({error:e.message}); }
});
app.get('/api/nurses/:id', auth, async (req,res)=>{
  try { const n = await get('SELECT * FROM nurses WHERE id=?', [req.params.id]); const docs = await all('SELECT * FROM documents WHERE nurse_id=? ORDER BY created_at DESC', [req.params.id]); res.json({ nurse: n, documents: docs }); } catch(e){ res.status(500).json({error:e.message}); }
});
app.put('/api/nurses/:id', auth, async (req,res)=>{ try { const p=req.body; await run('UPDATE nurses SET nama=?,email=?,nip=?,nik=?,tgl_lahir=?,tgl_bergabung=?,unit_bisnis=?,unit_kerja=?,grade_pk=?,foto_path=?, updated_at=CURRENT_TIMESTAMP WHERE id=?', [p.nama,p.email,p.nip,p.nik,p.tgl_lahir||null,p.tgl_bergabung||null,p.unit_bisnis,p.unit_kerja,p.grade_pk,p.foto_path||null, req.params.id]); res.json({ok:true}); } catch(e){ res.status(500).json({error:e.message}); } });
app.delete('/api/nurses/:id', auth, async (req,res)=>{ try { await run('DELETE FROM nurses WHERE id=?', [req.params.id]); res.json({ok:true}); } catch(e){ res.status(500).json({error:e.message}); } });

// upload document
app.post('/api/nurses/:id/documents', auth, upload.single('file'), async (req,res)=>{
  try {
    const id = req.params.id;
    const { type, terbit, ed, seumur_hidup } = req.body;
    const file_path = req.file ? req.file.filename : null;
    const s = (seumur_hidup==='1' || seumur_hidup==='true') ? 1 : 0;
    await run('INSERT INTO documents (nurse_id,type,terbit,ed,seumur_hidup,file_path) VALUES (?,?,?,?,?,?)', [id,type,terbit || null,ed || null,s,file_path]);
    res.json({ok:true});
  } catch(e){ res.status(500).json({error:e.message}); }
});

app.use('/uploads', express.static(UPLOAD_DIR));
app.get('/api/expiring/:days', auth, async (req,res)=>{
  try {
    const days = parseInt(req.params.days||'183',10);
    const rows = await all('SELECT d.*, n.nama FROM documents d JOIN nurses n ON n.id=d.nurse_id WHERE d.seumur_hidup=0 AND d.ed IS NOT NULL', []);
    const now = new Date();
    const out = rows.filter(r=>{ const ed = new Date(r.ed); if (isNaN(ed)) return false; const diff = Math.ceil((ed - now)/(1000*60*60*24)); return diff <= days; }).map(r=>({...r, daysRemaining: Math.ceil((new Date(r.ed)-now)/(1000*60*60*24))}));
    res.json(out);
  } catch(e){ res.status(500).json({error:e.message}); }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Server started on', PORT));
