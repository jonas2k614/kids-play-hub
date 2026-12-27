import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getSymbolsForLevel,
  buildListeningQuestion,
  createListeningRound,
  createToneRideRound,
  createSpeakRound,
  generateMathChallenge,
} from '../games/zhuyin-play/js/game.js';
import { matchZhuyinWordSpeech } from '../games/zhuyin-play/js/speech.js';
import { ProgressStore, STORAGE_KEY, SCHEMA_VERSION } from '../games/zhuyin-play/js/storage.js';
import { ParticleSystem } from '../games/zhuyin-play/js/engine/particles.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const zhuyinDir = path.resolve(__dirname, '../games/zhuyin-play');
const db = JSON.parse(fs.readFileSync(path.join(zhuyinDir, 'data/zhuyin_db.json'), 'utf8'));

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

test('zhuyin_db.json contains 37 symbols (4 unique words each = 148), 5 tones, and 3 tone families', () => {
  assert.equal(db.symbols.length, 37);
  assert.equal(db.tones.length, 5);
  assert.equal(db.tone_families.length, 3);
  assert.equal(new Set(db.symbols.map((s) => s.id)).size, 37);

  let totalWords = 0;
  for (const sym of db.symbols) {
    assert.equal(sym.words.length, 4, `Expected 4 words for ${sym.id} (${sym.symbol})`);
    const uniqueWords = new Set(sym.words.map((w) => w.word));
    assert.equal(uniqueWords.size, 4, `Duplicate words found in ${sym.id}`);
    for (const w of sym.words) {
      assert.ok(w.word && w.zhuyin && w.emoji, `Incomplete word object in ${sym.id}`);
      assert.ok(
        w.zhuyin.includes(sym.symbol),
        `Word "${w.word}" (${w.zhuyin}) must contain target symbol ${sym.symbol}`,
      );
      totalWords += 1;
    }
  }
  assert.equal(totalWords, 148);
});

test('Listening Quiz Level 1 (3 cross-type options) and Level 3 (4 confusable options)', () => {
  const bo = db.symbols.find((s) => s.id === 'zy_01');
  const q1 = buildListeningQuestion(db.symbols, 1, bo);
  assert.equal(q1.options.length, 3);
  assert.ok(q1.options.filter((o) => o.id !== bo.id).every((d) => d.type !== bo.type));

  const zhi = db.symbols.find((s) => s.id === 'zy_15');
  const q3 = buildListeningQuestion(db.symbols, 3, zhi);
  assert.equal(q3.options.length, 4);
  const dIds = new Set(q3.options.filter((o) => o.id !== zhi.id).map((o) => o.id));
  for (const cId of zhi.confusables) assert.ok(dIds.has(cId));
});

test('Listening Quiz weakness-first weighting and Tone Ride 5-tone coverage', () => {
  const progress = {
    zy_01: { stars: 3, correctCount: 6, wrongCount: 0 },
    zy_03: { stars: 0, correctCount: 0, wrongCount: 4 },
  };
  const round = createListeningRound(db.symbols, 1, 5, Math.random, progress);
  assert.equal(round.length, 5);
  assert.ok(round.some((q) => q.target.id === 'zy_03'));

  const toneRound = createToneRideRound(db.tones, db.tone_families, 5);
  assert.equal(toneRound.length, 5);
  assert.equal(new Set(toneRound.map((q) => q.targetTone.id)).size, 5);
});

test('ProgressStore stars, backup JSON, ParticleSystem, and math challenge', () => {
  const mem = createMemoryStorage();
  const store = new ProgressStore(mem);
  store.recordAttempt('zy_01', true);
  const r2 = store.recordAttempt('zy_01', true);
  assert.equal(r2.entry.stars, 1);
  assert.equal(JSON.parse(mem.getItem(STORAGE_KEY)).schemaVersion, SCHEMA_VERSION);

  const ps = new ParticleSystem(null, 40);
  ps.emitCelebration(50, 50, 10);
  assert.equal(ps.getParticleCount(), 10);
  ps.update(2.0);
  assert.equal(ps.getParticleCount(), 0);

  const m = generateMathChallenge();
  assert.equal(m.answer, m.a + m.b);
});

test('all 201 Zhuyin hybrid audio MP3 files exist and are non-empty in monorepo', () => {
  const audioDir = path.join(zhuyinDir, 'assets/audio');
  const expected = ['encourage_retry.mp3'];
  for (const sym of db.symbols) {
    expected.push(`${sym.id}.mp3`);
    sym.words.forEach((_, idx) => {
      expected.push(`${sym.id}_w${idx + 1}.mp3`);
    });
  }
  for (const fam of db.tone_families) {
    for (const item of fam.items) expected.push(`${fam.id}_${item.toneId}.mp3`);
  }
  assert.equal(expected.length, 201);
  for (const f of expected) {
    const full = path.join(audioDir, f);
    assert.ok(fs.existsSync(full), `Missing ${f}`);
    assert.ok(fs.statSync(full).size > 500, `Audio file too small / corrupted: ${f}`);
  }
});

test('Zhuyin createSpeakRound and matchZhuyinWordSpeech handle exact, homophone, and wrong transcripts', () => {
  const round = createSpeakRound(db.symbols, 2, 5);
  assert.equal(round.length, 5);
  for (const q of round) {
    assert.ok(q.symbol && q.word && q.word.word);
    assert.ok(q.wordIndex >= 0 && q.wordIndex < 4);
  }

  const bo = db.symbols.find((s) => s.id === 'zy_01');
  assert.equal(matchZhuyinWordSpeech({ word: '餅乾' }, bo, ['餅乾']).matched, true);
  assert.equal(matchZhuyinWordSpeech({ word: '餅乾' }, bo, ['我要吃餅乾']).matched, true);
  assert.equal(matchZhuyinWordSpeech({ word: '包子' }, bo, ['包字']).matched, true);
  assert.equal(matchZhuyinWordSpeech({ word: '三明治' }, null, ['3明治']).matched, true);
  assert.equal(matchZhuyinWordSpeech({ word: '獅子' }, null, ['絲子']).matched, true);
  assert.equal(matchZhuyinWordSpeech({ word: '蘋果' }, null, ['飛機', '大象']).matched, false);
});
