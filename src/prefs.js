import { S } from './state.js';
import { extractCleanText, sleep } from './utils.js';

const STORAGE_KEY = 'gut_new_chat_prefs_v1';

const MODEL_BTN_SELECTORS = [
    'button.input-area-switch',
    '[data-test-id="bard-mode-menu-button"]',
    'bard-mode-switcher button',
    '[data-test-id="model-selector"]',
    'button[aria-label*="已选模型"]',
    'button[aria-label*="模式选择器"]',
    'button[aria-label*="选择模型"]',
    'button[aria-label*="Selected model" i]',
    'button[aria-label*="mode picker" i]',
    'button[aria-label*="Select model" i]',
];

const OVERLAY_SEL = [
    '.cdk-overlay-pane',
    '.mat-mdc-menu-panel',
    '[role="menu"]',
    '[role="listbox"]',
    '[data-radix-popper-content-wrapper]',
].join(', ');

const MENU_ITEM_SEL = [
    '[role="menuitem"]',
    '[role="menuitemradio"]',
    '[role="option"]',
    '[role="radio"]',
    '[role="tab"]',
    '.mat-mdc-menu-item',
    'mat-option',
    'button',
].join(', ');

/* ───────────────────────── 路由与纯文本匹配工具（可单测） ───────────────────────── */

