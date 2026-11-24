import { MongoClient } from 'mongodb';
import dns from 'node:dns';

/**
 * Prefer public DNS for mongodb+srv SRV lookups (Windows/ISP resolvers often fail).
 * Prefer a standard mongodb:// URI in MONGODB_URI to avoid SRV entirely.
 */
function configureDnsForSrv(uri) {
  if (!uri?.includes('mongodb+srv://') || typeof dns.setServers !== 'function') {
    return;
  }
  const servers = (process.env.MONGODB_DNS_SERVERS || '8.8.8.8,8.8.4.4')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (servers.length) {
    dns.setServers(servers);
  }
}

function getClientPromiseCache() {
  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromiseHolder) {
      global._mongoClientPromiseHolder = { promise: null };
    }
    return global._mongoClientPromiseHolder;
  }
  if (!getClientPromiseCache.holder) {
    getClientPromiseCache.holder = { promise: null };
  }
  return getClientPromiseCache.holder;
}

/**
 * Lazy async factory so this module never connects (or throws) at import time.
 * Failed connects are not cached forever so a later request can retry.
 */
async function createMongoClient() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Please add your MONGODB_URI to .env.local');
  }
  const uri = process.env.MONGODB_URI.trim();
  configureDnsForSrv(uri);

  const cache = getClientPromiseCache();
  if (!cache.promise) {
    const options = {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
    };
    const client = new MongoClient(uri, options);
    cache.promise = client.connect().catch((err) => {
      cache.promise = null;
      throw err;
    });
  }
  return cache.promise;
}

/**
 * Get MongoDB client (lazy — does not connect until first call).
 * @returns {Promise<MongoClient>}
 */
export async function getMongoClient() {
  return createMongoClient();
}

/**
 * Lazy proxy so `await clientPromise` still works without connecting at import.
 * @deprecated Prefer getMongoClient()
 */
export const clientPromise = {
  then(onFulfilled, onRejected) {
    return createMongoClient().then(onFulfilled, onRejected);
  },
  catch(onRejected) {
    return createMongoClient().catch(onRejected);
  },
  finally(onFinally) {
    return createMongoClient().finally(onFinally);
  },
};

/**
 * Get database instance
 * @param {string} dbName - Database name (optional, uses MONGODB_DB from env)
 * @returns {Promise<import('mongodb').Db>}
 */
export async function getDatabase(dbName = null) {
  const client = await getMongoClient();
  const databaseName = dbName || process.env.MONGODB_DB || 'serenity';
  return client.db(databaseName);
}

/**
 * Get collection
 * @param {string} collectionName - Collection name
 * @param {string} dbName - Database name (optional)
 * @returns {Promise<import('mongodb').Collection>}
 */
export async function getCollection(collectionName, dbName = null) {
  const db = await getDatabase(dbName);
  return db.collection(collectionName);
}

export default clientPromise;
