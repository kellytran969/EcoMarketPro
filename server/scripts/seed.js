// Seed the catalog (and optionally an admin user) into MongoDB.
// Usage: npm run seed   (reads server/.env via dotenv through config/env)
const { connectDb } = require('../src/config/db');
const Product = require('../src/models/Product');
const User = require('../src/models/User');
const { products } = require('../src/data/products');

async function main() {
  await connectDb();

  await Product.deleteMany({});
  const inserted = await Product.insertMany(products);
  // eslint-disable-next-line no-console
  console.log(`Seeded ${inserted.length} products`);

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
    if (!existing) {
      const admin = new User({
        name: ADMIN_NAME || 'Admin',
        email: ADMIN_EMAIL.toLowerCase(),
        role: 'admin',
      });
      await admin.setPassword(ADMIN_PASSWORD);
      await admin.save();
      // eslint-disable-next-line no-console
      console.log(`Created admin user ${ADMIN_EMAIL}`);
    } else {
      // eslint-disable-next-line no-console
      console.log(`Admin ${ADMIN_EMAIL} already exists — skipped`);
    }
  }

  process.exit(0);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err);
  process.exit(1);
});
