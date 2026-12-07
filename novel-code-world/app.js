/**
 * Potato Cat Encrypted Reader — 浏览器端 Web Crypto 解密与阅读引擎（零外部依赖）
 */

const BOOK_SLUG = document.body.dataset.bookSlug || 'novel';
const DATA_HASH = document.body.dataset.dataHash || '';

// 按书籍隔离口令与阅读进度，偏好设置全局共享
const KEY_PASSPHRASE = `pcr:${BOOK_SLUG}:passphrase`;
const KEY_PROGRESS = `pcr:${BOOK_SLUG}:progress`;
const KEY_PREFS = 'pcr:prefs';

const DEFAULT_PREFS = {
  theme: 'day',
  font: 'serif',
  fontSize: 18,
  lineHeight: 1.95,
};

const LANG_META = {
  cpp: { label: 'C++', badge: '武序译文' },
  c: { label: 'C', badge: '武序译文' },
  java: { label: 'Java', badge: '武序译文' },
  haskell: { label: 'Haskell', badge: '武序译文' },
  hs: { label: 'Haskell', badge: '武序译文' },
  python: { label: 'Python', badge: '武序译文' },
  py: { label: 'Python', badge: '武序译文' },
  erlang: { label: 'Erlang', badge: '武序译文' },
  erl: { label: 'Erlang', badge: '武序译文' },
  rust: { label: 'Rust', badge: '武序译文' },
  rs: { label: 'Rust', badge: '武序译文' },
  go: { label: 'Go', badge: '武序译文' },
  cobol: { label: 'COBOL', badge: '武序译文' },
  cob: { label: 'COBOL', badge: '武序译文' },
};

const LANG_KEYWORDS = {
  cpp: new Set([
    'alignas', 'alignof', 'auto', 'bool', 'break', 'case', 'catch', 'char', 'class',
    'const', 'constexpr', 'continue', 'default', 'delete', 'do', 'double', 'else',
    'enum', 'explicit', 'extern', 'false', 'float', 'for', 'friend', 'goto', 'if',
    'inline', 'int', 'long', 'mutable', 'namespace', 'new', 'noexcept', 'nullptr',
    'operator', 'private', 'protected', 'public', 'return', 'short', 'signed',
    'sizeof', 'static', 'struct', 'switch', 'template', 'this', 'throw', 'true',
    'try', 'typedef', 'typename', 'union', 'unsigned', 'using', 'virtual', 'void',
    'volatile', 'while', 'override', 'final', 'size_t', 'uint32_t', 'int32_t',
  ]),
  java: new Set([
    'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char',
    'class', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extends',
    'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof',
    'int', 'interface', 'long', 'new', 'null', 'package', 'private', 'protected',
    'public', 'return', 'short', 'static', 'super', 'switch', 'synchronized',
    'this', 'throw', 'throws', 'try', 'var', 'void', 'while', 'true', 'false', 'record',
  ]),
  haskell: new Set([
    'case', 'class', 'data', 'default', 'deriving', 'do', 'else', 'forall', 'if',
    'import', 'in', 'infix', 'infixl', 'infixr', 'instance', 'let', 'module',
    'newtype', 'of', 'qualified', 'then', 'type', 'where', 'True', 'False', 'Just', 'Nothing',
  ]),
  python: new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def',
    'del', 'elif', 'else', 'except', 'False', 'finally', 'for', 'from', 'global',
    'if', 'import', 'in', 'is', 'lambda', 'None', 'nonlocal', 'not', 'or', 'pass',
    'raise', 'return', 'True', 'try', 'while', 'with', 'yield', 'match', 'case',
  ]),
  erlang: new Set([
    'after', 'and', 'andalso', 'band', 'begin', 'bnot', 'bor', 'bsl', 'bsr', 'bxor',
    'case', 'catch', 'cond', 'div', 'end', 'fun', 'if', 'let', 'not', 'of', 'or',
    'orelse', 'receive', 'rem', 'try', 'when', 'xor', 'true', 'false', 'ok', 'error',
  ]),
  rust: new Set([
    'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else',
    'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop',
    'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self', 'static',
    'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while',
    'Option', 'Result', 'Some', 'None', 'Ok', 'Err', 'Mutex', 'Arc', 'Box', 'Vec',
  ]),
  go: new Set([
    'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
    'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map',
    'package', 'range', 'return', 'select', 'struct', 'switch', 'type', 'var',
    'true', 'false', 'nil', 'error', 'string', 'int', 'bool', 'byte', 'make', 'close',
  ]),
  cobol: new Set([
    'IDENTIFICATION', 'ENVIRONMENT', 'DATA', 'PROCEDURE', 'DIVISION', 'SECTION',
    'WORKING-STORAGE', 'FILE', 'FD', 'PIC', 'PICTURE', 'VALUE', 'MOVE', 'TO',
    'PERFORM', 'UNTIL', 'IF', 'THEN', 'ELSE', 'END-IF', 'READ', 'WRITE', 'OPEN',
    'CLOSE', 'DISPLAY', 'STOP', 'RUN', 'COMPUTE', 'ADD', 'SUBTRACT', 'GIVING',
    'COPY', 'REDEFINES', 'OCCURS', 'TIMES', 'EVALUATE', 'WHEN', 'END-EVALUATE',
    'EXIT', 'CALL', 'USING', 'RETURNING', 'NOT', 'AND', 'OR', 'ZERO', 'SPACES',
  ]),
};

