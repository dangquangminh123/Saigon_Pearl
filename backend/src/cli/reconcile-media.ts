import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';
import { loadEnvConfig } from '../config/env.config';

async function main(): Promise<void> {
  const env = loadEnvConfig(process.env);
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for media reconciliation.');
  }

  const prisma = new PrismaClient();
  const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const staleCutoff = new Date(Date.now() - 30 * 60 * 1000); // > 30 mins old
    const candidates = await prisma.mediaAsset.findMany({
      where: {
        OR: [
          { state: 'DELETING' },
          { state: 'FAILED' },
          { state: 'PENDING', createdAt: { lt: staleCutoff } },
        ],
      },
      include: {
        _count: { select: { sectionLinks: true } },
      },
      take: 200,
    });

    let cleaned = 0;
    for (const asset of candidates) {
      if (asset._count.sectionLinks > 0) continue;

      const { error } = await supabase.storage.from(asset.bucket).remove([asset.objectKey]);
      if (!error) {
        await prisma.mediaAsset.delete({ where: { id: asset.id } });
        cleaned += 1;
      }
    }

    console.log(`[OK] Media reconciliation complete. Cleaned ${cleaned}/${candidates.length} stale records.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[ERROR]', err instanceof Error ? err.message : 'Media reconciliation failed');
  process.exit(1);
});
