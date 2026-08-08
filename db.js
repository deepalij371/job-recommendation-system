import neo4j from 'neo4j-driver';
import dotenv from 'dotenv';

dotenv.config();

const uri = process.env.COGNODB_URI || 'bolt://localhost:7687';
const user = process.env.COGNODB_USER || 'cognodb';
const password = process.env.COGNODB_PASSWORD || '';

let driver = null;
let isConnected = false;
let connectionError = null;

if (process.env.COGNODB_URI) {
  try {
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
      maxConnectionPoolSize: 50,
      connectionTimeout: 10000,
    });
  } catch (error) {
    console.error('Failed to create Neo4j/CognoDB driver:', error.message);
    connectionError = error.message;
  }
} else {
  connectionError = 'COGNODB_URI environment variable is not defined.';
}

export async function verifyConnection() {
  if (!driver) {
    isConnected = false;
    return { isConnected, error: connectionError || 'Driver not initialized' };
  }

  try {
    const session = driver.session({ defaultAccessMode: neo4j.session.READ });
    await session.run('RETURN 1 AS num');
    await session.close();
    isConnected = true;
    connectionError = null;
  } catch (error) {
    console.error('Error connecting to CognoDB:', error.message);
    isConnected = false;
    connectionError = error.message;
  }

  return { isConnected, error: connectionError };
}

export function getDriver() {
  return driver;
}

export async function runQuery(query, params = {}) {
  if (!driver) {
    throw new Error(connectionError || 'Database driver is not initialized. Please configure COGNODB_URI.');
  }

  const session = driver.session();
  try {
    const result = await session.run(query, params);
    return result;
  } catch (error) {
    console.error(`Cypher Query execution error: ${error.message}\nQuery: ${query}`);
    throw error;
  } finally {
    await session.close();
  }
}

export async function closeDriver() {
  if (driver) {
    await driver.close();
  }
}