const state = {
  encBytes: null,
  book: null,
  currentIndex: 0,
  prefs: loadPrefs(),
  tocOpen: false,
  settingsOpen: false,
};

// DOM 引用
const els = {
  lockScreen: document.getElementById('lock-screen'),
  lockCard: document.querySelector('.lock-card'),
  unlockForm: document.getElementById('unlock-form'),
  passInput: document.getElementById('passphrase-input'),
  toggleVisBtn: document.getElementById('toggle-visibility'),
  rememberCheckbox: document.getElementById('remember-checkbox'),
  unlockBtn: document.getElementById('unlock-btn'),
  lockStatus: document.getElementById('lock-status'),

  readerShell: document.getElementById('reader-shell'),
  tocToggleBtn: document.getElementById('toc-toggle-btn'),
  tocCloseBtn: document.getElementById('toc-close-btn'),
  tocDrawer: document.getElementById('toc-drawer'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  tocBookTitle: document.getElementById('toc-book-title'),
  tocMeta: document.getElementById('toc-meta'),
  tocList: document.getElementById('toc-list'),

  topbarTitleBtn: document.getElementById('topbar-title-btn'),
  topbarChapterTitle: document.getElementById('topbar-chapter-title'),
  progressBar: document.getElementById('reading-progress-bar'),

  settingsToggleBtn: document.getElementById('settings-toggle-btn'),
  settingsPanel: document.getElementById('settings-panel'),
  fontDecBtn: document.getElementById('font-dec-btn'),
  fontIncBtn: document.getElementById('font-inc-btn'),
  fontSizeVal: document.getElementById('font-size-val'),
  lockNowBtn: document.getElementById('lock-now-btn'),

  chapterVolume: document.getElementById('chapter-volume'),
  chapterTitle: document.getElementById('chapter-title'),
  chapterMeta: document.getElementById('chapter-meta'),
  chapterBody: document.getElementById('chapter-body'),

  prevBtn: document.getElementById('prev-chapter-btn'),
  prevLabel: document.getElementById('prev-chapter-label'),
  pagerTocBtn: document.getElementById('pager-toc-btn'),
  nextBtn: document.getElementById('next-chapter-btn'),
  nextLabel: document.getElementById('next-chapter-label'),
  footerUpdated: document.getElementById('footer-updated'),
  scrollTopBtn: document.getElementById('scroll-top-btn'),
};

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 隐私模式可能禁用 localStorage，静默降级
  }
}

function safeStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function loadPrefs() {
  try {
    const raw = safeStorageGet(KEY_PREFS);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      theme: ['day', 'sepia', 'dark'].includes(parsed.theme) ? parsed.theme : DEFAULT_PREFS.theme,
      font: ['serif', 'sans'].includes(parsed.font) ? parsed.font : DEFAULT_PREFS.font,
      fontSize:
        typeof parsed.fontSize === 'number' && parsed.fontSize >= 14 && parsed.fontSize <= 24
          ? parsed.fontSize
          : DEFAULT_PREFS.fontSize,
      lineHeight: [1.75, 1.95, 2.18].includes(parsed.lineHeight)
        ? parsed.lineHeight
        : DEFAULT_PREFS.lineHeight,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs() {
  safeStorageSet(KEY_PREFS, JSON.stringify(state.prefs));
}

function applyPrefs() {
  const { theme, font, fontSize, lineHeight } = state.prefs;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.font = font;
  document.documentElement.style.setProperty('--reader-font-size', `${fontSize}px`);
  document.documentElement.style.setProperty('--reader-line-height', String(lineHeight));
  els.fontSizeVal.textContent = `${fontSize}px`;

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setTheme === theme);
  });
  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.setFont === font);
  });
  document.querySelectorAll('[data-set-leading]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.setLeading) === lineHeight);
  });
}

/* ============================
   Web Crypto 解密模块
   ============================ */

async function fetchEncryptedBlob() {
  if (state.encBytes) return state.encBytes;
  const query = DATA_HASH ? `?v=${encodeURIComponent(DATA_HASH)}` : '';
  const resp = await fetch(`./data.enc${query}`, { cache: 'no-cache' });
  if (!resp.ok) {
    throw new Error(`无法加载加密数据（HTTP ${resp.status}）`);
  }
  const buf = await resp.arrayBuffer();
  state.encBytes = new Uint8Array(buf);
  return state.encBytes;
}

async function decryptBook(encBytes, passphrase) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('当前页面未处于安全上下文（请通过 HTTPS 或 localhost 访问）');
  }
  if (encBytes.byteLength <= 52) {
    throw new Error('加密数据损坏');
  }

  const magic = new TextDecoder('ascii').decode(encBytes.subarray(0, 4));
  if (magic !== 'NCW1') {
    throw new Error('不支持的密文格式版本');
  }

  const view = new DataView(encBytes.buffer, encBytes.byteOffset, encBytes.byteLength);
  const iterations = view.getUint32(4, false);
  const salt = encBytes.subarray(8, 24);
  const iv = encBytes.subarray(24, 36);
  const ciphertext = encBytes.subarray(36);

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const aesKey = await window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  let plaintextBuf;
  try {
    plaintextBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertext
    );
  } catch {
    const err = new Error('口令不正确，请重试');
    err.code = 'WRONG_PASSPHRASE';
    throw err;
  }

  return JSON.parse(new TextDecoder('utf-8').decode(plaintextBuf));
}

function setLockStatus(message, isError = false) {
  els.lockStatus.textContent = message;
  els.lockStatus.classList.toggle('error', isError);
}

function triggerShake() {
  els.lockCard.classList.remove('shake');
  void els.lockCard.offsetWidth;
  els.lockCard.classList.add('shake');
}

async function attemptUnlock(passphrase, { remember, isAuto = false } = {}) {
  const trimmed = passphrase.trim();
  if (!trimmed) {
    setLockStatus('请输入阅读口令', true);
    els.passInput.focus();
    return;
  }

  els.unlockBtn.disabled = true;
  setLockStatus(isAuto ? '正在使用本机口令自动解锁……' : '正在校验并本地解密……', false);

  try {
    const encBytes = await fetchEncryptedBlob();
    const book = await decryptBook(encBytes, trimmed);
    state.book = book;

    if (remember) {
      safeStorageSet(KEY_PASSPHRASE, trimmed);
    } else if (!isAuto) {
      safeStorageRemove(KEY_PASSPHRASE);
    }

    els.passInput.value = '';
    setLockStatus('');
    openReader();
  } catch (err) {
    if (isAuto && err.code === 'WRONG_PASSPHRASE') {
      safeStorageRemove(KEY_PASSPHRASE);
      setLockStatus('作者可能已更新阅读口令，请重新输入', true);
    } else {
      setLockStatus(err.message || '解密失败，请检查口令', true);
      if (!isAuto) triggerShake();
    }
    els.passInput.focus();
    els.passInput.select();
  } finally {
    els.unlockBtn.disabled = false;
  }
}

