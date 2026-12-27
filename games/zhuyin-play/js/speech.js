/**
 * Zhuyin Play Taiwan Mandarin (zh-TW) Speech Recognition & Child-Friendly Matcher
 * - Uses browser Web Speech API (SpeechRecognition / webkitSpeechRecognition, zh-TW)
 * - Matches target example words (e.g. 爸爸, 餅乾, 蘋果) with homophone & preschool articulation tolerance
 * - Pure frontend, zero backend, graceful fallback when offline or unsupported
 */

const DIGIT_TO_ZH = {
  0: '零',
  1: '一',
  2: '二',
  3: '三',
  4: '四',
  5: '五',
  6: '六',
  7: '七',
  8: '八',
  9: '九',
};

// Common zh-TW ASR homophones & preschool child pronunciation variants for our 148 example words
const WORD_ALIASES = {
  爸爸: ['把拔', '爸比', '叭叭', '巴拉'],
  包子: ['包字', '報紙'],
  餅乾: ['餅干', '冰乾'],
  杯子: ['背字', '卑子'],
  蘋果: ['平果', '品果'],
  葡萄: ['普桃', '葡陶'],
  螃蟹: ['旁蟹', '龐蟹'],
  泡泡: ['抱抱', '跑跑'],
  媽媽: ['麻麻', '馬麻'],
  貓咪: ['毛咪', '貓米'],
  蜜蜂: ['密蜂', '秘峰'],
  帽子: ['冒子', '毛子'],
  飛機: ['飛雞', '飛積'],
  番茄: ['番切', '翻茄'],
  房子: ['防子', '方子'],
  風車: ['蜂車', '封車'],
  大象: ['大相', '大像'],
  蛋糕: ['但糕', '淡糕'],
  豆漿: ['豆將', '鬥漿'],
  地瓜: ['第瓜', '弟瓜'],
  兔子: ['吐子', '土子'],
  太陽: ['太羊', '台陽'],
  糖果: ['堂果', '唐果'],
  湯匙: ['湯池', '湯持'],
  牛奶: ['留奶', '流奶'],
  檸檬: ['林檬', '靈檬'],
  南瓜: ['藍瓜', '難瓜'],
  鳥兒: ['小鳥', '鳥二'],
  老虎: ['老胡', '腦虎'],
  梨子: ['李子', '離子', '例子'],
  蠟筆: ['拉筆', '辣筆'],
  輪船: ['論船', '倫船'],
  狗狗: ['小狗', '勾勾'],
  哥哥: ['割割', '歌歌'],
  公車: ['工車', '宮車'],
  菇菇: ['姑姑', '咕咕', '香菇'],
  恐龍: ['孔龍', '空龍'],
  卡片: ['卡便', '卡騙'],
  褲子: ['庫子', '苦子'],
  口罩: ['口照', '口找'],
  猴子: ['厚子', '侯子'],
  花朵: ['花多', '畫朵'],
  蝴蝶: ['胡蝶', '湖蝶'],
  火車: ['貨車', '活車'],
  雞蛋: ['機蛋', '基蛋'],
  橘子: ['菊子', '局子'],
  剪刀: ['簡刀', '減刀'],
  積木: ['機木', '基木'],
  氣球: ['汽球', '起球'],
  企鵝: ['起鵝', '氣鵝'],
  鉛筆: ['千筆', '前筆'],
  青蛙: ['清蛙', '輕蛙'],
  西瓜: ['希瓜', '吸瓜'],
  星星: ['心心', '新新', '猩猩'],
  香蕉: ['香焦', '相交'],
  鞋子: ['寫子', '斜子'],
  豬豬: ['朱朱', '珠珠', '小豬'],
  蜘蛛: ['知豬', '之珠', '知珠'],
  枕頭: ['真頭', '診頭'],
  竹子: ['主子', '煮子', '足子'],
  車車: ['扯扯', '側側', '小車'],
  吃飯: ['次飯', '癡飯'],
  超人: ['草人', '炒人'],
  叉子: ['茶子', '擦子'],
  獅子: ['師子', '詩子', '私子', '絲子'],
  樹葉: ['書頁', '數葉', '素葉'],
  書包: ['蘇包', '舒包'],
  手錶: ['手表', '首表', '搜錶'],
  日曆: ['日立', '日力'],
  肉排: ['漏排', '柔排'],
  熱狗: ['樂狗', '惹狗'],
  乳牛: ['魯牛', '如牛'],
  嘴巴: ['最巴', '追巴'],
  早上: ['找上', '早商'],
  粽子: ['中子', '重子', '種子'],
  足球: ['竹球', '主球'],
  草莓: ['吵莓', '超莓'],
  彩虹: ['采紅', '財紅', '才紅'],
  刺蝟: ['次位', '詞彙', '吃味'],
  餐盤: ['產盤', '參盤'],
  森林: ['身林', '深林', '申林'],
  鬆餅: ['松餅', '送餅'],
  三明治: ['三明志', '山明治', '三民治'],
  絲瓜: ['師瓜', '濕瓜', '詩瓜'],
  衣服: ['一服', '醫服', '依服'],
  椅子: ['以子', '已子', '一子'],
  醫生: ['一生', '一身'],
  櫻桃: ['英桃', '鷹桃'],
  烏龜: ['屋龜', '無龜', '五龜'],
  屋子: ['無子', '五子', '物子'],
  襪子: ['瓦子', '蛙子'],
  無尾熊: ['五尾熊', '吳尾熊'],
  魚兒: ['小魚', '余兒', '雨兒'],
  雨傘: ['語傘', '宇傘', '與傘'],
  玉米: ['預米', '育米', '遇米'],
  月亮: ['樂亮', '約亮'],
  鴨子: ['壓子', '牙子', '雅子'],
  阿姨: ['阿一', '阿移'],
  娃娃: ['挖挖', '瓦瓦'],
  馬車: ['媽車', '麻車'],
  喔喔雞: ['哦哦雞', '公雞', '喔喔機'],
  蘿蔔: ['羅蔔', '羅伯', '紅蘿蔔'],
  菠菜: ['波菜', '播菜', '玻菜'],
  蘑菇: ['魔菇', '摩菇', '模菇'],
  白鵝: ['白額', '白俄'],
  鱷魚: ['餓魚', '惡魚', '額魚'],
  可樂: ['克樂', '客樂'],
  唱歌: ['常歌', '長歌'],
  爺爺: ['葉葉', '夜夜'],
  椰子: ['葉子', '野子', '爺子'],
  愛心: ['艾心', '哀心'],
  白菜: ['白財', '百菜'],
  海豚: ['海屯', '海臀'],
  奶瓶: ['乃瓶', '耐瓶'],
  飛鳥: ['非鳥', '肥鳥'],
  妹妹: ['美美', '梅梅'],
  梅子: ['美子', '妹子', '沒子'],
  小貓: ['小毛', '笑貓'],
  桃子: ['逃子', '陶子', '淘子'],
  毛巾: ['貓巾', '冒巾'],
  海鷗: ['海歐', '海偶'],
  豆子: ['鬥子', '逗子', '抖子'],
  小狗: ['小勾', '笑狗'],
  蓮藕: ['連偶', '臉偶'],
  晚安: ['碗安', '玩安'],
  飯糰: ['飯團', '反糰'],
  藍莓: ['蘭莓', '難莓'],
  山羊: ['三羊', '善羊'],
  門把: ['悶把', '們把'],
  盆栽: ['噴栽', '朋栽'],
  粉紅: ['分紅', '紛紅'],
  湯圓: ['糖圓', '堂圓'],
  長頸鹿: ['長景鹿', '常頸鹿'],
  風箏: ['風爭', '風正', '蜂箏'],
  燈籠: ['等籠', '登龍'],
  冷氣: ['能氣', '愣氣'],
  耳朵: ['二朵', '兒朵'],
  兒童: ['而同', '二童'],
  花兒: ['小花', '花二'],
};

