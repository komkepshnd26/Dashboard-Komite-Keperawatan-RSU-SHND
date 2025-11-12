# Dashboard Komite Keperawatan RSU SHND (React + Node.js + SQLite)

## Quick start (local)

1. Server:
   - cd server
   - npm install
   - node migrate.js   # creates data.db and tables
   - npm start         # start express server on port 4000

2. Client:
   - cd client
   - npm install
   - npm run dev       # Vite dev (http://localhost:5173)

Default admin created automatically (if DB empty):
- email: admin@rsu-shnd.local
- password: admin123

Uploads stored in server/uploads

For deployment: use Render (server) + Vercel (client) or any Node hosting. Update env JWT_SECRET before production.
