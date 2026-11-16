const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const AuditLog = require('../src/models/AuditLog');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const remove = (process.argv[3] || '').toLowerCase() === 'remove';
  if (!email) {
    console.error('Usage: node scripts/make-admin.js your@email.com [remove]');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing in backend/.env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const user = await User.findOne({ email });
  if (!user) {
    console.error('No account found with that email. Sign up on the website first.');
    process.exit(1);
  }
  const role = remove ? 'user' : 'admin';
  if (user.role === role) {
    console.log(`That account already has the role "${role}".`);
  } else {
    user.role = role;
    await user.save();
    await AuditLog.create({ adminId: null, action: remove ? 'admin_removed' : 'admin_granted', targetType: 'user', targetId: user._id, note: 'Changed from the command line' });
    console.log(`Done. ${email} now has the role "${role}". Refresh the website to see it.`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
