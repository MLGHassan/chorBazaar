// use mongo if MONGO_URI is set, otherwise fall back to data/db.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { createMemoryDb } from '../../shared/memoryDb.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export async function connectMongo(uri) {
  const client = new MongoClient(uri);
  await client.connect();
  const mdb = client.db();
  const out = ({ _id, ...rest }) => ({ ...rest, id: _id });
  console.log('connected to mongodb');
  return {
    kind: 'mongodb',
    async find(col, query = {}) { return (await mdb.collection(col).find(toMongo(query)).toArray()).map(out); },
    async get(col, id) { const d = await mdb.collection(col).findOne({ _id: id }); return d ? out(d) : null; },
    async insert(col, doc) {
      const { id, ...rest } = doc;
      const d = { createdAt: Date.now(), ...rest, _id: id || uid() };
      await mdb.collection(col).insertOne(d);
      return out(d);
    },
    async update(col, id, patch) {
      const { id: _ignore, ...rest } = patch;
      const r = await mdb.collection(col).findOneAndUpdate({ _id: id }, { $set: rest }, { returnDocument: 'after' });
      return r ? out(r) : null;
    },
    async remove(col, id) { await mdb.collection(col).deleteOne({ _id: id }); return true; },
  };
}
const toMongo = (q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k === 'id' ? '_id' : k, v]));

export function connectJsonFile(file = path.join(here, '..', 'data', 'db.json')) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const initial = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  let timer = null;
  const db = createMemoryDb(initial, (data) => {
    clearTimeout(timer);
    timer = setTimeout(() => fs.writeFileSync(file, JSON.stringify(data, null, 1)), 50);
  });
  console.log('no MONGO_URI, using data/db.json');
  return { kind: 'json', ...db };
}

export async function connect() {
  return process.env.MONGO_URI ? connectMongo(process.env.MONGO_URI) : connectJsonFile();
}
