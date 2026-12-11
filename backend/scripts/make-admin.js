// Gives an account the admin role (or takes it away).
//
//   node scripts/make-admin.js you@email.com           make admin
//   node scripts/make-admin.js you@email.com remove    back to a normal user
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { T, connectDB, closeDB, query, hideSecrets } = require('../src/config/db');
const User = require('../src/models/User');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();
  const remove = (process.argv[3] || '').toLowerCase() === 'remove';
  if (!email) {
    console.error('Usage: node scripts/make-admin.js your@email.com [remove]');
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is missing in backend/.env');
    process.exit(1);
  }
  await connectDB(process.env.DATABASE_URL, { cleanup: false });
  const user = await User.findByEmail(email);
  if (!user) {
    console.error('No account found with that email. Sign up on the website first.');
    await closeDB();
    process.exit(1);
  }
  const role = remove ? 'user' : 'admin';
  if (user.role === role) {
    console.log(`That account already has the role "${role}".`);
  } else {
    await User.update(user.id, { role });
    await query(
      `INSERT INTO ${T.audit} (admin_id, action, target_type, target_id, note) VALUES (NULL, $1, 'user', $2, 'Changed from the command line')`,
      [remove ? 'admin_removed' : 'admin_granted', user.id]
    );
    console.log(`Done. ${email} now has the role "${role}". Refresh the website to see it.`);
  }
  await closeDB();
}

main().catch(async (err) => {
  console.error('Failed:', hideSecrets(err.message));
  await closeDB().catch(() => {});
  process.exit(1);
});
