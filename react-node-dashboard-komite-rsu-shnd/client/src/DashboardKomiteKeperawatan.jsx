import React, { useEffect, useState } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function Dashboard() {
  const [token, setToken] = useState(localStorage.getItem('dk_token')||'');
  const [authMode, setAuthMode] = useState('login');
  const [auth, setAuth] = useState({name:'', email:'', password:''});
  const [nurses, setNurses] = useState([]);
  const [selected, setSelected] = useState(null);

  const api = axios.create({ baseURL: BASE, headers: token ? { Authorization: 'Bearer ' + token } : {} });

  useEffect(()=>{ if (token) fetchNurses(); }, [token]);

  async function handleLogin(){ try { const r = await axios.post(BASE + '/api/login', { email: auth.email, password: auth.password }); localStorage.setItem('dk_token', r.data.token); setToken(r.data.token); alert('Login sukses'); } catch(e){ alert('Login gagal'); } }
  async function handleRegister(){ try { await axios.post(BASE + '/api/register', { name: auth.name, email: auth.email, password: auth.password }); alert('Register sukses'); setAuthMode('login'); } catch(e){ alert('Register gagal'); } }

  async function fetchNurses(){ try { const r = await api.get('/api/nurses'); setNurses(r.data || []); } catch(e){ console.error(e); } }

  function exportExcel(){ const ws = XLSX.utils.json_to_sheet(nurses); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Perawat'); const wbout = XLSX.write(wb,{bookType:'xlsx', type:'array'}); saveAs(new Blob([wbout],{type:'application/octet-stream'}), 'perawat.xlsx'); }

  return (<div className='app'>
    <header className='top'>
      <img src='/logo.png' alt='logo' className='logo' />
      <div>
        <h1>Dashboard Komite Keperawatan RSU SHND</h1>
        <div className='muted'>Manajemen STR / SIP / Kredensial / Pelatihan</div>
      </div>
      <div style={{marginLeft:'auto'}}>
        {!token ? <button onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Register':'Login'}</button> : <button onClick={()=>{ localStorage.removeItem('dk_token'); setToken(''); }}>Logout</button>}
      </div>
    </header>

    {!token ? (<div className='card auth'>
      <h3>{authMode==='login'?'Login':'Register'}</h3>
      {authMode==='register' && <input placeholder='Nama' value={auth.name} onChange={e=>setAuth({...auth, name:e.target.value})} />}
      <input placeholder='Email' value={auth.email} onChange={e=>setAuth({...auth, email:e.target.value})} />
      <input type='password' placeholder='Password' value={auth.password} onChange={e=>setAuth({...auth, password:e.target.value})} />
      {authMode==='login' ? <button onClick={handleLogin}>Login</button> : <button onClick={handleRegister}>Register</button>}
    </div>) : (
      <div className='container'>
        <div className='card'>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <h3>Data Perawat</h3>
            <div>
              <button onClick={fetchNurses}>Refresh</button>
              <button onClick={exportExcel}>Export Excel</button>
            </div>
          </div>
          <table className='table'><thead><tr><th>Nama</th><th>NIP</th><th>Unit</th><th>Aksi</th></tr></thead>
            <tbody>{nurses.length===0 ? <tr><td colSpan={4}>Tidak ada data</td></tr> : nurses.map(n=> (<tr key={n.id}><td>{n.nama}</td><td>{n.nip}</td><td>{n.unit_kerja}</td><td><button onClick={()=>setSelected(n)}>Lihat</button></td></tr>))}</tbody>
          </table>
        </div>
      </div>
    )}
  </div>);
}
