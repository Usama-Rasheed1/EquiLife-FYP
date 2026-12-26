/**
 * Creates the first super admin, or gives an existing account that role.
 * There are no built-in passwords. Set these just for this command:
 *
 *   ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD (at least 8 characters)
 *
 * The password of an existing account is left alone.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { auth } = require('../validation/schemas');

async function main() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI first.');
  const input = auth.register.safeParse({
    email: process.env.ADMIN_EMAIL,
    fullName: process.env.ADMIN_NAME || 'Super Admin',
    password: process.env.ADMIN_PASSWORD,
  });
  if (!input.success) throw new Error(`Set ADMIN_EMAIL and ADMIN_PASSWORD. ${input.error.issues[0].message}`);

  await mongoose.connect(process.env.MONGO_URI);
  const { email, fullName, password } = input.data;
  const existing = await User.findOne({ email });
  const user = existing || new User({ email, fullName, password });
  user.set({ role: 'super admin', isVerified: true });
  await user.save();
  console.log(existing ? 'That account is now a super admin. Its password did not change.' : 'Super admin created.');
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
