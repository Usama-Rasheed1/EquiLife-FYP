/**
 * Database migrations. Back up first (mongodump), and stop the server.
 *
 *   npm run migrate                      show what has and has not run
 *   npm run migrate -- up --yes          apply everything that is missing
 *   npm run migrate -- down 1 --yes      roll back the last one
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { migrations, appliedIds, up, down } = require('../migrations');

async function main() {
  const args = process.argv.slice(2);
  const confirmed = args.includes('--yes');
  const [command = 'status', count = '1'] = args.filter((a) => a !== '--yes');
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first.');
  if (!['status', 'up', 'down'].includes(command)) throw new Error('Use status, up or down.');
  if (command === 'down' && !/^[1-9]\d*$/.test(count)) throw new Error('Say how many to roll back, for example: down 1');

  // Raw connection: no model may build indexes while this runs.
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false });
  const { db, host, name } = mongoose.connection;
  console.log(`Database "${name}" on ${host}`);

  if (command !== 'status' && confirmed) {
    await (command === 'up' ? up(db, console.log) : down(db, Number(count), console.log));
  }
  const applied = await appliedIds(db);
  migrations.forEach((m) => console.log(`${applied.has(m.id) ? 'done   ' : 'missing'} ${m.id}`));
  if (command !== 'status' && !confirmed) console.log(`\nNothing was changed. Add --yes to run "${command}" on this database.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
