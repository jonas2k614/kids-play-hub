import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ROUND_LENGTH,
  buildQuizRound,
  pickOptions,
  getPromptSpeech,
  getCorrectSpeech,
  getWrongChoiceSpeech,
  getMasteryStatus,
} from '../games/tinytalk-pwa/js/game.js';
import { sanitizeState, SCHEMA_VERSION } from '../games/tinytalk-pwa/js/storage.js';
import { matchEnglishSpeech } from '../games/tinytalk-pwa/js/speech.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tinyTalkDir = path.resolve(__dirname, '../games/tinytalk-pwa');
const db = JSON.parse(fs.readFileSync(path.join(tinyTalkDir, 'data/vocab_db.json'), 'utf8'));
const swSource = fs.readFileSync(path.join(tinyTalkDir, 'sw.js'), 'utf8');

test('vocab_db.json v2.1.0 defines 14 unique categories and 120 unique items with valid references', () => {
  assert.equal(db.version, '2.1.0');
  assert.equal(db.categories.length, 14);
  assert.equal(db.items.length, 120);

  const catIds = new Set(db.categories.map((c) => c.id));
  assert.equal(catIds.size, 14);

  const itemIds = new Set(db.items.map((it) => it.id));
  assert.equal(itemIds.size, 120);

  for (const it of db.items) {
    assert.ok(catIds.has(it.category), `Unknown category ${it.category} on ${it.id}`);
    assert.ok([1, 2, 3].includes(it.level), `Invalid level ${it.level} on ${it.id}`);
    assert.ok(typeof it.word === 'string' && it.word.length > 0, `Empty word on ${it.id}`);
    assert.ok(typeof it.sentence === 'string' && it.sentence.length > 0, `Empty sentence on ${it.id}`);
    assert.ok(typeof it.fallbackEmoji === 'string' && it.fallbackEmoji.length > 0, `Empty emoji on ${it.id}`);
    assert.ok(Array.isArray(it.confusables) && it.confusables.length >= 3, `Need >= 3 confusables on ${it.id}`);
    for (const cid of it.confusables) {
      assert.notEqual(cid, it.id, `Self-confusable on ${it.id}`);
      assert.ok(itemIds.has(cid), `Dangling confusable ${cid} on ${it.id}`);
    }
  }
});

test('vocab_db.json achieves 26/26 A-Z phonics coverage and complete numbers 1-10', () => {
  const phonicsLetters = new Set(db.items.map((it) => (it.phonics || '').toUpperCase()));
  const missing = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((l) => !phonicsLetters.has(l));
  assert.deepEqual(missing, [], `Missing phonics letters: ${missing.join(', ')}`);

  const numberWords = db.items.filter((it) => it.category === 'numbers').map((it) => it.word);
  for (const expected of ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']) {
    assert.ok(numberWords.includes(expected), `Missing number word: ${expected}`);
  }
});