function lockReader() {
  state.book = null;
  safeStorageRemove(KEY_PASSPHRASE);
  els.chapterBody.replaceChildren();
  els.tocList.replaceChildren();
  els.readerShell.hidden = true;
  els.lockScreen.hidden = false;
  document.body.classList.remove('toc-pinned');
  closeSettings();
  closeToc();
  setLockStatus('已锁定并清除本机记住的口令');
  els.passInput.focus();
}

/* ============================
   轻量语法高亮（全书 8 门语言）
   ============================ */

function normalizeLang(lang) {
  const raw = (lang || '').toLowerCase();
  if (raw === 'c++' || raw === 'cc' || raw === 'cxx' || raw === 'c') return 'cpp';
  if (raw === 'hs') return 'haskell';
  if (raw === 'py') return 'python';
  if (raw === 'erl') return 'erlang';
  if (raw === 'rs') return 'rust';
  if (raw === 'cob') return 'cobol';
  return raw;
}

function getTokenRegex(lang) {
  switch (lang) {
    case 'python':
      return /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    case 'haskell':
      return /(--[^\n]*|\{-[\s\S]*?-\}|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_']*\b)/g;
    case 'erlang':
      return /(%[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    case 'cobol':
      return /(\*>[^\n]*|"(?:""|[^"])*"|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z][A-Za-z0-9-]*\b)/g;
    default:
      // C++ / Java / Rust / Go
      return /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  }
}

function highlightCodeToFragment(code, rawLang) {
  const frag = document.createDocumentFragment();
  const lang = normalizeLang(rawLang);
  const kwSet = LANG_KEYWORDS[lang];

  if (!kwSet) {
    frag.appendChild(document.createTextNode(code));
    return frag;
  }

  const regex = getTokenRegex(lang);
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      frag.appendChild(document.createTextNode(code.slice(lastIndex, match.index)));
    }
    const token = match[0];
    let cls = null;

    if (
      token.startsWith('//') ||
      token.startsWith('/*') ||
      token.startsWith('#') ||
      token.startsWith('--') ||
      token.startsWith('{-') ||
      token.startsWith('%') ||
      token.startsWith('*>')
    ) {
      cls = 'tok-comment';
    } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
      cls = 'tok-str';
    } else if (/^(?:0x[0-9a-fA-F]+|\d)/.test(token)) {
      cls = 'tok-num';
    } else if (
      kwSet.has(token) ||
      (lang === 'cobol' && kwSet.has(token.toUpperCase()))
    ) {
      cls = 'tok-kw';
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token) && lang !== 'cobol') {
      cls = 'tok-type';
    } else {
      const nextChar = code[regex.lastIndex];
      if (nextChar === '(') {
        cls = 'tok-fn';
      }
    }

    if (cls) {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = token;
      frag.appendChild(span);
    } else {
      frag.appendChild(document.createTextNode(token));
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    frag.appendChild(document.createTextNode(code.slice(lastIndex)));
  }
  return frag;
}

/* ============================
   行内安全渲染（零 innerHTML）
   ============================ */

