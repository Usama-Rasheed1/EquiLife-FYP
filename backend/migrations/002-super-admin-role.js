const { setFields } = require('./helpers');

const id = '002-super-admin-role';
/** One spelling for the super admin role. */
module.exports = {
  id,
  up: async (db) => `${await setFields(db, id, 'users', { role: 'superadmin' }, () => ({ role: 'super admin' }))} accounts updated`,
  // Only the role goes back. Restoring whole accounts could undo a later password change.
  async down(db) {
    const copies = await db.collection(`_backup_${id}`).find().toArray();
    for (const { doc } of copies) await db.collection('users').updateOne({ _id: doc._id }, { $set: { role: doc.role } });
    await db.collection(`_backup_${id}`).drop().catch(() => {});
    return `${copies.length} accounts restored`;
  },
};