test('all 120 TinyTalk illustrations (94 storybook WebPs + 26 vector SVGs) exist and are precached in sw.js', () => {
  const svgCategories = new Set(['colors', 'numbers', 'shapes']);
  let webpCount = 0;
  let svgCount = 0;

  for (const it of db.items) {
    const expectSvg = svgCategories.has(it.category);
    const fullPath = path.join(tinyTalkDir, it.image.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(fullPath), `Missing image asset: ${it.image}`);
    assert.ok(swSource.includes(`'${it.image}'`), `Image not listed in sw.js PRECACHE_ASSETS: ${it.image}`);

    if (expectSvg) {
      assert.ok(it.image.startsWith('./assets/images/') && it.image.endsWith('.svg'), `Expected SVG for ${it.id}: ${it.image}`);
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(content.includes('<svg') && content.includes('</svg>'), `Invalid SVG markup: ${it.image}`);
      svgCount += 1;
    } else {
      assert.ok(it.image.startsWith('./assets/images/') && it.image.endsWith('.webp'), `Expected WebP for ${it.id}: ${it.image}`);
      const header = fs.readFileSync(fullPath).subarray(0, 12);
      assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid RIFF header: ${it.image}`);
      assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP', `Invalid WEBP signature: ${it.image}`);
      webpCount += 1;
    }
  }

  assert.equal(webpCount, 94);
  assert.equal(svgCount, 26);
});

test('TinyTalk quiz engine builds valid rounds and enforces unique initial letters in phonics mode', () => {
  for (const cat of db.categories) {
    const listenRound = buildQuizRound({
      items: db.items,
      categoryId: cat.id,
      mode: 'listen',
      optionCount: 4,
      roundSize: ROUND_LENGTH,
    });
    assert.equal(listenRound.length, ROUND_LENGTH);
    assert.equal(new Set(listenRound.map((q) => q.target.id)).size, ROUND_LENGTH);
  }

  for (const item of db.items) {
    const opts = pickOptions(item, db.items, 4, 'phonics');
    assert.equal(opts.length, 4);
    assert.ok(opts.some((o) => o.id === item.id));
    const targetLetter = item.phonics.toUpperCase();
    for (const distractor of opts.filter((o) => o.id !== item.id)) {
      assert.notEqual(
        distractor.phonics.toUpperCase(),
        targetLetter,
        `Phonics distractor ${distractor.id} shares letter ${targetLetter} with ${item.id}`,
      );
    }
  }

  const sample = db.items[0];
  const other = db.items[1];
  assert.equal(getPromptSpeech(sample, 'listen'), `Where is the ${sample.word}?`);
  assert.equal(getPromptSpeech(sample, 'phonics'), `${sample.phonics} is for?`);
  assert.equal(getPromptSpeech(sample, 'sentence'), sample.sentence);
  assert.ok(getCorrectSpeech(sample, 'phonics').includes(sample.word));
  assert.equal(getWrongChoiceSpeech(other, sample, 'listen', false), `That is ${other.word}! Try again!`);
  assert.equal(getWrongChoiceSpeech(other, sample, 'phonics', false), `That is ${other.word}, ${other.phonics}! Try again!`);
  assert.equal(
    getWrongChoiceSpeech(other, sample, 'listen', true),
    `That is ${other.word}! Try again! Where is the ${sample.word}?`,
  );
  assert.equal(getMasteryStatus({ seen: 3, correct: 3, streak: 3 }).code, 'mastered');
});

test('TinyTalk sanitizeState preserves legacy v1 localStorage progress seamlessly on v2.0.0 catalog', () => {
  const validIds = db.items.map((it) => it.id);
  const legacyState = {
    schemaVersion: 1,
    settings: { ageLevel: 2, speechRate: 0.85, soundEffects: true, optionCount: 3 },
    stats: {
      totalStars: 42,
      crowns: 1,
      unlockedStickers: ['fruit_apple', 'animal_dog', 'number_six', 'obsolete_removed_id'],
    },
    mastery: {
      fruit_apple: { seen: 5, correct: 5, streak: 4, lastPlayedAt: '2026-01-01T00:00:00.000Z' },
      animal_dog: { seen: 2, correct: 1, streak: 0, lastPlayedAt: '2026-01-01T00:00:00.000Z' },
    },
  };

  const sanitized = sanitizeState(legacyState, validIds);
  assert.equal(sanitized.schemaVersion, SCHEMA_VERSION);
  assert.equal(sanitized.stats.totalStars, 42);
  assert.equal(sanitized.stats.crowns, 1);
  assert.deepEqual(sanitized.stats.unlockedStickers, ['fruit_apple', 'animal_dog', 'number_six']);
  assert.equal(sanitized.mastery.fruit_apple.streak, 4);
  assert.equal(sanitized.mastery.animal_dog.correct, 1);
});

test('TinyTalk matchEnglishSpeech supports exact, phrase, homophone, plural, fuzzy, and rejects wrong words', () => {
  assert.equal(matchEnglishSpeech('Apple', ['apple']).matched, true);
  assert.equal(matchEnglishSpeech('Apple', ['I see an apples']).matched, true);
  assert.equal(matchEnglishSpeech('Two', ['2']).matched, true);
  assert.equal(matchEnglishSpeech('Three', ['tree']).matched, true);
  assert.equal(matchEnglishSpeech('Ice Cream', ['ice cream']).matched, true);
  assert.equal(matchEnglishSpeech('Yo-yo', ['yo yo']).matched, true);
  assert.equal(matchEnglishSpeech('Rabbit', ['wabbit']).matched, true);
  assert.equal(matchEnglishSpeech('Elephant', ['elefant']).matched, true);
  assert.equal(matchEnglishSpeech('Apple', ['banana', 'car']).matched, false);
  assert.equal(matchEnglishSpeech('Cat', ['dog']).matched, false);
});
