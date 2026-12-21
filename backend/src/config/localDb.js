// Development and tests only: a private MongoDB that needs no account and no setup.
// It is a one-member replica set, because orders use transactions (stock must never go below zero
// when two people buy the last pair) and MongoDB allows transactions only in a replica set.
// It runs the MongoDB already installed on this computer; without one, mongodb-memory-server
// downloads the official build once (free, no account).
import { existsSync, readdirSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// The newest MongoDB installed by the Windows installer, if any.
function installedMongo() {
  const root = 'C:/Program Files/MongoDB/Server';
  if (process.platform !== 'win32' || !existsSync(root)) return undefined;
  const versions = readdirSync(root).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  return versions.map((version) => `${root}/${version}/bin/mongod.exe`).find((file) => existsSync(file));
}

// keep: true stores the data in backend/.data (gitignored), so it survives a restart.
export async function startLocalDb({ keep = true } = {}) {
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY ?? installedMongo();
  const instance = { port: keep ? 27027 : undefined, storageEngine: 'wiredTiger' };
  if (keep) {
    instance.dbPath = fileURLToPath(new URL('../../.data/db/', import.meta.url));
    await mkdir(instance.dbPath, { recursive: true });
  }
  const set = await MongoMemoryReplSet.create({
    binary: systemBinary ? { systemBinary, checkMD5: false } : {},
    replSet: { count: 1, name: 'kadam', storageEngine: 'wiredTiger' },
    instanceOpts: [instance],
  });
  return { uri: set.getUri(), stop: () => set.stop({ doCleanup: !keep, force: false }) };
}
