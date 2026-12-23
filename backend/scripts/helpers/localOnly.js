/** Stops demo and test-data scripts from running against anything but a database on this computer. */
require('dotenv').config();

const uri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/equilife';
const hosts = uri.replace(/^mongodb(\+srv)?:\/\//, '').replace(/^.*@/, '').split(/[/?]/)[0].split(',');
const isLocal = !uri.startsWith('mongodb+srv') && hosts.every((h) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(h));

if (!isLocal) {
  console.error('This script writes demo data, so it only runs against a database on this computer.');
  process.exit(1);
}
