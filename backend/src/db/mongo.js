import { MongoClient } from 'mongodb';
import { env } from '../config/env.js';

let client;
let db;

export async function initMongo() {
  client = new MongoClient(env.mongo.uri);
  await client.connect();
  db = client.db(env.mongo.dbName);
  return db;
}

export function getDb() {
  if (!db) throw new Error('MongoDB no fue inicializado.');
  return db;
}

export function specsCollection() {
  return getDb().collection('especificaciones_producto');
}
