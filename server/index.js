import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { connect } from './db/index.js';
import { readToken } from './middleware/auth.js';
import { handle } from './middleware/handle.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import requestRoutes from './routes/requests.js';
import adminRoutes from './routes/admin.js';
import { createServices, CATEGORIES } from '../shared/services.js';
import { seed } from '../shared/seed.js';

const PORT = process.env.PORT || 4000;

const passwords = {
  hash: (pw) => bcrypt.hash(pw, 10),
  compare: (pw, hash) => bcrypt.compare(pw, hash),
};

const db = await connect();
const svc = createServices(db, passwords);
if (await seed(db, passwords)) console.log('added sample data (password: fairy123)');

const app = express();
const origins = (process.env.CLIENT_ORIGIN || '').split(',').filter(Boolean);
app.use(cors({ origin: [...origins, 'http://localhost:5173'] }));
app.use(express.json({ limit: '8mb' })); // images come in as base64
app.use(readToken);

app.get('/api/health', handle(() => ({ ok: true, db: db.kind })));
app.get('/api/categories', handle(() => CATEGORIES));

app.use('/api', authRoutes(svc));
app.use('/api/products', productRoutes(svc));
app.use('/api/orders', orderRoutes(svc));
app.use('/api', requestRoutes(svc));
app.use('/api/admin', adminRoutes(svc));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// serve the react build if it's there (for deploying on render)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => console.log(`server running on port ${PORT}`));
