const fs = require('node:fs');
const path = require('node:path');

/** Path of a mongod program already on this computer, which avoids a 900 MB download. */
module.exports = function installedMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY) return process.env.MONGOMS_SYSTEM_BINARY;
  const root = 'C:/Program Files/MongoDB/Server';
  if (process.platform !== 'win32' || !fs.existsSync(root)) return undefined;
  return fs
    .readdirSync(root)
    .sort()
    .reverse()
    .map((v) => path.join(root, v, 'bin', 'mongod.exe'))
    .find((p) => fs.existsSync(p));
};
