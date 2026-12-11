import type { Transaction } from '@/domain/transaction';
import { SEED_ACCOUNTS, createSeedTransactions, type AccountRecord } from './seed';

const STORAGE_KEY = 'transaction-hub:mock-db';
const SCHEMA_VERSION = 2;

export interface IdempotencyRecord {
  fingerprint: string;
  response: unknown;
}

export interface MockDatabase {
  version: number;
  accounts: AccountRecord[];
  transactions: Transaction[];
  idempotencyRecords: Record<string, IdempotencyRecord>;
  /** Payment methods that stopped working after the data was created. */
  unavailableMethodIds: string[];
}

/** The database lives in localStorage, so it survives reloads and is shared by all open tabs. */
export function readDatabase(): MockDatabase {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as MockDatabase | null;
    if (stored?.version === SCHEMA_VERSION) return stored;
  } catch {
    // corrupt data: fall through and reseed
  }
  return resetDatabase();
}

export function writeDatabase(database: MockDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
}

export function resetDatabase(now = Date.now()): MockDatabase {
  const database: MockDatabase = {
    version: SCHEMA_VERSION,
    accounts: SEED_ACCOUNTS,
    transactions: createSeedTransactions(now),
    idempotencyRecords: {},
    unavailableMethodIds: [],
  };
  writeDatabase(database);
  return database;
}