export function normalizeMandarin(text) {
  return String(text || '')
    .trim()
    .replace(/[0-9]/g, (d) => DIGIT_TO_ZH[d] || d)
    .replace(/[\s，。！？、,.!?~～「」『』（）()]+/g, '');
}

/**
 * Evaluates whether any zh-TW transcript matches the target Zhuyin example word.
 * Returns { matched: boolean, heard: string, matchType: 'exact' | 'alias' | 'partial' | 'none' }.
 */
export function matchZhuyinWordSpeech(wordObj, symbolObj, transcripts) {
  const list = Array.isArray(transcripts) ? transcripts : [transcripts];
  const cleaned = list.map((t) => String(t || '').trim()).filter(Boolean);
  const primaryHeard = cleaned[0] || '';
  const targetWord = wordObj?.word || '';

  if (!primaryHeard || !targetWord) {
    return { matched: false, heard: primaryHeard, matchType: 'none' };
  }

  const targetNorm = normalizeMandarin(targetWord);
  const aliases = (WORD_ALIASES[targetWord] || []).map(normalizeMandarin);

  // 1. Exact or phrase-contained match
  for (const raw of cleaned) {
    const norm = normalizeMandarin(raw);
    if (!norm) continue;
    if (norm === targetNorm || norm.includes(targetNorm)) {
      return { matched: true, heard: raw, matchType: 'exact' };
    }
  }

  // 2. Curated homophone & child articulation alias match
  for (const raw of cleaned) {
    const norm = normalizeMandarin(raw);
    if (!norm) continue;
    for (const alias of aliases) {
      if (alias && (norm === alias || norm.includes(alias))) {
        return { matched: true, heard: raw, matchType: 'alias' };
      }
    }
  }

  // 3. Gentle character overlap for 3+ char words (e.g. 2 out of 3 chars match)
  //    or 2-char words where the distinctive first character matches and length is 2
  const targetChars = Array.from(targetNorm);
  if (targetChars.length >= 3) {
    for (const raw of cleaned) {
      const norm = normalizeMandarin(raw);
      const hits = targetChars.filter((ch) => norm.includes(ch)).length;
      if (hits >= 2) {
        return { matched: true, heard: raw, matchType: 'partial' };
      }
    }
  } else if (targetChars.length === 2) {
    const [c1, c2] = targetChars;
    const isReduplicated = c1 === c2;
    for (const raw of cleaned) {
      const norm = normalizeMandarin(raw);
      if (isReduplicated && norm.includes(c1)) {
        return { matched: true, heard: raw, matchType: 'partial' };
      }
      // For suffix "子" words (e.g. 包子/兔子/梨子/杯子/帽子), matching the distinctive stem + 2 chars is a strong match
      if (c2 === '子' && norm.length === 2 && norm.startsWith(c1)) {
        return { matched: true, heard: raw, matchType: 'partial' };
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

export class ZhuyinSpeechRecognizer {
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
    rec.lang = 'zh-TW';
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
