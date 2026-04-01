import { openDB } from 'idb';

const DB_NAME = 'personal-ai-memory';
const DB_VERSION = 1;
const STORE_NAME = 'facts';

export async function initDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('text', 'text', { unique: false });
      }
    },
  });
}

export async function addFact(text, embeddingArray) {
  const db = await initDB();
  const id = Date.now().toString();
  await db.put(STORE_NAME, {
    id,
    text,
    embedding: Array.from(embeddingArray),
    timestamp: Date.now()
  });
  return id;
}

export async function getAllFacts() {
  const db = await initDB();
  return db.getAll(STORE_NAME);
}

export async function deleteFact(id) {
  const db = await initDB();
  return db.delete(STORE_NAME, id);
}

export async function modifyFact(id, newText, newEmbeddingArray) {
  const db = await initDB();
  const existing = await db.get(STORE_NAME, id);
  if (existing) {
    existing.text = newText;
    existing.embedding = Array.from(newEmbeddingArray);
    existing.updatedAt = Date.now();
    await db.put(STORE_NAME, existing);
  }
}