function appendInlineFormatted(parent, text) {
  const inlineRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m;

  while ((m = inlineRe.exec(text)) !== null) {
    if (m.index > last) {
      parent.appendChild(document.createTextNode(text.slice(last, m.index)));
    }
    const seg = m[0];
    if (seg.startsWith('`')) {
      const codeEl = document.createElement('code');
      codeEl.className = 'inline-code';
      codeEl.textContent = seg.slice(1, -1);
      parent.appendChild(codeEl);
    } else if (seg.startsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = seg.slice(2, -2);
      parent.appendChild(strong);
    } else if (seg.startsWith('*')) {
      const em = document.createElement('em');
      em.textContent = seg.slice(1, -1);
      parent.appendChild(em);
    }
    last = inlineRe.lastIndex;
  }

  if (last < text.length) {
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
}

/* ============================
   阅读器渲染与交互
   ============================ */

function formatWordCount(n) {
  if (n >= 10000) return `${(n / 10000).toFixed(1)} 万字`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k 字`;
  return `${n} 字`;
}

function formatDate(iso) {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return '';
  }
}

function loadSavedProgress() {
  try {
    const raw = safeStorageGet(KEY_PROGRESS);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveProgress() {
  if (!state.book) return;
  const ch = state.book.chapters[state.currentIndex];
  if (!ch) return;
  const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
  safeStorageSet(
    KEY_PROGRESS,
    JSON.stringify({ chapterNum: ch.num, scrollRatio: Number(ratio.toFixed(4)) })
  );
}

function buildToc() {
  const { bookTitle, chapters, volumes, totalWords } = state.book;
  els.tocBookTitle.textContent = `《${bookTitle}》`;
  els.tocMeta.textContent = `共 ${chapters.length} 章 · ${formatWordCount(totalWords)}`;
  els.tocList.replaceChildren();

  const volMap = new Map(volumes.map((v) => [v.id, []]));
  chapters.forEach((ch, idx) => {
    if (!volMap.has(ch.volumeId)) volMap.set(ch.volumeId, []);
    volMap.get(ch.volumeId).push({ ch, idx });
  });

  for (const vol of volumes) {
    const items = volMap.get(vol.id) || [];
    if (items.length === 0) continue;

    const section = document.createElement('section');
    section.className = 'toc-volume';

    const heading = document.createElement('h3');
    heading.className = 'toc-volume-title';
    heading.textContent = vol.name;
    section.appendChild(heading);

    for (const { ch, idx } of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toc-item';
      btn.dataset.index = String(idx);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'toc-item-title';
      titleSpan.textContent = ch.title;

      const wordsSpan = document.createElement('span');
      wordsSpan.className = 'toc-item-words';
      wordsSpan.textContent = formatWordCount(ch.wordCount);

      btn.append(titleSpan, wordsSpan);
      btn.addEventListener('click', () => {
        renderChapter(idx, { scrollTop: true });
        if (window.innerWidth < 1080) closeToc();
      });

      section.appendChild(btn);
    }

    els.tocList.appendChild(section);
  }
}

function updateTocActive() {
  els.tocList.querySelectorAll('.toc-item').forEach((btn) => {
    const active = Number(btn.dataset.index) === state.currentIndex;
    btn.classList.toggle('active', active);
    if (active) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function createCodeCard(block) {
  const card = document.createElement('div');
  card.className = 'code-card';

  const header = document.createElement('div');
  header.className = 'code-header';

  const meta = LANG_META[block.lang] || {
    label: block.lang ? block.lang.toUpperCase() : 'CODE',
    badge: '武序译文',
  };

  const langTag = document.createElement('span');
  langTag.className = 'code-lang-tag';

  const pill = document.createElement('span');
  pill.className = 'code-lang-pill';
  pill.textContent = meta.label;

  const sub = document.createElement('span');
  sub.textContent = meta.badge;
  langTag.append(pill, sub);

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'code-copy-btn';
  copyBtn.textContent = '复制';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      copyBtn.textContent = '已复制 ✓';
      setTimeout(() => {
        copyBtn.textContent = '复制';
      }, 1500);
    } catch {
      copyBtn.textContent = '复制失败';
      setTimeout(() => {
        copyBtn.textContent = '复制';
      }, 1500);
    }
  });

  header.append(langTag, copyBtn);

  const pre = document.createElement('pre');
  pre.className = 'code-pre';
  const codeEl = document.createElement('code');
  codeEl.appendChild(highlightCodeToFragment(block.code, block.lang));
  pre.appendChild(codeEl);

  card.append(header, pre);
  return card;
}

function renderChapter(index, { scrollTop = true, restoreRatio = null } = {}) {
  const chapters = state.book.chapters;
  const safeIdx = Math.min(Math.max(0, index), chapters.length - 1);
  state.currentIndex = safeIdx;

  const ch = chapters[safeIdx];
  const vol = state.book.volumes.find((v) => v.id === ch.volumeId);

  els.chapterVolume.textContent = vol ? vol.name : '';
  els.chapterTitle.textContent = ch.title;
  els.chapterMeta.textContent = `约 ${ch.wordCount.toLocaleString('en-US')} 字 · 第 ${safeIdx + 1} / ${chapters.length} 章`;
  els.topbarChapterTitle.textContent = ch.title;
  document.title = `${ch.title} · ${state.book.bookTitle}`;

  const frag = document.createDocumentFragment();
  for (const block of ch.blocks) {
    if (block.type === 'p') {
      const p = document.createElement('p');
      appendInlineFormatted(p, block.text);
      frag.appendChild(p);
    } else if (block.type === 'hr') {
      const div = document.createElement('div');
      div.className = 'scene-divider';
      div.setAttribute('aria-hidden', 'true');
      const mark = document.createElement('span');
      mark.textContent = '◇';
      div.appendChild(mark);
      frag.appendChild(div);
    } else if (block.type === 'code') {
      frag.appendChild(createCodeCard(block));
    } else if (block.type === 'h2') {
      const h2 = document.createElement('h2');
      h2.textContent = block.text;
      frag.appendChild(h2);
    } else if (block.type === 'quote') {
      const bq = document.createElement('blockquote');
      appendInlineFormatted(bq, block.text);
      frag.appendChild(bq);
    }
  }

  els.chapterBody.replaceChildren(frag);
  updateTocActive();

  // 更新上一章 / 下一章按钮
  const prevCh = safeIdx > 0 ? chapters[safeIdx - 1] : null;
  const nextCh = safeIdx < chapters.length - 1 ? chapters[safeIdx + 1] : null;

  els.prevBtn.disabled = !prevCh;
  els.prevLabel.textContent = prevCh ? prevCh.title : '已是第一章';

  els.nextBtn.disabled = !nextCh;
  els.nextLabel.textContent = nextCh ? nextCh.title : '已读至最新章';

  // 更新地址栏 hash 便于书签定位
  try {
    history.replaceState(null, '', `#ch=${ch.num}`);
  } catch {
    // ignore
  }

  if (restoreRatio !== null && restoreRatio > 0) {
    requestAnimationFrame(() => {
      const scrollable = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.round(scrollable * restoreRatio), behavior: 'auto' });
      updateScrollUI();
    });
  } else if (scrollTop) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateScrollUI();
  }

  saveProgress();
}

