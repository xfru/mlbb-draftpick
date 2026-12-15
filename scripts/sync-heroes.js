import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DATA_DIR = process.env.KG2_DATA_DIR || path.join(ROOT_DIR, 'data');
const ICONS_DIR = path.join(DATA_DIR, 'heroes', 'icons');
const PORTRAITS_DIR = path.join(DATA_DIR, 'heroes', 'portraits');
const HEROES_JSON = path.join(DATA_DIR, 'heroes.json');

const GMS_URL = 'https://api.gms.moontontech.com/api/gms/source/2669606/2756564';

function slugify(name, id) {
  const base = String(name || `hero-${id}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `hero-${id}`;
}

function getExtFromUrl(url, fallback = '.png') {
  try {
    const pathname = new URL(url).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return ext;
  } catch {}
  return fallback;
}

async function downloadFile(url, destPath, force = false) {
  if (!url) return false;
  if (!force && fs.existsSync(destPath) && fs.statSync(destPath).size > 500) {
    return true;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return true;
}

export async function syncOfficialHeroes(onProgress = null, force = false) {
  fs.mkdirSync(ICONS_DIR, { recursive: true });
  fs.mkdirSync(PORTRAITS_DIR, { recursive: true });

  const res = await fetch(GMS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageSize: 250, pageIndex: 1 })
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch GMS API: ${res.status}`);
  }

  const json = await res.json();
  const records = json?.data?.records || [];

  // Load existing custom heroes so we don't overwrite user-added heroes
  let existingCustom = [];
  if (fs.existsSync(HEROES_JSON)) {
    try {
      const prev = JSON.parse(fs.readFileSync(HEROES_JSON, 'utf-8'));
      existingCustom = prev.filter((h) => h.isCustom);
    } catch {}
  }

  const validRoles = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
  const items = [];

  // Concurrency pool of 12 downloads at a time
  let completed = 0;
  const concurrency = 12;
  let index = 0;

  async function worker() {
    while (index < records.length) {
      const currentIdx = index++;
      const rec = records[currentIdx];
      const heroObj = rec?.data?.hero?.data;
      if (!heroObj || !heroObj.name) continue;

      const heroId = Number(heroObj.heroid || rec?.data?.hero_id || currentIdx + 1);
      const name = String(heroObj.name).trim();
      const slug = `${heroId}-${slugify(name, heroId)}`;

      const rawRoles = Array.isArray(heroObj.sortlabel) ? heroObj.sortlabel : [];
      const roles = rawRoles
        .map((r) => String(r || '').trim())
        .filter((r) => validRoles.includes(r));
      if (roles.length === 0) roles.push('Fighter');

      const iconUrl = rec?.data?.head || heroObj.head || heroObj.squarehead;
      // Prioritize HD 500x500 / 520x500 full-scene painting or head_big instead of tiny 240x390 smallmap
      const portraitUrl =
        heroObj.painting || rec?.data?.head_big || rec?.data?.painting || heroObj.smallmap || iconUrl;

      const iconExt = getExtFromUrl(iconUrl, '.jpg');
      const portraitExt = getExtFromUrl(portraitUrl, '.png');

      const iconFilename = `${slug}${iconExt}`;
      const portraitFilename = `${slug}${portraitExt}`;

      const iconDest = path.join(ICONS_DIR, iconFilename);
      const portraitDest = path.join(PORTRAITS_DIR, portraitFilename);

      try {
        await downloadFile(iconUrl, iconDest, false);
      } catch (err) {
        console.warn(`Warning icon ${name}:`, err.message);
      }

      try {
        await downloadFile(portraitUrl, portraitDest, force);
        // Also keep legacy .png alias updated if portrait is .jpg/.webp so hardcoded .png paths get HD too
        if (portraitExt !== '.png') {
          const legacyPngDest = path.join(PORTRAITS_DIR, `${slug}.png`);
          if (fs.existsSync(portraitDest)) {
            fs.copyFileSync(portraitDest, legacyPngDest);
          }
        }
      } catch (err) {
        console.warn(`Warning portrait ${name}:`, err.message);
      }

      items.push({
        id: `mlbb-${heroId}`,
        heroId,
        name,
        roles,
        icon: `/heroes/icons/${iconFilename}`,
        portrait: `/heroes/portraits/${portraitFilename}`,
        isCustom: false
      });

      completed++;
      if (onProgress) onProgress(completed, records.length, name);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  // Deduplicate by heroId and merge custom heroes
  const byId = new Map();
  for (const h of items) byId.set(h.id, h);
  for (const c of existingCustom) byId.set(c.id, c);

  const merged = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  fs.writeFileSync(HEROES_JSON, JSON.stringify(merged, null, 2), 'utf-8');
  return { total: merged.length, official: items.length, custom: existingCustom.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const force = process.argv.includes('--force');
  console.log(`Downloading official MLBB heroes & HD portraits${force ? ' (FORCE UPGRADE)' : ''}...`);
  syncOfficialHeroes((done, total, name) => {
    if (done % 20 === 0 || done === total) {
      console.log(`  [${done}/${total}] Downloaded ${name}`);
    }
  }, force)
    .then((res) => {
      console.log(`Done! Saved ${res.total} heroes locally to data/heroes.json`);
    })
    .catch((err) => {
      console.error('Sync failed:', err);
      process.exit(1);
    });
}

