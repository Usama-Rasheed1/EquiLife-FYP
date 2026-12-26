/**
 * Runs the real API on a throwaway database, for trying the app without any setup:
 *
 *   npm run dev:demo
 *
 * Nothing is saved after you stop it. No emails are sent: codes are printed here.
 */
const net = require('node:net');
const { MongoMemoryServer } = require('mongodb-memory-server');
const installedMongod = require('./helpers/installedMongod');

const PASSWORD = 'demo-pass-1';

(async () => {
  const systemBinary = installedMongod();
  const mongo = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 },
    ...(systemBinary && { binary: { systemBinary, checkMD5: false } }),
  });

  // Set before anything reads the environment, and never overridden by a .env file.
  Object.assign(process.env, {
    NODE_ENV: 'development',
    MONGO_URI: mongo.getUri('equilife_demo'),
    JWT_ACCESS_SECRET: require('node:crypto').randomBytes(32).toString('hex'),
    SMTP_HOST: '',
    OPENROUTER_API_KEY: '',
    PORT: process.env.PORT || '5001',
  });
  await new Promise((resolve, reject) => {
    const probe = net.createServer().once('error', () => reject(new Error(`Port ${process.env.PORT} is already in use.`)));
    probe.listen(Number(process.env.PORT), () => probe.close(resolve));
  });

  const mongoose = require('mongoose');
  await mongoose.connect(process.env.MONGO_URI);
  await require('./seedAssessments')();
  await require('./seedPredefined')();
  await require('./helpers/demoData')(PASSWORD);
  await mongoose.disconnect();

  console.log(`\nDemo accounts (password ${PASSWORD}):`);
  console.log('  demo@example.test   normal user with five weeks of data');
  console.log('  new@example.test    normal user with nothing yet');
  console.log('  admin@example.test  admin');
  console.log('  super@example.test  super admin\n');
  require('../server');
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
