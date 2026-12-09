// in-memory store used for the json fallback (and localStorage in the demo build)

const COLLECTIONS = ['users', 'products', 'orders', 'reviews', 'requests', 'bids'];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const clone = (x) => JSON.parse(JSON.stringify(x));
const matches = (doc, query) => Object.entries(query || {}).every(([k, v]) => doc[k] === v);

export function createMemoryDb(initial = {}, onChange = () => {}) {
  const data = {};
  for (const c of COLLECTIONS) data[c] = Array.isArray(initial[c]) ? initial[c] : [];
  const save = async () => onChange(data);

  return {
    data,
    async find(col, query) { return clone(data[col].filter((d) => matches(d, query))); },
    async get(col, id) { const d = data[col].find((x) => x.id === id); return d ? clone(d) : null; },
    async insert(col, doc) {
      const d = { createdAt: Date.now(), ...clone(doc), id: doc.id || uid() };
      data[col].push(d); await save(); return clone(d);
    },
    async update(col, id, patch) {
      const i = data[col].findIndex((x) => x.id === id);
      if (i < 0) return null;
      data[col][i] = { ...data[col][i], ...clone(patch), id };
      await save(); return clone(data[col][i]);
    },
    async remove(col, id) {
      data[col] = data[col].filter((x) => x.id !== id); await save(); return true;
    },
  };
}
