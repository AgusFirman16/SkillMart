/**
 * Skrip CLI aman untuk membuat atau mempromosikan akun Admin SkillMart.
 *
 * Cara pakai:
 *   1) Promosikan akun yang sudah terdaftar menjadi admin:
 *      node scripts/createAdmin.js <email>
 *
 *   2) Buat akun admin baru (password wajib minimal 6 karakter):
 *      node scripts/createAdmin.js <email> <password> "<Nama Lengkap>"
 *
 *   3) Atau melalui environment variable:
 *      ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME="..." npm run create-admin
 *
 * Catatan keamanan:
 * - Tidak ada kredensial hardcoded di dalam kode.
 * - Menggunakan MONGODB_URI dari file .env.
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

dotenv.config();

async function main() {
  const emailArg = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const passwordArg = process.argv[3] || process.env.ADMIN_PASSWORD || '';
  const nameArg = (process.argv[4] || process.env.ADMIN_NAME || 'Administrator SkillMart').trim();

  if (!process.env.MONGODB_URI) {
    console.error('Error: MONGODB_URI belum diatur pada file .env');
    process.exit(1);
  }

  if (!emailArg || !emailArg.includes('@')) {
    console.error('Penggunaan:');
    console.error('  Promosikan akun lama : node scripts/createAdmin.js <email>');
    console.error('  Buat akun admin baru : node scripts/createAdmin.js <email> <password> "<Nama>"');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log(`Terhubung ke MongoDB: ${mongoose.connection.host}`);

    const existing = await User.findOne({ email: emailArg });

    if (existing) {
      existing.role = 'admin';
      if (passwordArg) {
        if (passwordArg.length < 6) {
          throw new Error('Password minimal harus 6 karakter.');
        }
        const salt = await bcrypt.genSalt(10);
        existing.password = await bcrypt.hash(passwordArg, salt);
      }
      await existing.save();
      console.log(`Berhasil: akun "${existing.email}" sekarang berperan sebagai admin.`);
      return;
    }

    if (!passwordArg || passwordArg.length < 6) {
      throw new Error(
        'Akun belum terdaftar. Sertakan password (minimal 6 karakter) untuk membuat akun admin baru.'
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(passwordArg, salt);

    const admin = await User.create({
      name: nameArg,
      email: emailArg,
      password: hashedPassword,
      role: 'admin',
      bio: 'Administrator Platform SkillMart'
    });

    console.log(`Berhasil membuat akun admin baru: ${admin.email} (${admin.name})`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(`Gagal: ${err.message}`);
  process.exit(1);
});
