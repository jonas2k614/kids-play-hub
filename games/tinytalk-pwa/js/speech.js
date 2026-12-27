/**
 * TinyTalk English Speech Recognition & Child-Friendly Pronunciation Matcher
 * - Uses browser Web Speech API (SpeechRecognition / webkitSpeechRecognition, en-US)
 * - Pure frontend, zero backend, graceful fallback when unsupported or offline
 * - Preschool-tolerant matching: homophones, digit conversions, plurals, and bounded edit distance
 */

const ENGLISH_ALIASES = {
  one: ['1', 'won', 'wan'],
  two: ['2', 'to', 'too', 'tu'],
  three: ['3', 'tree', 'free'],
  four: ['4', 'for', 'fore'],
  five: ['5', 'fife'],
  six: ['6', 'sex', 'sicks'],
  seven: ['7'],
  eight: ['8', 'ate'],
  nine: ['9'],
  ten: ['10', 'tin'],
  red: ['read'],
  blue: ['blew'],
  sun: ['son'],
  eye: ['i', 'aye', 'eyes'],
  ear: ['ears', 'here', 'year'],
  bear: ['bare', 'pear'],
  flower: ['flour'],
  van: ['fan', 'ban'],
  vest: ['best', 'west'],
  yoyo: ['yo yo', 'yo-yo', 'yo'],
  icecream: ['ice cream', 'i scream'],
  firetruck: ['fire truck', 'truck'],
  teeth: ['tooth', 'teef'],
  shoes: ['shoe'],
  socks: ['sock'],
  pants: ['pant'],
  blocks: ['block'],
  rabbit: ['wabbit'],
  xylophone: ['silophone', 'zylophone', 'phone'],
  zebra: ['zeebra', 'debra'],
  quilt: ['built', 'guilt'],
  mom: ['mum', 'mommy', 'mama'],
  dad: ['daddy', 'dada'],
  grandma: ['grandmother', 'gramma', 'nana'],
  grandpa: ['grandfather', 'grampa', 'papa'],
  teddy: ['teddy bear', 'bear'],
  plane: ['airplane', 'plain'],
  boat: ['sailboat', 'ship'],
};

export function normalizeEnglish(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function getWordVariants(targetWord) {
  const norm = normalizeEnglish(targetWord);
  const compact = norm.replace(/\s+/g, '');
  const variants = new Set([norm, compact]);

  // Add simple plural/singular forms
  if (compact.endsWith('s') && compact.length > 3) {
    variants.add(compact.slice(0, -1));
  } else if (compact.length >= 3) {
    variants.add(`${compact}s`);
    variants.add(`${compact}es`);
  }

  for (const alias of ENGLISH_ALIASES[compact] || []) {
    variants.add(normalizeEnglish(alias));
    variants.add(normalizeEnglish(alias).replace(/\s+/g, ''));
  }

  return Array.from(variants).filter(Boolean);
}

/**
 * Evaluates whether any recognized speech transcript matches the target English word.
 * Returns { matched: boolean, heard: string, matchType: 'exact' | 'alias' | 'fuzzy' | 'none' }.
 */
export function matchEnglishSpeech(targetWord, transcripts) {
  const list = Array.isArray(transcripts) ? transcripts : [transcripts];
  const cleaned = list.map((t) => String(t || '').trim()).filter(Boolean);
  const primaryHeard = cleaned[0] || '';
  if (!primaryHeard || !targetWord) {
    return { matched: false, heard: primaryHeard, matchType: 'none' };
  }

  const targetNorm = normalizeEnglish(targetWord);
  const targetCompact = targetNorm.replace(/\s+/g, '');
  const variants = getWordVariants(targetWord);

  // 1. Exact or phrase-contained match across all alternatives
  for (const raw of cleaned) {
    const norm = normalizeEnglish(raw);
    const compact = norm.replace(/\s+/g, '');
    const tokens = norm.split(' ').filter(Boolean);

    if (norm === targetNorm || compact === targetCompact || tokens.includes(targetCompact)) {
      return { matched: true, heard: raw, matchType: 'exact' };
    }
    for (const v of variants) {
      if (norm === v || compact === v || tokens.includes(v)) {
        return { matched: true, heard: raw, matchType: 'alias' };
      }
      if (v.includes(' ') && norm.includes(v)) {
        return { matched: true, heard: raw, matchType: 'alias' };
      }
    }
  }

  // 2. Preschool fuzzy phonetic tolerance via bounded Levenshtein distance
  const maxDist = targetCompact.length >= 6 ? 2 : targetCompact.length >= 4 ? 1 : 0;
  if (maxDist > 0) {
    for (const raw of cleaned) {
      const norm = normalizeEnglish(raw);
      const tokens = norm.split(' ').filter(Boolean);
      const candidates = [norm.replace(/\s+/g, ''), ...tokens];
      for (const cand of candidates) {
        if (cand.length < 3) continue;
        if (levenshtein(cand, targetCompact) <= maxDist) {
          return { matched: true, heard: raw, matchType: 'fuzzy' };
        }
      }
    }
  }

  return { matched: false, heard: primaryHeard, matchType: 'none' };
}

export function getSpeechRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionCtor());
}

export class EnglishSpeechRecognizer {
  constructor() {
    this.recognition = null;
    this.listening = false;
    this.timeoutId = null;
  }

  isListening() {
    return this.listening;
  }

  stop() {
    this.listening = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.recognition) {
      const rec = this.recognition;
      this.recognition = null;
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {
        // Ignore abort errors
      }
    }
  }

  /**
   * Starts a single-utterance en-US recognition session.
   * Callbacks: { onStart, onInterim(text), onResult(transcripts), onError(code), onEnd }
   */
  start({ onStart, onInterim, onResult, onError, onEnd, timeoutMs = 6500 } = {}) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onError?.('unsupported');
      return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      onError?.('offline');
      return false;
    }

    this.stop();

    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 5;

    let settled = false;
    let lastInterim = '';

    const finish = () => {
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      this.listening = false;
      if (this.recognition === rec) {
        this.recognition = null;
      }
      onEnd?.();
    };

    rec.onstart = () => {
      this.listening = true;
      onStart?.();
    };

    rec.onresult = (event) => {
      const result = event.results?.[event.results.length - 1];
      if (!result) return;
      const alts = [];
      for (let i = 0; i < result.length; i += 1) {
        const t = result[i]?.transcript?.trim();
        if (t) alts.push(t);
      }
      if (!alts.length) return;

      if (result.isFinal) {
        settled = true;
        onResult?.(alts);
        finish();
      } else {
        lastInterim = alts[0];
        onInterim?.(lastInterim);
      }
    };

    rec.onerror = (event) => {
      if (settled) return;
      settled = true;
      const errCode = event?.error || 'unknown';
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
        onError?.('not-allowed');
      } else if (errCode === 'network') {
        onError?.('network');
      } else if (errCode === 'no-speech' || errCode === 'aborted') {
        if (lastInterim) {
          onResult?.([lastInterim]);
        } else {
          onError?.('no-speech');
        }
      } else {
        onError?.(errCode);
      }
      finish();
    };

    rec.onend = () => {
      if (!settled) {
        settled = true;
        if (lastInterim) {
          onResult?.([lastInterim]);
        } else {
          onError?.('no-speech');
        }
      }
      finish();
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.recognition = null;
      onError?.('start-failed');
      return false;
    }

    this.timeoutId = setTimeout(() => {
      if (!settled && this.recognition === rec) {
        try {
          rec.stop();
        } catch {
          this.stop();
          onError?.('no-speech');
        }
      }
    }, timeoutMs);

    return true;
  }
}
