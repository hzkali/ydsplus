// Kelime veritabanı aracı.
//   node scripts/vocab.mjs check    → prisma/data/vocab/*.tsv dosyalarını denetler
//   node scripts/vocab.mjs import   → denetimden geçen kelimeleri vocab_cards tablosuna yükler (word'e göre upsert)
//
// TSV sütunları: word  pos  level  meaning_tr  example_en  example_tr
import 'dotenv/config';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const DIR = new URL('../prisma/data/vocab/', import.meta.url);
const POS = new Set(['n', 'v', 'adj', 'adv', 'prep', 'conj', 'pron', 'det', 'phr', 'int', 'num', 'modal']);
const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

// Düzensiz fiiller ve çoğullar: cümlede kökün kendisi geçmeyebilir
const IRREGULAR = {
  go: ['went', 'gone'], be: ['was', 'were', 'is', 'are', 'been', 'am'], have: ['has', 'had'], do: ['did', 'does', 'done'],
  buy: ['bought'], bring: ['brought'], think: ['thought'], teach: ['taught'], catch: ['caught'], seek: ['sought'],
  fight: ['fought'], see: ['saw', 'seen'], take: ['took', 'taken'], give: ['gave', 'given'], write: ['wrote', 'written'],
  run: ['ran'], begin: ['began', 'begun'], break: ['broke', 'broken'], choose: ['chose', 'chosen'], eat: ['ate', 'eaten'],
  fall: ['fell', 'fallen'], forget: ['forgot', 'forgotten'], get: ['got', 'gotten'], know: ['knew', 'known'],
  rise: ['rose', 'risen'], speak: ['spoke', 'spoken'], steal: ['stole', 'stolen'], wake: ['woke', 'woken'],
  wear: ['wore', 'worn'], drive: ['drove', 'driven'], ride: ['rode', 'ridden'], fly: ['flew', 'flown'],
  grow: ['grew', 'grown'], throw: ['threw', 'thrown'], draw: ['drew', 'drawn'], sing: ['sang', 'sung'],
  swim: ['swam', 'swum'], drink: ['drank', 'drunk'], sink: ['sank', 'sunk'], ring: ['rang', 'rung'],
  feel: ['felt'], keep: ['kept'], sleep: ['slept'], leave: ['left'], meet: ['met'], lead: ['led'], feed: ['fed'],
  hold: ['held'], stand: ['stood'], understand: ['understood'], find: ['found'], sell: ['sold'], tell: ['told'],
  lose: ['lost'], mean: ['meant'], send: ['sent'], spend: ['spent'], build: ['built'], lend: ['lent'], bend: ['bent'],
  pay: ['paid'], lay: ['laid'], say: ['said'], make: ['made'], hear: ['heard'], sit: ['sat'], win: ['won'],
  stick: ['stuck'], strike: ['struck'], hang: ['hung'], dig: ['dug'], shoot: ['shot'], light: ['lit'],
  bear: ['bore', 'born', 'borne'], tear: ['tore', 'torn'], swear: ['swore', 'sworn'], freeze: ['froze', 'frozen'],
  hide: ['hid', 'hidden'], bite: ['bit', 'bitten'], shake: ['shook', 'shaken'], forgive: ['forgave', 'forgiven'],
  child: ['children'], man: ['men'], woman: ['women'], person: ['people'], tooth: ['teeth'], foot: ['feet'],
  mouse: ['mice'], goose: ['geese'], criterion: ['criteria'], phenomenon: ['phenomena'], datum: ['data'],
  analysis: ['analyses'], hypothesis: ['hypotheses'], thesis: ['theses'], crisis: ['crises'], basis: ['bases'],
  leaf: ['leaves'], life: ['lives'], knife: ['knives'], wife: ['wives'], half: ['halves'], shelf: ['shelves'],
  wolf: ['wolves'], thief: ['thieves'], good: ['better', 'best'], bad: ['worse', 'worst'], far: ['further', 'farther'],
};

