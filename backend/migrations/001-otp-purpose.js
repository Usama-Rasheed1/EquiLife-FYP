const { dropIndex } = require('./helpers');

/** Codes are now stored per purpose. Old codes live five minutes, so they are simply removed. */
module.exports = {
  id: '001-otp-purpose',
  async up(db) {
    const { deletedCount } = await db.collection('otps').deleteMany({ purpose: { $exists: false } });
    await dropIndex(db, 'otps', 'expiresAt_1');
    await db.collection('otps').createIndex({ userId: 1, purpose: 1 }, { unique: true });
    await db.collection('otps').createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 });
    return `${deletedCount} old codes removed`;
  },
  async down(db) {
    const { deletedCount } = await db.collection('otps').deleteMany({});
    await dropIndex(db, 'otps', 'userId_1_purpose_1');
    await dropIndex(db, 'otps', 'purgeAt_1');
    await db.collection('otps').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    return `${deletedCount} codes removed; people can request a new one`;
  },
};
