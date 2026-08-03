/**
 * Seed coupon codes — chạy 1 lần:
 *   npx ts-node src/scripts/seed-coupons.ts
 */
import mongoose from 'mongoose';
import { config } from 'dotenv';
import { CouponModel } from '../models/coupon.model';

config();

const coupons = [
  { code: 'LUXE10', discountPercent: 10, maxUses: 100 },
  { code: 'LUXE20', discountPercent: 20, maxUses: 50 },
  { code: 'WELCOME', discountPercent: 15, maxUses: 200 },
  { code: 'SALE30', discountPercent: 30, maxUses: 20 },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI!);
  console.log('✅ Connected');
  await CouponModel.deleteMany({});
  await CouponModel.insertMany(coupons);
  console.log(`✅ Inserted ${coupons.length} coupons:`);
  coupons.forEach(c => console.log(`   - ${c.code} (${c.discountPercent}%)`));
  await mongoose.disconnect();
  console.log('🎉 Done!');
}

seed().catch(e => { console.error(e); process.exit(1); });