export function isConversationPath(pathname = '') {
    const p = String(pathname || '');
    return /^(?:\/u\/\d+)?\/(?:app\/[^/?#]+|gem\/[^/?#]+\/[^/?#]+)/.test(p);
}

export function isNewChatPath(pathname = '') {
    const p = String(pathname || '');
    return /^(?:\/u\/\d+)?(?:\/|\/app\/?|\/gem\/[^/?#]+\/?)$/.test(p);
}

export function normalizeLabel(text) {
    return String(text || '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

const THINKING_EXACT_MAP = [
    ['xhigh', /^(?:xhigh|x-high|extra[\s-]*high|very[\s-]*high|highest|max|maximum|超高|极高|最大)$/i],
    ['high', /^(?:high|extended|deep|高|深度|高深度)$/i],
    ['medium', /^(?:medium|med|mid|moderate|balanced|standard|中|中等|均衡|标准)$/i],
    ['low', /^(?:low|light|quick|低|轻度)$/i],
    ['minimal', /^(?:minimal|min|none|off|最低|极低|无|关闭)$/i],
    ['auto', /^(?:auto|automatic|dynamic|自动|动态)$/i],
];

export function normalizeThinkingLevel(text) {
    const clean = String(text || '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!clean || clean.length > 48) return null;
    for (const [key, re] of THINKING_EXACT_MAP) {
        if (re.test(clean)) return key;
    }
    return null;
}

export function extractLevelFromLabel(text) {
    const clean = String(text || '')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!clean) return null;

    const exact = normalizeThinkingLevel(clean);
    if (exact) return exact;

    // 复合标签："Thinking: Low"、"Thinking level: High"、"思考等级：高"、"Pro (High)"、"Pro · 高"
    const sepMatch = clean.match(/(?:thinking(?:\s*level)?|reasoning(?:\s*effort)?|effort|思考(?:等级|深度|级别)?|思维(?:等级|深度)?|推理(?:等级|深度)?)\s*[:：\-·•]?\s*(?:([A-Za-z\- ]+)\b|([\u4e00-\u9fff]{1,4}))/i);
    if (sepMatch) {
        const lvl = normalizeThinkingLevel(sepMatch[1] || sepMatch[2]);
        if (lvl) return lvl;
    }

    const parenMatch = clean.match(/[（(·•]\s*([A-Za-z\- ]+|[\u4e00-\u9fff]{1,4})\s*[)）]?$/);
    if (parenMatch) {
        const lvl = normalizeThinkingLevel(parenMatch[1]);
        if (lvl) return lvl;
    }

    // 前置等级词："Low (Default)"、"High · Best for complex tasks"、"低（默认）"、"高 - 深度"
    const leadEn = clean.match(/^(x-?high|extra[\s-]*high|minimal|low|medium|med|high)(?:\b|[\s（(·•\-—:：,])/i);
    if (leadEn) {
        const lvl = normalizeThinkingLevel(leadEn[1]);
        if (lvl) return lvl;
    }
    const leadZh = clean.match(/^(最低|极低|中等|超高|极高|低|中|高)(?:[\s（(·•\-—:：,]|$)/);
    if (leadZh) {
        const lvl = normalizeThinkingLevel(leadZh[1]);
        if (lvl) return lvl;
    }

    return null;
}

const CORE_LEVELS = new Set(['minimal', 'low', 'medium', 'high', 'xhigh']);

export function isThinkingLevelGroup(labels) {
    if (!Array.isArray(labels) || labels.length < 2) return false;
    const found = new Set();
    for (const raw of labels) {
        const key = normalizeThinkingLevel(raw) || extractLevelFromLabel(raw);
        if (key && CORE_LEVELS.has(key)) found.add(key);
    }
    return found.size >= 2;
}

export function matchModelOption(optionTitle, fullText, savedModel) {
    if (!savedModel?.norm) return 0;
    const target = savedModel.norm;
    const titleNorm = normalizeLabel(optionTitle);
    const fullNorm = normalizeLabel(fullText);
    if (!titleNorm && !fullNorm) return 0;

    // 去掉可能附带的思考等级后缀再比对
    const stripLevelSuffix = (s) =>
        s.replace(/\s*[（(·•]\s*(?:minimal|low|medium|med|high|xhigh|extra\s*high|auto|最低|低|中|中等|高|超高|极高|自动)\s*[)）]?\s*$/i, '').trim();

    const targetBase = stripLevelSuffix(target);
    const titleBase = stripLevelSuffix(titleNorm);

    if (titleNorm === target || (targetBase && titleBase === targetBase)) return 100;
    if (fullNorm === target) return 95;
    if (targetBase && titleBase && (titleBase.startsWith(targetBase) || targetBase.startsWith(titleBase))) {
        return 80;
    }
    if (targetBase && targetBase.length >= 2 && fullNorm.startsWith(targetBase)) return 70;
    if (targetBase && targetBase.length >= 3 && titleBase.includes(targetBase)) return 60;
    return 0;
}

export function matchThinkingOption(optionTitle, fullText, savedThinking) {
    if (!savedThinking?.key && !savedThinking?.label) return 0;
    const titleNorm = normalizeLabel(optionTitle);
    const savedNorm = normalizeLabel(savedThinking.label);

    if (savedNorm && titleNorm === savedNorm) return 100;

    const keyFromTitle = normalizeThinkingLevel(optionTitle) || extractLevelFromLabel(optionTitle);
    const keyFromFull = keyFromTitle || extractLevelFromLabel(fullText);

    if (savedThinking.key && keyFromTitle === savedThinking.key) return 95;
    if (savedThinking.key && keyFromFull === savedThinking.key) return 85;
    return 0;
}

/* ───────────────────────── 持久化读写 ───────────────────────── */

function getAccountKey() {
    const idx = S.user?.index;
    if (idx && idx !== '0') return `u${idx}`;
    const m = typeof location !== 'undefined' && location.pathname.match(/^\/u\/(\d+)/);
    if (m && m[1] !== '0') return `u${m[1]}`;
    return 'default';
}

function readStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { byAccount: {} };
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.byAccount && typeof parsed.byAccount === 'object') {
            return parsed;
        }
    } catch { /* ignore storage errors */ }
    return { byAccount: {} };
}

function writeStore(store) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch { /* ignore storage errors */ }
}

const DEFAULT_PREFS = () => ({
    enabled: true,
    model: null,
    thinking: null,
    updatedAt: 0,
});

export function getPrefs() {
    const key = getAccountKey();
    const store = readStore();
    const rec = store.byAccount[key] || store.byAccount.default;
    const prefs = {
        ...DEFAULT_PREFS(),
        ...(rec && typeof rec === 'object' ? rec : {}),
    };
    S.prefs = prefs;
    return prefs;
}

export function savePrefs(patch) {
    const key = getAccountKey();
    const store = readStore();
    const cur = getPrefs();
    const next = {
        ...cur,
        ...patch,
        updatedAt: Date.now(),
    };
    store.byAccount[key] = next;
    if (key !== 'default' && !store.byAccount.default) {
        store.byAccount.default = next;
    }
    writeStore(store);
    S.prefs = next;
    notifyChange();
    return next;
}

export function setSavedModel(label) {
    const clean = String(label || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length > 40) {
        return savePrefs({ model: null });
    }
    return savePrefs({
        model: { label: clean, norm: normalizeLabel(clean) },
    });
}

export function setSavedThinking(key, label) {
    if (!key) return savePrefs({ thinking: null });
    return savePrefs({
        thinking: { key, label: label || key },
    });
}

export function setPrefsEnabled(enabled) {
    return savePrefs({ enabled: Boolean(enabled) });
}

let onChangeCb = null;
export function setPrefsChangeListener(fn) {
    onChangeCb = fn;
}
function notifyChange() {
    try { onChangeCb?.(S.prefs); } catch { /* ignore */ }
}

/* ───────────────────────── DOM 探测工具 ───────────────────────── */

function isVisibleEl(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.closest('#gut')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
}

export function findModelPickerBtn() {
    for (const sel of MODEL_BTN_SELECTORS) {
        for (const el of document.querySelectorAll(sel)) {
            if (isVisibleEl(el)) return el;
        }
    }
    return null;
}

function getComposerScope() {
    if (S.areaContainer?.isConnected) return S.areaContainer;
    if (S.anchor?.isConnected) return S.anchor.parentElement || S.anchor;
    return document.querySelector('.input-area-container, input-area-v2, form') || document.body;
}

export function findThinkingPickerBtn() {
    const modelBtn = findModelPickerBtn();
    const scope = getComposerScope();
    if (!scope) return null;

    const candidates = [...scope.querySelectorAll('button, [role="button"], [role="combobox"]')].filter(
        (el) => el !== modelBtn && isVisibleEl(el) && !el.closest('[role="menu"], [role="listbox"]'),
    );

    // 1. 强特征：data-test-id 或 aria-label 明确提到 thinking / reasoning / effort / 思考 / 推理
    for (const el of candidates) {
        const testId = el.getAttribute('data-test-id') || '';
        const aria = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
        const txt = extractCleanText(el);
        if (/(?:deep\s*research|深度研究)/i.test(`${aria} ${txt}`)) continue;
        if (/(?:thinking|reasoning|effort|budget)/i.test(testId)) return el;
        if (/(?:thinking(?:\s*level)?|reasoning(?:\s*effort)?|思考(?:等级|深度|级别|模式)?|思维(?:等级|深度)?|推理(?:等级|深度)?)/i.test(aria)) {
            if (!/(?:已选模型|Selected model|mode picker|模式选择器)/i.test(aria)) return el;
        }
    }

    // 2. 文本特征：输入框工具栏里直接显示 Low / Medium / High / Thinking: Low / 思考: 低 等
    for (const el of candidates) {
        const txt = extractCleanText(el);
        if (!txt || txt.length > 28) continue;
        if (/(?:deep\s*research|深度研究)/i.test(txt)) continue;
        const lvl = extractLevelFromLabel(txt);
        if (lvl && CORE_LEVELS.has(lvl)) return el;
    }

    return null;
}

function findInlineThinkingGroup() {
    const scope = getComposerScope();
    if (!scope) return null;

    const groups = scope.querySelectorAll('[role="radiogroup"], [role="tablist"], [role="group"], mat-button-toggle-group');
    for (const g of groups) {
        if (!isVisibleEl(g)) continue;
        const items = [...g.querySelectorAll('button, [role="radio"], [role="tab"], mat-button-toggle')].filter(isVisibleEl);
        const labels = items.map((el) => extractOptionTitle(el));
        if (isThinkingLevelGroup(labels)) return { container: g, items };
    }
    return null;
}

export function extractOptionTitle(el) {
    if (!el) return '';
    const titleNode = el.querySelector(
        '[class*="title"], [class*="name"], [class*="label"], .gds-title-s, .gds-label-l, strong, b',
    );
    const fromTitle = titleNode ? extractCleanText(titleNode) : '';
    if (fromTitle && fromTitle.length <= 40) return fromTitle;

    const raw = (el.innerText || '').trim();
    if (raw) {
        const firstLine = raw.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
        if (firstLine && firstLine.length <= 40) return firstLine;
    }
    return extractCleanText(el);
}

function isOptionSelected(el) {
    if (!el) return false;
    if (
        el.getAttribute('aria-checked') === 'true' ||
        el.getAttribute('aria-selected') === 'true' ||
        el.getAttribute('aria-pressed') === 'true' ||
        el.getAttribute('aria-current') === 'true' ||
        el.dataset?.selected === 'true' ||
        el.dataset?.state === 'checked' ||
        el.dataset?.state === 'on'
    ) {
        return true;
    }
    if (el.classList.contains('selected') || el.classList.contains('is-selected') || el.classList.contains('mat-mdc-option-active')) {
        return true;
    }
    const icons = el.querySelectorAll('mat-icon');
    for (const ic of icons) {
        const t = (ic.textContent || '').trim();
        if (t === 'check' || t === 'check_circle' || t === 'radio_button_checked') return true;
    }
    return false;
}

function getVisibleMenus() {
    const list = [];
    for (const el of document.querySelectorAll(OVERLAY_SEL)) {
        if (!isVisibleEl(el)) continue;
        // 忽略嵌套在更外层 overlay 里的子容器，只保留有菜单项的容器
        if (el.querySelector(MENU_ITEM_SEL)) list.push(el);
    }
    return list;
}

function hasOpenOverlayMenu() {
    return getVisibleMenus().length > 0;
}

async function waitForMenu(existingMenus, timeoutMs = 800) {
    const existingSet = new Set(existingMenus || []);
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        const cur = getVisibleMenus();
        const fresh = cur.filter((m) => !existingSet.has(m));
        if (fresh.length) return fresh[fresh.length - 1];
        if (cur.length && existingSet.size === 0) return cur[cur.length - 1];
        await sleep(35);
    }
    const fallback = getVisibleMenus();
    return fallback.length ? fallback[fallback.length - 1] : null;
}

async function closeAnyMenu() {
    if (!hasOpenOverlayMenu()) return;
    const evInit = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true };
    (document.activeElement || document.body)?.dispatchEvent(new KeyboardEvent('keydown', evInit));
    document.dispatchEvent(new KeyboardEvent('keydown', evInit));
    await sleep(70);
    if (!hasOpenOverlayMenu()) return;
    const backdrop = document.querySelector('.cdk-overlay-backdrop-showing, .cdk-overlay-backdrop');
    if (backdrop) {
        backdrop.click();
        await sleep(60);
    }
}

function getMenuItems(menu) {
    if (!menu) return [];
    const seen = new Set();
    const out = [];
    for (const el of menu.querySelectorAll(MENU_ITEM_SEL)) {
        if (!isVisibleEl(el)) continue;
        // 若按钮嵌套在 menuitem 内部且不是独立等级按钮，避免重复，但保留真正的独立按钮
        if (seen.has(el)) continue;
        seen.add(el);
        out.push(el);
    }
    return out;
}

function findModelOptionInMenu(menu, savedModel) {
    if (!menu || !savedModel?.norm) return null;
    const items = getMenuItems(menu);
    let best = null;
    let bestScore = 0;
    for (const el of items) {
        const title = extractOptionTitle(el);
        const full = extractCleanText(el);
        // 跳过纯思考等级按钮（如 Low / Medium / High）
        const lvl = normalizeThinkingLevel(title);
        if (lvl && CORE_LEVELS.has(lvl)) continue;
        const score = matchModelOption(title, full, savedModel);
        if (score > bestScore) {
            bestScore = score;
            best = el;
        }
    }
    return bestScore >= 60 ? best : null;
}

function findThinkingOptionInMenu(menu, savedThinking, requireGroupCheck = true) {
    if (!menu || !savedThinking?.key) return null;
    const items = getMenuItems(menu);
    const labels = items.map((el) => extractOptionTitle(el));
    if (requireGroupCheck && !isThinkingLevelGroup(labels)) return null;

    let best = null;
    let bestScore = 0;
    for (const el of items) {
        const title = extractOptionTitle(el);
        const full = extractCleanText(el);
        const score = matchThinkingOption(title, full, savedThinking);
        if (score > bestScore) {
            bestScore = score;
            best = el;
        }
    }
    return bestScore >= 85 ? best : null;
}

function findThinkingSubmenuTrigger(menu) {
    if (!menu) return null;
    const items = getMenuItems(menu);
    for (const el of items) {
        const title = extractOptionTitle(el);
        const full = extractCleanText(el);
        const aria = el.getAttribute('aria-label') || '';
        const combined = `${title} ${full} ${aria}`;
        if (/(?:deep\s*research|深度研究)/i.test(combined)) continue;
        const looksLikeThinkingSetting =
            /(?:thinking\s*level|reasoning\s*(?:effort|level)?|thinking\s*budget|思考等级|思考深度|思考级别|思维等级|思维深度|推理深度)/i.test(combined);
        const hasSubmenuHint =
            el.getAttribute('aria-haspopup') === 'menu' ||
            el.getAttribute('aria-haspopup') === 'listbox' ||
            Boolean(el.querySelector('mat-icon')) && /(?:chevron_right|arrow_right|keyboard_arrow_right|expand_more)/i.test(el.textContent || '');
        if (looksLikeThinkingSetting || (hasSubmenuHint && /(?:thinking|reasoning|思考|推理)/i.test(combined))) {
            return el;
        }
    }
    return null;
}

function getPromptEditor() {
    return document.querySelector('[data-test-id="prompt-input"], rich-textarea .ql-editor, .ql-editor[contenteditable="true"], [contenteditable="true"]:not(#gut *)');
}

function editorHasText() {
    const ed = getPromptEditor();
    if (!ed) return false;
    const txt = (ed.textContent || '').replace(/[\u200B-\u200D\uFEFF\s]/g, '');
    return txt.length > 0;
}

function hasConversationMessages() {
    return Boolean(document.querySelector('user-query, [data-test-id="user-query"], model-response, [data-message-author-role="user"]'));
}

/* ───────────────────────── 自动记住用户手动选择 ───────────────────────── */

let lastModelBtnClickAt = 0;
let lastThinkingBtnClickAt = 0;
let prefsListenersInstalled = false;

export function setupPrefsListeners() {
    if (prefsListenersInstalled) return;
    prefsListenersInstalled = true;
    getPrefs();

    document.addEventListener('click', (e) => {
        if (!e.isTrusted || S.prefsApplying) return;
        const target = e.target instanceof Element ? e.target : e.target?.parentElement;
        if (!target || target.closest('#gut')) return;

        const now = Date.now();
        const modelBtn = findModelPickerBtn();
        const thinkBtn = findThinkingPickerBtn();

        // 1. 用户点击了模型选择按钮
        if (modelBtn && (target === modelBtn || modelBtn.contains(target))) {
            lastModelBtnClickAt = now;
            return;
        }

        // 2. 用户点击了独立的思考等级按钮
        if (thinkBtn && (target === thinkBtn || thinkBtn.contains(target))) {
            lastThinkingBtnClickAt = now;
            if (isNewChatPath(location.pathname)) S.prefsManualVisitId = S.newChatVisitId;
            // 若是直接循环切换按钮（非弹窗），稍后读取变化后的新文本
            const beforeText = extractCleanText(thinkBtn);
            setTimeout(() => {
                if (S.prefsApplying) return;
                const freshBtn = findThinkingPickerBtn();
                const afterText = extractCleanText(freshBtn);
                if (afterText && afterText !== beforeText) {
                    const lvl = extractLevelFromLabel(afterText);
                    if (lvl) setSavedThinking(lvl, afterText);
                }
            }, 240);
            return;
        }

        // 3. 用户点击了菜单选项 / 内联思考等级选项
        const item = target.closest(MENU_ITEM_SEL);
        if (!item || !isVisibleEl(item)) return;

        const overlay = item.closest(OVERLAY_SEL);
        const inlineGroup = !overlay ? item.closest('[role="radiogroup"], [role="tablist"], [role="group"], mat-button-toggle-group') : null;
        const groupContainer = overlay || inlineGroup;
        if (!groupContainer) return;

        const title = extractOptionTitle(item);
        const full = extractCleanText(item);
        const siblingLabels = getMenuItems(groupContainer).map((el) => extractOptionTitle(el));

        const inThinkingGroup = isThinkingLevelGroup(siblingLabels);
        const fromThinkingTrigger = now - lastThinkingBtnClickAt < 10_000;
        const clickedLevel = normalizeThinkingLevel(title) || extractLevelFromLabel(title) || (fromThinkingTrigger ? extractLevelFromLabel(full) : null);

        // 3a. 思考等级项
        if (clickedLevel && (inThinkingGroup || fromThinkingTrigger)) {
            if (isNewChatPath(location.pathname)) S.prefsManualVisitId = S.newChatVisitId;
            setSavedThinking(clickedLevel, title || clickedLevel);
            S.prefsDiag = { ...(S.prefsDiag || {}), lastCapturedThinking: { key: clickedLevel, label: title, at: new Date().toISOString() } };
            return;
        }

        // 3b. 模型选项（仅当最近点过模型按钮，或容器是已知模型菜单）
        const fromModelTrigger = now - lastModelBtnClickAt < 12_000;
        const isModelOverlay = Boolean(overlay && (fromModelTrigger || overlay.querySelector('[data-test-id*="mode"], [data-test-id*="model"]')));
        if (isModelOverlay && title && !(clickedLevel && CORE_LEVELS.has(clickedLevel))) {
            if (isNewChatPath(location.pathname)) S.prefsManualVisitId = S.newChatVisitId;
            const beforeModel = extractCleanText(modelBtn);
            // 稍后从模型按钮读取最新显示文字（最准确），若未变则用点击项标题
            setTimeout(() => {
                if (S.prefsApplying) return;
                const freshBtn = findModelPickerBtn();
                const afterModel = extractCleanText(freshBtn);
                const chosen = afterModel && afterModel !== beforeModel ? afterModel : title;
                if (chosen && chosen.length <= 40) {
                    setSavedModel(chosen);
                    S.prefsDiag = { ...(S.prefsDiag || {}), lastCapturedModel: { label: chosen, at: new Date().toISOString() } };
                }
            }, 220);
        }
    }, true);
}

/* ───────────────────────── New Chat 自动应用 ───────────────────────── */

export function onNewChatRoute() {
    const routeKey = `${location.pathname}${location.search}`;
    if (routeKey === S.lastRouteKey) return;
    S.lastRouteKey = routeKey;

    if (isNewChatPath(location.pathname)) {
        S.newChatVisitId++;
        scheduleApplyNewChatPrefs(350);
    } else {
        clearTimeout(S.prefsRetryTimer);
        S.prefsRetryTimer = 0;
    }
}

export function scheduleApplyNewChatPrefs(delayMs = 300, attempt = 0) {
    clearTimeout(S.prefsRetryTimer);
    S.prefsRetryTimer = 0;

    const prefs = getPrefs();
    if (!prefs.enabled || (!prefs.model && !prefs.thinking)) return;
    if (!isNewChatPath(location.pathname)) return;
    if (S.prefsAppliedVisitId === S.newChatVisitId || S.prefsManualVisitId === S.newChatVisitId) return;
    if (S.prefsApplying) return;

    const visitId = S.newChatVisitId;
    S.prefsRetryTimer = setTimeout(() => {
        S.prefsRetryTimer = 0;
        runAutoApply(visitId, attempt);
    }, delayMs);
}

async function applyThinkingLevel(savedThinking, opts = {}) {
    if (!savedThinking?.key) return { status: 'skip' };

    // 1. 内联单选组（无需弹窗）
    const inlineGroup = findInlineThinkingGroup();
    if (inlineGroup) {
        const match = findThinkingOptionInMenu(inlineGroup.container, savedThinking, true);
        if (match) {
            if (isOptionSelected(match)) return { status: 'already', via: 'inline' };
            match.click();
            await sleep(160);
            return { status: 'applied', via: 'inline' };
        }
    }

    // 2. 输入框附近的独立 Thinking Level 按钮
    const thinkBtn = findThinkingPickerBtn();
    if (thinkBtn) {
        const curTxt = `${extractCleanText(thinkBtn)} ${thinkBtn.getAttribute('aria-label') || ''}`;
        if (extractLevelFromLabel(curTxt) === savedThinking.key) {
            return { status: 'already', via: 'button' };
        }

        const beforeMenus = getVisibleMenus();
        const beforeLabel = extractCleanText(thinkBtn);
        thinkBtn.click();
        const menu = await waitForMenu(beforeMenus, 480);

        if (menu) {
            const opt = findThinkingOptionInMenu(menu, savedThinking, false);
            if (opt) {
                if (!isOptionSelected(opt)) opt.click();
                await sleep(160);
                await closeAnyMenu();
                return { status: 'applied', via: 'think-menu' };
            }
            await closeAnyMenu();
            return { status: 'not-found', via: 'think-menu' };
        }

        // 若没有弹窗，可能是循环切换按钮
        for (let step = 0; step < 4; step++) {
            await sleep(140);
            const curBtn = findThinkingPickerBtn();
            const nowLabel = extractCleanText(curBtn);
            if (extractLevelFromLabel(nowLabel) === savedThinking.key) {
                return { status: 'applied', via: 'cycle-btn' };
            }
            if (step === 0 && nowLabel === beforeLabel) break;
            curBtn?.click();
        }
        return { status: 'not-found', via: 'button' };
    }

    // 3. 思考等级嵌在模型选择器菜单内部或二级子菜单中
    const modelBtn = opts.modelBtn || findModelPickerBtn();
    if (!modelBtn) return { status: 'no-trigger' };

    const modelBtnLabel = `${extractCleanText(modelBtn)} ${modelBtn.getAttribute('aria-label') || ''}`;
    if (extractLevelFromLabel(modelBtnLabel) === savedThinking.key) {
        return { status: 'already', via: 'model-label' };
    }

    let menu = opts.openMenu && isVisibleEl(opts.openMenu) ? opts.openMenu : null;
    if (!menu) {
        const beforeMenus = getVisibleMenus();
        modelBtn.click();
        menu = await waitForMenu(beforeMenus, 850);
    }
    if (!menu) return { status: 'menu-timeout', via: 'model-menu' };

    // 3a. 菜单内直接有 Low / Medium / High 控件
    const directOpt = findThinkingOptionInMenu(menu, savedThinking, true);
    if (directOpt) {
        if (!isOptionSelected(directOpt)) directOpt.click();
        await sleep(180);
        await closeAnyMenu();
        return { status: 'applied', via: 'model-menu-inline' };
    }

    // 3b. 菜单内有 Thinking level 二级子菜单入口
    const subTrigger = findThinkingSubmenuTrigger(menu);
    if (subTrigger) {
        const beforeSub = getVisibleMenus();
        subTrigger.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
        subTrigger.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        subTrigger.click();
        const subMenu = await waitForMenu(beforeSub, 550);
        if (subMenu) {
            const subOpt = findThinkingOptionInMenu(subMenu, savedThinking, false);
            if (subOpt) {
                if (!isOptionSelected(subOpt)) subOpt.click();
                await sleep(180);
                await closeAnyMenu();
                return { status: 'applied', via: 'model-submenu' };
            }
        }
    }

    await closeAnyMenu();
    return { status: 'not-found', via: 'model-menu' };
}

async function runAutoApply(visitId, attempt = 0) {
    if (document.hidden) return;
    if (visitId !== S.newChatVisitId) return;
    if (S.prefsAppliedVisitId === visitId || S.prefsManualVisitId === visitId) return;
    if (!isNewChatPath(location.pathname)) return;

    const prefs = getPrefs();
    if (!prefs.enabled || (!prefs.model && !prefs.thinking)) return;

    // 已有对话内容、用户已开始输入、或用户打开了菜单，不打扰
    if (hasConversationMessages() || editorHasText() || hasOpenOverlayMenu()) {
        S.prefsAppliedVisitId = visitId;
        return;
    }

    const modelBtn = findModelPickerBtn();
    const thinkBtn = findThinkingPickerBtn();
    if (!modelBtn && !thinkBtn) {
        if (attempt < 14) {
            scheduleApplyNewChatPrefs(attempt < 5 ? 350 : 600, attempt + 1);
        }
        return;
    }

    const editor = getPromptEditor();
    const wasEditorFocused = Boolean(editor && (document.activeElement === editor || editor.contains(document.activeElement)));

    S.prefsApplying = true;
    const diag = {
        at: new Date().toISOString(),
        visitId,
        savedModel: prefs.model?.label || null,
        savedThinking: prefs.thinking?.key || null,
        modelResult: 'skip',
        thinkingResult: 'skip',
    };

    try {
        let keptMenu = null;

        // 1. 应用已记住的模型
        if (prefs.model && modelBtn) {
            const curModel = extractCleanText(modelBtn);
            if (matchModelOption(curModel, curModel, prefs.model) >= 95) {
                diag.modelResult = 'already';
            } else {
                const beforeMenus = getVisibleMenus();
                modelBtn.click();
                const menu = await waitForMenu(beforeMenus, 850);
                if (menu) {
                    const opt = findModelOptionInMenu(menu, prefs.model);
                    if (opt) {
                        if (!isOptionSelected(opt)) {
                            opt.click();
                            await sleep(340);
                            diag.modelResult = 'applied';
                        } else {
                            diag.modelResult = 'already';
                        }
                        if (isVisibleEl(menu)) keptMenu = menu;
                    } else {
                        diag.modelResult = 'not-found';
                        if (prefs.thinking && isVisibleEl(menu)) keptMenu = menu;
                        else await closeAnyMenu();
                    }
                } else {
                    diag.modelResult = 'menu-timeout';
                }
            }
        }

        // 若中途用户离开了新对话或已手动操作，中止
        if (visitId !== S.newChatVisitId || S.prefsManualVisitId === visitId || !isNewChatPath(location.pathname)) {
            await closeAnyMenu();
            return;
        }

        // 2. 应用已记住的 thinking level
        if (prefs.thinking) {
            const res = await applyThinkingLevel(prefs.thinking, {
                modelBtn: findModelPickerBtn(),
                openMenu: keptMenu,
            });
            diag.thinkingResult = `${res.status}${res.via ? `:${res.via}` : ''}`;
        } else if (keptMenu) {
            await closeAnyMenu();
        }

        S.prefsAppliedVisitId = visitId;
    } catch (err) {
        diag.error = String(err?.message || err);
        await closeAnyMenu();
    } finally {
        S.prefsApplying = false;
        S.prefsDiag = { ...(S.prefsDiag || {}), lastApply: diag };
        if (wasEditorFocused && !editorHasText()) {
            const ed = getPromptEditor();
            ed?.focus?.({ preventScroll: true });
        }
    }
}

/* 从详情面板直接点选思考等级时，立即记住并尝试应用到当前页面 */
export async function applyThinkingNow(key, label) {
    setSavedThinking(key, label);
    if (!key || S.prefsApplying) return;
    if (isNewChatPath(location.pathname)) S.prefsManualVisitId = S.newChatVisitId;

    S.prefsApplying = true;
    try {
        const res = await applyThinkingLevel({ key, label: label || key });
        S.prefsDiag = {
            ...(S.prefsDiag || {}),
            lastManualApply: { key, ...res, at: new Date().toISOString() },
        };
    } catch {
        await closeAnyMenu();
    } finally {
        S.prefsApplying = false;
    }
}