function stemOk(word, sentence) {
  const s = sentence.toLowerCase();
  const w = word.toLowerCase();
  // Phrasal verb: ilk kelime (fiil) ve parçacık ayrı ayrı geçmeli
  const parts = w.split(/\s+/);
  if (parts.length > 1) return parts.every((p) => stemOk(p, sentence));
  if (s.includes(w)) return true;
  if (IRREGULAR[w]?.some((f) => new RegExp(`\\b${f}\\b`).test(s))) return true;
  // Basit çekimler: -e/-y düşmesi, ünsüz ikizlenmesi
  const stems = [w, w.slice(0, -1), w.slice(0, -2), w.replace(/y$/, 'i'), w.replace(/ie$/, 'y')];
  return stems.some((st) => st.length >= 3 && s.includes(st));
}

export function load() {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.tsv')).sort();
  const rows = [];
  const problems = [];
  const seen = new Map();
  for (const f of files) {
    const lines = readFileSync(new URL(f, DIR), 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!line.trim() || line.startsWith('word\t') || line.startsWith('#')) return;
      const where = `${f}:${i + 1}`;
      const cols = line.split('\t').map((c) => c.trim());
      if (cols.length !== 6 || cols.some((c) => !c)) {
        problems.push({ where, kind: 'sütun', detail: `${cols.length} sütun: ${line.slice(0, 80)}` });
        return;
      }
      const [word, pos, level, meaningTr, example, exampleTr] = cols;
      const key = word.toLowerCase();
      if (!POS.has(pos)) problems.push({ where, kind: 'tür', detail: `${word}: ${pos}` });
      if (!LEVELS.has(level)) problems.push({ where, kind: 'seviye', detail: `${word}: ${level}` });
      if (seen.has(key)) {
        problems.push({ where, kind: 'tekrar', detail: `${word} (ilk: ${seen.get(key)})` });
        return;
      }
      if (!stemOk(word, example)) problems.push({ where, kind: 'cümlede-yok', detail: `${word} → ${example}` });
      seen.set(key, where);
      rows.push({ word, pos, level, meaningTr, example, exampleTr, file: f });
    });
  }
  return { files, rows, problems };
}

async function main() {
  const cmd = process.argv[2] ?? 'check';
  const { files, rows, problems } = load();
  const byKind = problems.reduce((m, p) => ((m[p.kind] = (m[p.kind] ?? 0) + 1), m), {});
  const byLevel = rows.reduce((m, r) => ((m[r.level] = (m[r.level] ?? 0) + 1), m), {});
  const byPos = rows.reduce((m, r) => ((m[r.pos] = (m[r.pos] ?? 0) + 1), m), {});
  console.log(`${files.length} dosya, ${rows.length} benzersiz kelime`);
  console.log('seviye:', JSON.stringify(byLevel));
  console.log('tür:', JSON.stringify(byPos));
  console.log('sorunlar:', JSON.stringify(byKind));
  const limit = Number(process.env.SHOW ?? 40);
  for (const p of problems.slice(0, limit)) console.log(`  [${p.kind}] ${p.where} ${p.detail}`);
  if (problems.length > limit) console.log(`  … +${problems.length - limit}`);

  if (cmd === 'import') {
    const blocking = problems.filter((p) => p.kind === 'sütun' || p.kind === 'tür' || p.kind === 'seviye');
    if (blocking.length) {
      console.error('Biçim hataları düzeltilmeden yükleme yapılmaz.');
      process.exit(1);
    }
    const { default: pg } = await import('pg');
    const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    const CHUNK = 500;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const values = [];
      const params = [];
      chunk.forEach((r, j) => {
        const b = j * 8;
        values.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8},'published')`);
        params.push(randomUUID(), r.word, r.pos, r.level, r.meaningTr, r.example, r.exampleTr, [r.level, r.pos]);
      });
      await db.query(
        `INSERT INTO vocab_cards (id, word, "partOfSpeech", level, "meaningTr", example, "exampleTr", tags, status)
         VALUES ${values.join(',')}
         ON CONFLICT (word) DO UPDATE SET "partOfSpeech"=EXCLUDED."partOfSpeech", level=EXCLUDED.level,
           "meaningTr"=EXCLUDED."meaningTr", example=EXCLUDED.example, "exampleTr"=EXCLUDED."exampleTr", tags=EXCLUDED.tags`,
        params,
      );
    }
    const { rows: [{ n }] } = await db.query('SELECT count(*)::int n FROM vocab_cards');
    console.log(`Yüklendi. vocab_cards: ${n} kayıt`);
    await db.end();
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('vocab.mjs')) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
