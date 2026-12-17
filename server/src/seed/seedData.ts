import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';

const mongoUri = process.env.MONGODB_URI;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const analystEmail = process.env.ANALYST_EMAIL?.trim().toLowerCase();
const analystPassword = process.env.ANALYST_PASSWORD;

if (!mongoUri || !email || !password) {
  throw new Error('MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD are required in server/.env.');
}

if (Boolean(analystEmail) !== Boolean(analystPassword) || analystEmail === email) {
  throw new Error('Provide a distinct ANALYST_EMAIL and ANALYST_PASSWORD together in server/.env.');
}

try {
  await connectDatabase(mongoUri);

  const existingAdmin = await User.findOne({ email });
  if (existingAdmin) {
    console.log(`Admin account ${email} already exists.`);
  } else {
    await User.create({
      name: 'Administrator',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'admin',
    });
    console.log(`Created admin account ${email}.`);
  }

  if (analystEmail && analystPassword) {
    const existingAnalyst = await User.findOne({ email: analystEmail });
    if (existingAnalyst) {
      console.log(`Analyst account ${analystEmail} already exists.`);
    } else {
      await User.create({
        name: 'Healthcare Analyst',
        email: analystEmail,
        passwordHash: await bcrypt.hash(analystPassword, 12),
        role: 'analyst',
      });
      console.log(`Created analyst account ${analystEmail}.`);
    }
  }
} catch (error) {
  console.error('Unable to seed the admin account.', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}