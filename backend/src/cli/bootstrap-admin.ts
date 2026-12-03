import 'dotenv/config';
import * as readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    let email = (process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase();
    let password = process.env.ADMIN_BOOTSTRAP_PASSWORD || '';

    if (!email || !password) {
      if (!input.isTTY) {
        throw new Error(
          'Missing ADMIN_BOOTSTRAP_EMAIL or ADMIN_BOOTSTRAP_PASSWORD in non-interactive shell.',
        );
      }
      const rl = readline.createInterface({ input, output });
      try {
        if (!email) {
          email = (await rl.question('Admin email: ')).trim().toLowerCase();
        }
        if (!password) {
          password = await rl.question('Admin password (min 12 chars): ');
        }
      } finally {
        rl.close();
      }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Invalid admin email format.');
    }
    const minPasswordLen = process.env.NODE_ENV === 'production' ? 12 : 8;
    if (password.length < minPasswordLen) {
      throw new Error(
        `Admin bootstrap password must be at least ${minPasswordLen} characters.`,
      );
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    const admin = await prisma.adminUser.upsert({
      where: { email },
      create: {
        email,
        passwordHash,
        isActive: true,
      },
      update: {
        passwordHash,
        isActive: true,
      },
    });

    // Clear plaintext from variable immediately
    password = '';
    console.log(`[OK] Admin user bootstrapped idempotently: ${admin.email} (${admin.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[ERROR]', err instanceof Error ? err.message : 'Admin bootstrap failed');
  process.exit(1);
});
