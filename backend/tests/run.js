/**
 * Test runner. Starts one throwaway in-memory MongoDB, then runs every
 * tests/*.test.js file in parallel, each against its own database.
 *
 *   npm test                 all files
 *   npm test -- auth chat    only files whose name contains "auth" or "chat"
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');

/** Uses an installed mongod program if there is one, which avoids a 900 MB download. */
function installedMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY) return process.env.MONGOMS_SYSTEM_BINARY;
  const root = 'C:/Program Files/MongoDB/Server';
  if (process.platform !== 'win32' || !fs.existsSync(root)) return undefined;
  return fs
    .readdirSync(root)
    .sort()
    .reverse()
    .map((v) => path.join(root, v, 'bin', 'mongod.exe'))
    .find((p) => fs.existsSync(p));
}

(async () => {
  const filters = process.argv.slice(2);
  const files = fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.test.js'))
    .filter((f) => !filters.length || filters.some((x) => f.includes(x)))
    .map((f) => path.join(__dirname, f));

  if (!files.length) {
    console.error('No test files matched.');
    process.exit(1);
  }

  // Always a new process with its own temporary folder and random port. It never
  // touches a MongoDB service that is already running on this machine.
  const systemBinary = installedMongod();
  const mongo = await MongoMemoryServer.create(
    {
      instance: { launchTimeout: 60000 }, // slow to start when the machine is busy
      ...(systemBinary && { binary: { systemBinary, checkMD5: false } }),
    }
  );
  const child = spawn(
    process.execPath,
    ['--test', '--test-concurrency=4', '--test-timeout=60000', ...files],
    {
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'test', TEST_MONGO_URI: mongo.getUri() },
    }
  );
  child.on('exit', async (code) => {
    await mongo.stop();
    process.exit(code ?? 1);
  });
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
