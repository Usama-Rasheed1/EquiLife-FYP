require('dotenv').config();
const http = require('node:http');
const mongoose = require('mongoose');
const { missingSettings, isProduction, allowedOrigins } = require('./config/env');

const missing = missingSettings();
if (missing.length) {
  console.error(`Cannot start: set ${missing.join(' and ')} in backend/.env (see .env.example).`);
  process.exit(1);
}
if (isProduction() && !allowedOrigins().length) {
  console.warn('CLIENT_ORIGIN is not set, so no website can use this API from a browser.');
}

const app = require('./app');
const { initializeSocket } = require('./socket');
const { startJobs } = require('./jobs');

const server = http.createServer(app);
const io = initializeSocket(server);
let jobs = [];

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  const port = process.env.PORT || 5001;
  server.listen(port, () => console.log(`EquiLife API listening on port ${port}`));
  jobs = startJobs();
}

/** Finishes open requests, then closes the database. */
async function stop() {
  jobs.forEach((job) => job.stop());
  setTimeout(() => process.exit(1), 10000).unref();
  await io.close();
  await mongoose.disconnect();
  process.exit(0);
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

start().catch((err) => {
  console.error('Could not start:', err.message);
  process.exit(1);
});
