import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GAMES, readZhuyinStars } from '../app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('GAMES registry defines both zhuyin-play and tinytalk-pwa with relative entry paths', () => {
  assert.ok(GAMES['zhuyin-play']);
  assert.ok(GAMES['tinytalk-pwa']);
  assert.equal(GAMES['zhuyin-play'].entry, './games/zhuyin-play/index.html');
  assert.equal(GAMES['tinytalk-pwa'].entry, './games/tinytalk-pwa/index.html');
});

test('readZhuyinStars sums earned stars from zhuyin_play_state_v1 safely', () => {
  const mockStorage = {
    getItem(k) {
      if (k !== 'zhuyin_play_state_v1') return null;
      return JSON.stringify({
        schemaVersion: 1,
        progress: {
          zy_01: { stars: 3 },
          zy_02: { stars: 2 },
        },
      });
    },
  };
  assert.equal(readZhuyinStars(mockStorage), 5);
  assert.equal(readZhuyinStars({ getItem: () => 'bad-json' }), 0);
  assert.equal(readZhuyinStars(null), 0);
});

test('Hub manifest.json and icons are valid and use relative paths', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.start_url.startsWith('./'));
  assert.ok(manifest.scope.startsWith('./'));
  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('./'));
    const full = path.join(rootDir, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(full), `Missing icon: ${icon.src}`);
  }
});

test('Assembled _site bundle contains both embedded games when HUB_SITE_DIR is set', () => {
  const siteDir = process.env.HUB_SITE_DIR ? path.resolve(rootDir, process.env.HUB_SITE_DIR) : null;
  if (!siteDir) return;

  const required = [
    'index.html',
    'style.css',
    'app.js',
    'manifest.json',
    'sw.js',
    'games/zhuyin-play/index.html',
    'games/zhuyin-play/data/zhuyin_db.json',
    'games/zhuyin-play/assets/audio/zy_01.mp3',
    'games/tinytalk-pwa/index.html',
    'games/tinytalk-pwa/data/vocab_db.json',
  ];

  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(siteDir, rel)), `Missing assembled file: ${rel}`);
  }
});
