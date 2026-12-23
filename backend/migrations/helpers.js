/** Tools shared by the migrations. They use raw collections, so later model changes cannot break them. */
const BATCH = 500;

const backupName = (id) => `_backup_${id}`;

/** Copies documents aside before they are changed. Running it twice keeps the first copy. */
async function backup(db, id, collection, docs) {
  if (!docs.length) return;
  await db.collection(backupName(id)).bulkWrite(
    docs.map((doc) => ({
      updateOne: {
        filter: { _id: `${collection}:${doc._id}` },
        update: { $setOnInsert: { collection, doc } },
        upsert: true,
      },
    }))
  );
}

/** Puts back every copied document exactly as it was, then removes the copies. */
async function restore(db, id) {
  let count = 0;
  for await (const { collection, doc } of db.collection(backupName(id)).find()) {
    await db.collection(collection).replaceOne({ _id: doc._id }, doc, { upsert: true });
    count += 1;
  }
  await db.collection(backupName(id)).drop().catch(() => {});
  return count;
}

/** Calls fn with arrays of documents that match, in batches. */
async function eachBatch(db, collection, filter, fn) {
  let batch = [];
  let count = 0;
  for await (const doc of db.collection(collection).find(filter)) {
    batch.push(doc);
    count += 1;
    if (batch.length === BATCH) { await fn(batch); batch = []; }
  }
  if (batch.length) await fn(batch);
  return count;
}

/** Backs up and updates matching documents. change(doc) returns the fields to set, or null to skip. */
async function setFields(db, id, collection, filter, change) {
  let changed = 0;
  await eachBatch(db, collection, filter, async (docs) => {
    const updates = docs.map((doc) => [doc, change(doc)]).filter(([, set]) => set);
    if (!updates.length) return;
    await backup(db, id, collection, updates.map(([doc]) => doc));
    await db.collection(collection).bulkWrite(updates.map(([doc, set]) => ({ updateOne: { filter: { _id: doc._id }, update: { $set: set } } })));
    changed += updates.length;
  });
  return changed;
}

/** Drops an index if it exists. */
async function dropIndex(db, collection, name) {
  await db.collection(collection).dropIndex(name).catch((err) => {
    if (!['IndexNotFound', 'NamespaceNotFound'].includes(err.codeName)) throw err;
  });
}

module.exports = { backup, restore, eachBatch, setFields, dropIndex };
