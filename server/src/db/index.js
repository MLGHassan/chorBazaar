// Storage layer: MongoDB when MONGODB_URI is set, JSON files otherwise.
// Both expose the same tiny collection API so routes don't care which is used.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data');

export const COLLECTIONS = ['users', 'shops', 'products', 'orders', 'requests', 'reviews'];
export const newId = () => crypto.randomBytes(12).toString('hex');

const matches = (doc, query = {}) =>
  Object.entries(query).every(([k, v]) => doc[k] === v);

/* ---------- JSON file collection ---------- */
class JsonCollection {
  constructor(name) {
    this.file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(this.file)) fs.writeFileSync(this.file, '[]');
    this.docs = JSON.parse(fs.readFileSync(this.file, 'utf8') || '[]');
  }
  save() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.docs, null, 2));
    fs.renameSync(tmp, this.file);
  }
  async find(query = {}) { return this.docs.filter((d) => matches(d, query)).map((d) => ({ ...d })); }
  async findOne(query = {}) { const d = this.docs.find((x) => matches(x, query)); return d ? { ...d } : null; }
  async findById(id) { return this.findOne({ _id: id }); }
  async insert(doc) {
    const full = { _id: newId(), createdAt: new Date().toISOString(), ...doc };
    this.docs.push(full); this.save(); return { ...full };
  }
  async update(id, patch) {
    const i = this.docs.findIndex((d) => d._id === id);
    if (i === -1) return null;
    this.docs[i] = { ...this.docs[i], ...patch, updatedAt: new Date().toISOString() };
    this.save(); return { ...this.docs[i] };
  }
  async remove(id) {
    const before = this.docs.length;
    this.docs = this.docs.filter((d) => d._id !== id); this.save();
    return before !== this.docs.length;
  }
  async removeMany(query) { this.docs = this.docs.filter((d) => !matches(d, query)); this.save(); }
  async clear() { this.docs = []; this.save(); }
}

/* ---------- MongoDB collection ---------- */
class MongoCollection {
  constructor(col) { this.col = col; }
  async find(query = {}) { return this.col.find(query).toArray(); }
  async findOne(query = {}) { return this.col.findOne(query); }
  async findById(id) { return this.col.findOne({ _id: id }); }
  async insert(doc) {
    const full = { _id: newId(), createdAt: new Date().toISOString(), ...doc };
    await this.col.insertOne(full); return full;
  }
  async update(id, patch) {
    const res = await this.col.findOneAndUpdate(
      { _id: id },
      { $set: { ...patch, updatedAt: new Date().toISOString() } },
      { returnDocument: 'after' }
    );
    return res?.value !== undefined ? res.value : res;
  }
  async remove(id) { const r = await this.col.deleteOne({ _id: id }); return r.deletedCount > 0; }
  async removeMany(query) { await this.col.deleteMany(query); }
  async clear() { await this.col.deleteMany({}); }
}

export const db = {};
export let dbMode = 'json';

export async function connectDb() {
  if (process.env.MONGODB_URI) {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    const mdb = client.db(process.env.MONGODB_DB || 'chorbazaar');
    for (const name of COLLECTIONS) db[name] = new MongoCollection(mdb.collection(name));
    dbMode = 'mongodb';
  } else {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    for (const name of COLLECTIONS) db[name] = new JsonCollection(name);
    dbMode = 'json';
  }
  return db;
}
