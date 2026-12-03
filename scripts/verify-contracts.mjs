import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(full)));
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  // 1. Verify tsconfig.json isolates backend/
  const tsconfigRaw = await readFile(join(root, 'tsconfig.json'), 'utf8');
  const tsconfig = JSON.parse(tsconfigRaw);
  assert.equal(
    Array.isArray(tsconfig.exclude) && tsconfig.exclude.includes('backend'),
    true,
    'Root tsconfig.json must exclude "backend"',
  );

  // 2. Verify zero direct imports from backend/ inside Next.js src/
  const srcFiles = await walkFiles(join(root, 'src'));
  for (const file of srcFiles) {
    const content = await readFile(file, 'utf8');
    assert.doesNotMatch(
      content,
      /from\s+['"][^'"]*backend\//,
      `Frontend file ${file} must not import directly from backend/`,
    );
  }

  // 3. Verify proxy.ts excludes /backend alongside /api
  const proxyRaw = await readFile(join(root, 'src/proxy.ts'), 'utf8');
  assert.match(proxyRaw, /backend/, 'src/proxy.ts matcher must exclude /backend routes');

  // 4. Verify DTO contract field alignment between frontend contracts.ts and backend modules
  const feContracts = await readFile(join(root, 'src/lib/api/contracts.ts'), 'utf8');
  const beNews = await readFile(join(root, 'backend/src/news/news.module.ts'), 'utf8');
  const beMedia = await readFile(join(root, 'backend/src/media/media.module.ts'), 'utf8');
  const beContent = await readFile(join(root, 'backend/src/content/content.module.ts'), 'utf8');

  for (const field of ['id', 'title', 'facebookUrl', 'createdAt', 'updatedAt']) {
    assert.match(feContracts, new RegExp(`\\b${field}:`), `Frontend contract missing FacebookPost.${field}`);
    assert.match(beNews, new RegExp(`\\b${field}:`), `Backend DTO missing FacebookPost.${field}`);
  }

  for (const field of ['id', 'url', 'objectKey', 'mimeType', 'sizeBytes', 'width', 'height', 'inUseCount']) {
    assert.match(feContracts, new RegExp(`\\b${field}:`), `Frontend contract missing MediaAsset.${field}`);
    assert.match(beMedia, new RegExp(`\\b${field}:`), `Backend DTO missing MediaAsset.${field}`);
  }

  for (const field of ['slotKey', 'defaultUrl', 'mediaId', 'customUrl', 'effectiveUrl']) {
    assert.match(feContracts, new RegExp(`\\b${field}:`), `Frontend contract missing SectionSlot.${field}`);
    assert.match(beContent, new RegExp(`\\b${field}:`), `Backend DTO missing SectionSlot.${field}`);
  }

  console.log('[PASS] Frontend/Backend isolation & DTO contract checks passed.');
}

await main();
