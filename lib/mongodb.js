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

/**
 * Lazy async factory so this module never throws at import time when MONGODB_URI
 * is unset. Also avoids caching a rejected promise forever after a first failure.
 */
async function createMongoClient() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Please add your MONGODB_URI to .env.local');
  }
  const uri = process.env.MONGODB_URI.trim();
  configureDnsForSrv(uri);

  const options = {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
  };

  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri, options);
      global._mongoClientPromise = client.connect().catch((err) => {
        // Allow a later request to retry after transient DNS/network failures
        global._mongoClientPromise = null;
        throw err;
      });
    }
    return global._mongoClientPromise;
  }

  const client = new MongoClient(uri, options);
  return client.connect();
}

/**
 * Get MongoDB client (lazy — does not connect until first call).
 * @returns {Promise<MongoClient>}
 */
export async function getMongoClient() {
  return createMongoClient();
}

/** @deprecated Prefer getMongoClient(); kept for existing default imports */
export const clientPromise = createMongoClient();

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