function openReader() {
  els.lockScreen.hidden = true;
  els.readerShell.hidden = false;
  els.footerUpdated.textContent = `更新于 ${formatDate(state.book.updatedAt)}`;

  buildToc();

  // 决定初始打开章节：URL #ch=N > 本地进度 > 第 1 章
  let targetIndex = 0;
  let restoreRatio = null;

  const hashMatch = window.location.hash.match(/^#ch=(\d+)$/);
  const saved = loadSavedProgress();

  if (hashMatch) {
    const num = Number.parseInt(hashMatch[1], 10);
    const found = state.book.chapters.findIndex((c) => c.num === num);
    if (found >= 0) {
      targetIndex = found;
      if (saved && saved.chapterNum === num) restoreRatio = saved.scrollRatio;
    }
  } else if (saved) {
    const found = state.book.chapters.findIndex((c) => c.num === saved.chapterNum);
    if (found >= 0) {
      targetIndex = found;
      restoreRatio = saved.scrollRatio;
    }
  }

  renderChapter(targetIndex, { scrollTop: restoreRatio === null, restoreRatio });

  if (window.innerWidth >= 1080) {
    openToc();
  }
}

/* ============================
   抽屉、设置与滚动交互
   ============================ */

function openToc() {
  state.tocOpen = true;
  els.tocDrawer.classList.add('open');
  els.tocToggleBtn.setAttribute('aria-expanded', 'true');
  if (window.innerWidth >= 1080) {
    document.body.classList.add('toc-pinned');
    els.drawerBackdrop.hidden = true;
  } else {
    els.drawerBackdrop.hidden = false;
  }
}

function closeToc() {
  state.tocOpen = false;
  els.tocDrawer.classList.remove('open');
  els.tocToggleBtn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('toc-pinned');
  els.drawerBackdrop.hidden = true;
}

function toggleSettings() {
  state.settingsOpen = !state.settingsOpen;
  els.settingsPanel.hidden = !state.settingsOpen;
  els.settingsToggleBtn.setAttribute('aria-expanded', String(state.settingsOpen));
}

function closeSettings() {
  state.settingsOpen = false;
  els.settingsPanel.hidden = true;
  els.settingsToggleBtn.setAttribute('aria-expanded', 'false');
}

let scrollSaveTimer = null;
function updateScrollUI() {
  const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
  els.progressBar.style.width = `${(ratio * 100).toFixed(1)}%`;
  els.scrollTopBtn.hidden = window.scrollY < 480;
}

function onScroll() {
  updateScrollUI();
  clearTimeout(scrollSaveTimer);
  scrollSaveTimer = setTimeout(saveProgress, 250);
}

/* ============================
   事件绑定与初始化
   ============================ */

function bindEvents() {
  els.unlockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    attemptUnlock(els.passInput.value, {
      remember: els.rememberCheckbox.checked,
      isAuto: false,
    });
  });

  els.toggleVisBtn.addEventListener('click', () => {
    const showing = els.passInput.type === 'text';
    els.passInput.type = showing ? 'password' : 'text';
    els.passInput.focus();
  });

  els.tocToggleBtn.addEventListener('click', () => {
    closeSettings();
    if (state.tocOpen) closeToc();
    else openToc();
  });

  els.tocCloseBtn.addEventListener('click', closeToc);
  els.pagerTocBtn.addEventListener('click', () => {
    closeSettings();
    openToc();
  });

  els.drawerBackdrop.addEventListener('click', () => {
    closeToc();
    closeSettings();
  });

  els.topbarTitleBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  els.settingsToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettings();
  });

  document.addEventListener('click', (e) => {
    if (
      state.settingsOpen &&
      !els.settingsPanel.contains(e.target) &&
      !els.settingsToggleBtn.contains(e.target)
    ) {
      closeSettings();
    }
  });

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.prefs.theme = btn.dataset.setTheme;
      applyPrefs();
      savePrefs();
    });
  });

  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.prefs.font = btn.dataset.setFont;
      applyPrefs();
      savePrefs();
    });
  });

  document.querySelectorAll('[data-set-leading]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.prefs.lineHeight = Number(btn.dataset.setLeading);
      applyPrefs();
      savePrefs();
    });
  });

  els.fontDecBtn.addEventListener('click', () => {
    state.prefs.fontSize = Math.max(14, state.prefs.fontSize - 1);
    applyPrefs();
    savePrefs();
  });

  els.fontIncBtn.addEventListener('click', () => {
    state.prefs.fontSize = Math.min(24, state.prefs.fontSize + 1);
    applyPrefs();
    savePrefs();
  });

  els.prevBtn.addEventListener('click', () => {
    if (state.currentIndex > 0) renderChapter(state.currentIndex - 1, { scrollTop: true });
  });

  els.nextBtn.addEventListener('click', () => {
    if (state.book && state.currentIndex < state.book.chapters.length - 1) {
      renderChapter(state.currentIndex + 1, { scrollTop: true });
    }
  });

  els.lockNowBtn.addEventListener('click', lockReader);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    if (!state.book) return;
    if (state.tocOpen) {
      if (window.innerWidth >= 1080) {
        document.body.classList.add('toc-pinned');
        els.drawerBackdrop.hidden = true;
      } else {
        document.body.classList.remove('toc-pinned');
        els.drawerBackdrop.hidden = false;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!state.book) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.key === 'Escape') {
      closeSettings();
      if (window.innerWidth < 1080) closeToc();
    } else if (e.key === 'ArrowLeft' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (state.currentIndex > 0) renderChapter(state.currentIndex - 1, { scrollTop: true });
    } else if (e.key === 'ArrowRight' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (state.currentIndex < state.book.chapters.length - 1) {
        renderChapter(state.currentIndex + 1, { scrollTop: true });
      }
    }
  });
}

function init() {
  applyPrefs();
  bindEvents();

  const savedPass = safeStorageGet(KEY_PASSPHRASE);
  if (savedPass) {
    attemptUnlock(savedPass, { remember: true, isAuto: true });
  } else {
    els.passInput.focus();
  }
}

init();
