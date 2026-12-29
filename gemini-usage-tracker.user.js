// ==UserScript==
// @name         Gemini Inline Usage Tracker (MagicXin)
// @name:zh-CN   Gemini 网页端用量监测与额度显示 (MagicXin)
// @namespace    usage-tracker-of-gemini-magicxin
// @version      2.10.0
// @description  Native-styled inline usage & quota tracker beneath Gemini input (/app) and ChatGPT-style ring indicator beside input in conversations, plus automatic New Chat model & thinking level memory.
// @description:zh-CN 首页输入框下方原生风格额度追踪条 + 对话页输入框右侧 ChatGPT 风格环形进度展示，精准多账号隔离、5 小时/周限额与消耗节奏预测，并支持新对话自动记住模型与思考等级（Thinking Level）。
// @homepageURL  https://github.com/Magic-Xin/gemini-inline-usage-tracker
// @supportURL   https://github.com/Magic-Xin/gemini-inline-usage-tracker/issues
// @author       MagicXin
// @icon         data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='64'%20viewBox='0%200%2064%2064'%3E%3Cdefs%3E%3ClinearGradient%20id='bg'%20x1='0'%20y1='0'%20x2='64'%20y2='64'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%23191f36'/%3E%3Cstop%20offset='1'%20stop-color='%230d101c'/%3E%3C/linearGradient%3E%3CradialGradient%20id='gl'%20cx='0.5'%20cy='0.46'%20r='0.48'%3E%3Cstop%20offset='0'%20stop-color='%234285f4'%20stop-opacity='0.28'/%3E%3Cstop%20offset='0.55'%20stop-color='%239b72cb'%20stop-opacity='0.1'/%3E%3Cstop%20offset='1'%20stop-color='%230d101c'%20stop-opacity='0'/%3E%3C/radialGradient%3E%3ClinearGradient%20id='gr'%20x1='14'%20y1='48'%20x2='52'%20y2='20'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%234285f4'/%3E%3Cstop%20offset='0.52'%20stop-color='%239b72cb'/%3E%3Cstop%20offset='1'%20stop-color='%23d96570'/%3E%3C/linearGradient%3E%3ClinearGradient%20id='sp'%20x1='20'%20y1='20'%20x2='44'%20y2='44'%20gradientUnits='userSpaceOnUse'%3E%3Cstop%20offset='0'%20stop-color='%237db4ff'/%3E%3Cstop%20offset='0.52'%20stop-color='%23b78cff'/%3E%3Cstop%20offset='1'%20stop-color='%23f28b82'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20x='2'%20y='2'%20width='60'%20height='60'%20rx='16'%20fill='url(%23bg)'/%3E%3Ccircle%20cx='32'%20cy='30'%20r='24'%20fill='url(%23gl)'/%3E%3Crect%20x='2.75'%20y='2.75'%20width='58.5'%20height='58.5'%20rx='15.25'%20fill='none'%20stroke='%23ffffff'%20stroke-opacity='0.12'%20stroke-width='1.5'/%3E%3Cpath%20d='M17.15%2046.85A21%2021%200%201%201%2046.85%2046.85'%20fill='none'%20stroke='%23ffffff'%20stroke-opacity='0.14'%20stroke-width='4.5'%20stroke-linecap='round'/%3E%3Cpath%20d='M17.15%2046.85A21%2021%200%201%201%2051.4%2023.96'%20fill='none'%20stroke='url(%23gr)'%20stroke-width='4.5'%20stroke-linecap='round'/%3E%3Ccircle%20cx='51.4'%20cy='23.96'%20r='2.8'%20fill='%23ffffff'/%3E%3Cpath%20d='M32%2019.5C32%2028%2036%2032%2044.5%2032C36%2032%2032%2036%2032%2044.5C32%2036%2028%2032%2019.5%2032C28%2032%2032%2028%2032%2019.5Z'%20fill='url(%23sp)'/%3E%3C/svg%3E
// @match        https://gemini.google.com/*
// @grant        none
// @run-at       document-idle
// @noframes
// @license      GPL-3.0
// @downloadURL  https://raw.githubusercontent.com/Magic-Xin/gemini-inline-usage-tracker/main/gemini-usage-tracker.user.js
// @updateURL    https://raw.githubusercontent.com/Magic-Xin/gemini-inline-usage-tracker/main/gemini-usage-tracker.user.js
// ==/UserScript==
(() => {
  'use strict';

  // src/config.js
  const rawLang =
      (typeof document !== 'undefined' && document.documentElement?.lang) ||
      (typeof navigator !== 'undefined' && navigator.language) ||
      '';

  const lang = /^zh/i.test(rawLang) ? 'zh' : 'en';
  const LOCALE = lang === 'zh' ? 'zh-CN' : undefined;

  const VERSION = "2.10.0" ?? '2.10.0';
  const ID = 'gut';
  const SID = 'gut-style';
  const RING_R = 15.5;
  const RING_CIRC = +(2 * Math.PI * RING_R).toFixed(3);

  const CFG = {
      maxWidth: 760,
      // 中文界面默认采用 Asia/Shanghai（避免代理节点/防指纹时区偏移）；改为 undefined 则跟随系统本地时区
      timeZone: lang === 'zh' ? 'Asia/Shanghai' : undefined,
      pollInterval: 60_000,
      hoverRefreshGap: 30_000,
      minFetchGap: 15_000,
      fetchTimeout: 12_000,
      warn: 60,
      danger: 80,
      hoverOpenDelay: 260,
      hoverCloseDelay: 240,
      // 面板关闭超过该时长后再打开，播放完整入场（进度条从 0 生长 + 数字计数）；频繁悬停只做轻量淡入
      introGap: 20_000,
      doneHold: 5_500,
      lastReplyTtl: 15 * 60_000,
      tickDelay: 150,
      sessionWindowMs: 5 * 3_600_000,
      weeklyWindowMs: 7 * 86_400_000,
  };

  const I18N = {
      zh: {
          tip: 'Gemini 额度用量',
          panelTitle: '额度用量',
          refresh: '刷新用量',
          pin: '固定面板',
          unpin: '取消固定',
          sessionTitle: '当前会话',
          sessionWin: '5 小时窗口',
          weeklyTitle: '每周限额',
          weeklyWin: '7 天窗口',
          elapsedShort: (p) => `已过 ${p}%`,
          s5h: '5小时用量',
          week: '周限额',
          resetIn: (d) => `${d}后重置`,
          resetAtClock: (c) => `重置于 ${c}`,
          resetSoon: '即将重置',
          resetUnknown: '重置时间未知',
          exhausted: '额度已用尽',
          runOut: (d) => `按当前速度约 ${d}后耗尽`,
          elapsedTip: (p) => `当前时间窗口已过去 ${p}%`,
          justNow: '刚刚更新',
          agoS: (n) => `${n} 秒前`,
          agoM: (n) => `${n} 分钟前`,
          agoH: (n) => `${n} 小时前`,
          failed: '更新失败，点击重试',
          failedShort: '更新失败',
          loading: '同步中…',
          details: '用量详情',
          generating: '正在生成',
          done: '生成完成',
          syncing: '同步用量…',
          chars: (n) => `${n} 字`,
          thisReply: (p) => `本次 +${p}%`,
          lastReply: (p) => `上次 +${p}%`,
          responding: (m) => `${m} 响应中`,
          freePlan: 'Free 方案',
          freeSub: '动态配额',
          freeCap: '标准容量',
          freeSessionDesc: '动态容量 · 按需分配',
          freeWeeklyDesc: '可升级以获取高级模型配额',
          dur_m: (m) => `${m} 分钟`,
          dur_h: (h) => `${h} 小时`,
          dur_hm: (h, m) => `${h} 小时 ${m} 分钟`,
          dur_d: (d) => `${d} 天`,
          dur_dh: (d, h) => `${d} 天 ${h} 小时`,
          announceWarn: (p) => `5小时用量 ${p}%`,
          announceDanger: (p) => `额度紧张，已用 ${p}%`,
          announceExhausted: '5小时额度已用尽',
          prefsTitle: '新对话记忆',
          prefsEnableTip: '新对话自动应用已记住的模型与思考等级',
          prefsModelAuto: '切模型自动记',
          prefsClearModel: '清除已记住的模型',
          prefsThinking: '思考',
          prefsLevelAuto: '不限',
          prefsLevelLow: '低',
          prefsLevelMed: '中',
          prefsLevelHigh: '高',
      },
      en: {
          tip: 'Gemini usage',
          panelTitle: 'Usage limits',
          refresh: 'Refresh usage',
          pin: 'Pin panel',
          unpin: 'Unpin panel',
          sessionTitle: 'Current session',
          sessionWin: '5-hour window',
          weeklyTitle: 'Weekly limit',
          weeklyWin: '7-day window',
          elapsedShort: (p) => `${p}% elapsed`,
          s5h: '5h usage',
          week: 'Weekly',
          resetIn: (d) => `Resets in ${d}`,
          resetAtClock: (c) => `Resets at ${c}`,
          resetSoon: 'Resetting soon',
          resetUnknown: 'Reset time unknown',
          exhausted: 'Limit reached',
          runOut: (d) => `At this pace, runs out in ~${d}`,
          elapsedTip: (p) => `${p}% of this window has elapsed`,
          justNow: 'Updated just now',
          agoS: (n) => `Updated ${n}s ago`,
          agoM: (n) => `Updated ${n}m ago`,
          agoH: (n) => `Updated ${n}h ago`,
          failed: 'Update failed, click to retry',
          failedShort: 'Update failed',
          loading: 'Syncing…',
          details: 'Details',
          generating: 'Generating',
          done: 'Done',
          syncing: 'Syncing usage…',
          chars: (n) => `${n} chars`,
          thisReply: (p) => `This reply +${p}%`,
          lastReply: (p) => `Last +${p}%`,
          responding: (m) => `${m} is responding`,
          freePlan: 'Free plan',
          freeSub: 'Dynamic quota',
          freeCap: 'Standard',
          freeSessionDesc: 'Dynamic capacity · As available',
          freeWeeklyDesc: 'Upgrade for higher model quotas',
          dur_m: (m) => `${m}m`,
          dur_h: (h) => `${h}h`,
          dur_hm: (h, m) => `${h}h ${m}m`,
          dur_d: (d) => `${d}d`,
          dur_dh: (d, h) => `${d}d ${h}h`,
          announceWarn: (p) => `5h usage ${p}%`,
          announceDanger: (p) => `Usage high, ${p}% used`,
          announceExhausted: '5h limit reached',
          prefsTitle: 'New chat memory',
          prefsEnableTip: 'Auto-apply saved model & thinking level in new chats',
          prefsModelAuto: 'Auto-save model',
          prefsClearModel: 'Clear saved model',
          prefsThinking: 'Thinking',
          prefsLevelAuto: 'Off',
          prefsLevelLow: 'Low',
          prefsLevelMed: 'Med',
          prefsLevelHigh: 'High',
      },
  };

  const t = (key, ...args) => {
      const v = I18N[lang][key] ?? I18N.en[key] ?? key;
      return typeof v === 'function' ? v(...args) : v;
  };

  const TIER_LABEL = {
      PLUS: 'Plus',
      PRO: 'Pro',
      ULTRA: 'Ultra',
      ULTRA_LITE: 'Ultra Lite',
      FREE: 'Free',
  };

  // src/state.js
  const S = {
      data: null,
      view: null,
      user: null,
      diag: null,
      emailTries: 0,
      lastFetchAt: 0,
      error: null,
      inflight: null,
      fetchGen: 0,
      manualGen: 0,
      manualBusy: false,

      anchor: null,
      areaContainer: null,
      ui: null,
      layout: 'strip',
      currentModel: 'Gemini',
      modelCheckAt: 0,

      mode: 'idle',
      gen: null,
      lastReply: null,
      liveTimer: 0,
      doneTimer: 0,
      doneClassTimer: 0,

      open: false,
      sticky: false,
      pinned: false,
      hovered: false,
      openTimer: 0,
      closeTimer: 0,
      closedAt: 0,
      syncedTimer: 0,

      num: {
          ses: { v: null, to: null, raf: 0 },
          wk: { v: null, to: null, raf: 0 },
      },

      themeObserver: null,
      bootObserver: null,
      areaObserver: null,
      areaObsTarget: null,
      resizeObs: null,
      resizeObsTarget: null,
      layoutResizeObs: null,
      layoutResizeTarget: null,
      lastAnchorW: 0,
      ringSyncRaf: 0,
      ringSyncUntil: 0,

      prefs: null,
      prefsDiag: null,
      lastRouteKey: '',
      newChatVisitId: 0,
      prefsAppliedVisitId: -1,
      prefsManualVisitId: -1,
      prefsApplying: false,
      prefsRetryTimer: 0,

      areaTickTimer: 0,
      schedHandle: 0,
  };

  const stopCache = { el: null, at: 0 };

  // src/utils.js
  /* ───────────────────────── 缓存时间格式化器 ───────────────────────── */

  const TZ_OPT = CFG.timeZone ? { timeZone: CFG.timeZone } : {};
  const HOUR_CYCLE = lang === 'zh' ? 'h23' : undefined;
  const FMT_CLOCK = new Intl.DateTimeFormat(LOCALE, { ...TZ_OPT, hour: '2-digit', minute: '2-digit', hourCycle: HOUR_CYCLE });
  const FMT_DATETIME = new Intl.DateTimeFormat(LOCALE, {
      ...TZ_OPT, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: HOUR_CYCLE,
  });
  const FMT_ZH_CLOCK = new Intl.DateTimeFormat('zh-CN', { ...TZ_OPT, hour: '2-digit', minute: '2-digit', hour12: false });
  const FMT_ZH_DATE = new Intl.DateTimeFormat('zh-CN', { ...TZ_OPT, month: 'numeric', day: 'numeric' });
  const TZ_SUFFIX = CFG.timeZone === 'Asia/Shanghai' ? ' (UTC+8)' : '';

  /* ───────────────────────── 通用工具 ───────────────────────── */

  const $ = (sel, root = document) => root.querySelector(sel);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, min = 0, max = 100) => Math.min(max, Math.max(min, Number(v) || 0));
  const levelOf = (p) => (p >= CFG.danger ? 'danger' : p >= CFG.warn ? 'warn' : 'ok');

  const fmtPct = (v) => {
      v = clamp(v);
      if (v < 0.05) return '0';
      return v < 10 ? String(Math.round(v * 10) / 10) : String(Math.round(v));
  };

  const setText = (el, v) => {
      if (!el) return;
      v = String(v ?? '');
      if (el.textContent !== v) el.textContent = v;
  };

  function extractCleanText(el) {
      if (!el) return '';
      const clone = el.cloneNode(true);
      for (const trash of clone.querySelectorAll('mat-icon, svg, [aria-hidden="true"], .mat-mdc-button-touch-target')) {
          trash.remove();
      }
      return (clone.textContent || '')
          .replace(/\b(?:keyboard_arrow_down|expand_more|arrow_drop_down|chevron_right|check|check_circle|radio_button_checked|radio_button_unchecked)\b/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
  }

  function fmtDuration(ms) {
      const m = Math.round(ms / 60_000);
      if (!Number.isFinite(m) || m < 1) return '';
      if (m < 60) return t('dur_m', m);
      const h = Math.floor(m / 60);
      if (h < 24) return m % 60 ? t('dur_hm', h, m % 60) : t('dur_h', h);
      const d = Math.floor(h / 24);
      return h % 24 ? t('dur_dh', d, h % 24) : t('dur_d', d);
  }

  const fmtElapsed = (sec) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
  const fmtClock = (ts) => FMT_CLOCK.format(ts);
  const fmtDateTime = (ts) => FMT_DATETIME.format(ts);

  function fmtBannerClock(ts) {
      if (!ts || !Number.isFinite(ts)) return '';
      const d = new Date(ts);
      const timeStr = FMT_ZH_CLOCK.format(d);
      if (FMT_ZH_DATE.format(d) !== FMT_ZH_DATE.format(new Date())) {
          return `${FMT_ZH_DATE.format(d)} ${timeStr}${TZ_SUFFIX}`;
      }
      return `${timeStr}${TZ_SUFFIX}`;
  }

  function resetText(ts) {
      const d = fmtDuration(ts - Date.now());
      return d ? t('resetIn', d) : t('resetSoon');
  }

  /* ───────────────────────── 动效工具 ───────────────────────── */

  const REDUCED_MOTION = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const motionOK = () => !REDUCED_MOTION?.matches && typeof document !== 'undefined' && !document.hidden;
  const easeOutQuart = (x) => 1 - (1 - x) ** 4;
  const noop = () => {};

  /* 数值缓动：state = { v, to, raf }。起点为 null 时从 0 起跳；目标为 null 时立即清空 */
  function tweenValue(state, to, onFrame, { dur = 580, delay = 0 } = {}) {
      if (to != null && state.raf && state.to === to) return;
      cancelAnimationFrame(state.raf);
      state.raf = 0;
      state.to = to;
      const from = state.v ?? 0;
      if (to == null || !motionOK() || Math.abs(to - from) < 0.05) {
          state.v = to;
          onFrame(to);
          return;
      }
      state.v = from;
      const t0 = performance.now() + delay;
      const step = (now) => {
          const k = Math.min(1, Math.max(0, (now - t0) / dur));
          state.v = k >= 1 ? to : from + (to - from) * easeOutQuart(k);
          onFrame(state.v);
          state.raf = k < 1 ? requestAnimationFrame(step) : 0;
      };
      state.raf = requestAnimationFrame(step);
  }

  /* WAAPI 一次性动画：只动 transform / opacity / filter，减弱动效或标签页隐藏时跳过 */
  function play(el, keyframes, opts = {}) {
      if (!el || !motionOK() || typeof el.animate !== 'function') return null;
      try {
          return el.animate(keyframes, { duration: 240, easing: EASE_OUT, ...opts });
      } catch {
          return null;
      }
  }

  const KF_POP_IN = [
      { opacity: 0, transform: 'scale(0.92)' },
      { opacity: 1, transform: 'none' },
  ];
  const KF_SWAP_IN = [
      { opacity: 0, transform: 'translateY(4px)', filter: 'blur(3px)' },
      { opacity: 1, transform: 'none', filter: 'blur(0)' },
  ];

  /* 显隐切换：面板展开时由隐藏变为显示会轻微弹出 */
  function setShown(el, show, kf = KF_POP_IN) {
      if (!el) return;
      const wasHidden = el.hidden;
      el.hidden = !show;
      if (show && wasHidden && S.open) play(el, kf, { duration: 220 });
  }

  /* 进度条无过渡归零，下一次设置宽度时从 0 生长 */
  function resetFill(el) {
      if (!el) return;
      el.style.transition = 'none';
      el.style.width = '0%';
      el.style.minWidth = '0';
      void el.offsetWidth;
      el.style.transition = '';
  }

  /* ───────────────────────── DOM 构建 ───────────────────────── */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function h(tag, props = {}, ...children) {
      const node = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
          if (v == null || v === false) continue;
          if (k === 'class') node.className = v;
          else if (k === 'text') node.textContent = v;
          else node.setAttribute(k, v === true ? '' : v);
      }
      for (const c of children.flat()) {
          if (c != null && c !== false) node.append(c);
      }
      return node;
  }

  function s(tag, attrs = {}, ...children) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      for (const c of children) node.append(c);
      return node;
  }

  const ICON = {
      refresh: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
      open: 'M14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7zm5 16H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7z',
      chevron: 'M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z',
      pin: 'M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z',
      warn: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
      sparkle: 'M12 2c.4 5.2 4.8 9.6 10 10-5.2.4-9.6 4.8-10 10-.4-5.2-4.8-9.6-10-10 5.2-.4 9.6-4.8 10-10z',
  };

  const PANEL_ICON_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 64 64"><defs><linearGradient id="gr" x1="12" y1="50" x2="54" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4285f4"/><stop offset="0.52" stop-color="#9b72cb"/><stop offset="1" stop-color="#d96570"/></linearGradient></defs><path d="M15.03 48.97A24 24 0 1 1 48.97 48.97" fill="none" stroke="#80868b" stroke-opacity="0.22" stroke-width="6.5" stroke-linecap="round"/><path d="M15.03 48.97A24 24 0 1 1 54.17 22.82" fill="none" stroke="url(#gr)" stroke-width="6.5" stroke-linecap="round"/><circle cx="54.17" cy="22.82" r="3.8" fill="#d96570"/><path d="M32 18C32 27.5 36.5 32 46 32C36.5 32 32 36.5 32 46C32 36.5 27.5 32 18 32C27.5 32 32 27.5 32 18Z" fill="url(#gr)"/></svg>',
  );

  const icon = (d, size, cls) =>
      s('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true', ...(cls ? { class: cls } : {}) }, s('path', { d }));

  // src/parser.js
  function repairAndParseJson(text) {
      let cur = text;
      for (let attempt = 0; attempt < 8; attempt++) {
          try {
              return JSON.parse(cur);
          } catch (err) {
              const m = String(err?.message || '').match(/Expected ',' or '\]' after array element in JSON at position (\d+)/);
              if (!m) return null;
              const pos = Number(m[1]);
              if (!Number.isFinite(pos) || pos <= 0 || pos >= cur.length) return null;
              cur = `${cur.slice(0, pos)},${cur.slice(pos)}`;
          }
      }
      return null;
  }

  function extractBalancedObjects(text) {
      const out = [];
      let inStr = false;
      let escaped = false;
      let depth = 0;
      let start = -1;

      for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (inStr) {
              if (escaped) escaped = false;
              else if (ch === '\\') escaped = true;
              else if (ch === '"') inStr = false;
              continue;
          }
          if (ch === '"') {
              inStr = true;
              continue;
          }
          if (ch === '{') {
              if (depth === 0) start = i;
              depth++;
          } else if (ch === '}') {
              if (depth > 0) {
                  depth--;
                  if (depth === 0 && start !== -1) {
                      const slice = text.slice(start, i + 1);
                      const parsed = repairAndParseJson(slice);
                      if (parsed && typeof parsed === 'object') out.push(parsed);
                      start = -1;
                  }
              }
          }
      }
      return out;
  }

  function extractObjectAroundKey(text, keyToken) {
      const out = [];
      let from = 0;
      while (from < text.length) {
          const idx = text.indexOf(keyToken, from);
          if (idx === -1) break;
          from = idx + keyToken.length;
          let open = -1;
          let depth = 0;
          for (let i = idx - 1; i >= 0; i--) {
              const ch = text[i];
              if (ch === '}') depth++;
              else if (ch === '{') {
                  if (depth === 0) { open = i; break; }
                  depth--;
              }
          }
          if (open === -1) continue;
          let inStr = false;
          let escaped = false;
          let d = 0;
          for (let i = open; i < text.length; i++) {
              const ch = text[i];
              if (inStr) {
                  if (escaped) escaped = false;
                  else if (ch === '\\') escaped = true;
                  else if (ch === '"') inStr = false;
                  continue;
              }
              if (ch === '"') { inStr = true; continue; }
              if (ch === '{') d++;
              else if (ch === '}') {
                  d--;
                  if (d === 0) {
                      const parsed = repairAndParseJson(text.slice(open, i + 1));
                      if (parsed && typeof parsed === 'object') out.push(parsed);
                      break;
                  }
              }
          }
      }
      return out;
  }

  function parseChunkStream(text, chunks) {
      const direct = repairAndParseJson(text);
      if (direct != null) return Array.isArray(direct) ? direct : [direct];

      const balanced = extractBalancedObjects(text);
      if (balanced.length) return balanced;

      const perChunk = [];
      for (const c of chunks) {
          const trimmed = c.replace(/^[\s,\[]+/, '').replace(/[\s,\]]+$/, '');
          if (!trimmed) continue;
          const p = repairAndParseJson(trimmed);
          if (p != null) {
              if (Array.isArray(p)) perChunk.push(...p);
              else perChunk.push(p);
          } else {
              perChunk.push(...extractBalancedObjects(c));
          }
      }
      if (perChunk.length) return perChunk;

      return [
          ...extractObjectAroundKey(text, '"pools"'),
          ...extractObjectAroundKey(text, '"subscriptionTier"'),
      ];
  }

  function parseUsageChunks(html) {
      const streams = new Map();
      let chunkLen = 0;

      for (const m of html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)) {
          const content = (m[1] || '').trim();
          if (!content.startsWith('{') || !content.includes('"chunk"')) continue;
          try {
              const parsed = JSON.parse(content);
              for (const ev of parsed.events || []) {
                  if (ev.kind === 'chunk' && typeof ev.chunk === 'string') {
                      const sid = typeof ev.id === 'string' && ev.id ? ev.id : '__default__';
                      let list = streams.get(sid);
                      if (!list) {
                          list = [];
                          streams.set(sid, list);
                      }
                      list.push(ev.chunk);
                      chunkLen += ev.chunk.length;
                  }
              }
          } catch { /* 忽略非目标脚本 */ }
      }

      const streamIds = [...streams.keys()].sort((a, b) => {
          const au = /usage/i.test(a) ? 0 : 1;
          const bu = /usage/i.test(b) ? 0 : 1;
          return au - bu;
      });

      const items = [];
      for (const sid of streamIds) {
          const chunks = streams.get(sid);
          items.push(...parseChunkStream(chunks.join(''), chunks));
      }
      return { items, chunkLen, streamIds };
  }

  function predictRunOut(pct, elapsedMs, resetAt, windowMs, now = Date.now()) {
      if (pct < 3 || pct >= 100) return null;
      const minRatio = windowMs <= CFG.sessionWindowMs ? 0.05 : 0.02;
      if (elapsedMs < windowMs * minRatio) return null;
      const rate = pct / elapsedMs;
      if (rate <= 0) return null;
      const remainMs = (100 - pct) / rate;
      const resetRemain = resetAt - now;
      if (remainMs >= resetRemain) return null;
      return remainMs;
  }

  function parseTier(rawTier) {
      const raw = String(rawTier || '').trim().toUpperCase();
      if (!raw) return null;
      if (/ULTRA_?LITE|TIER_?NEON|(?:^|_)NEON(?:_|$)/.test(raw)) return 'ULTRA_LITE';
      if (/TIER_?2|ULTRA/.test(raw)) return 'ULTRA';
      if (/TIER_?1|PRO/.test(raw)) return 'PRO';
      if (/(?:^|_)LITE(?:_|$)|PLUS/.test(raw)) return 'PLUS';
      if (/FREE|BASIC(?:_?USER)?|TIER_?0/.test(raw)) return 'FREE';
      return null;
  }

  function findUsageInfo(root) {
      const visited = new Set();
      const parentOf = new Map();

      const search = (node, mode) => {
          if (!node || typeof node !== 'object' || visited.has(node)) return null;
          visited.add(node);
          if (Array.isArray(node.pools)) {
              const ok = mode === 'metrics'
                  ? node.pools.some((p) => p && typeof p.percentageUsed === 'number')
                  : mode === 'nonempty'
                      ? node.pools.length > 0
                      : ('subscriptionTier' in node || 'advancedSettings' in node);
              if (ok) return node;
          }
          for (const val of Object.values(node)) {
              if (val && typeof val === 'object') parentOf.set(val, node);
              const found = search(val, mode);
              if (found) return found;
          }
          return null;
      };

      let found = null;
      for (const mode of ['metrics', 'nonempty', 'any']) {
          visited.clear();
          parentOf.clear();
          found = search(root, mode);
          if (found) break;
      }
      if (!found) return null;

      if (typeof found.subscriptionTier === 'string' && found.subscriptionTier) return found;
      for (let p = parentOf.get(found); p; p = parentOf.get(p)) {
          if (typeof p.subscriptionTier === 'string' && p.subscriptionTier) {
              return { ...found, subscriptionTier: p.subscriptionTier };
          }
      }
      return found;
  }

  function scanTier(root) {
      const visited = new Set();
      const KEY_RE = /^(?:subscription_?tier|user_?tier|tier|plan|plan_?name|subscription_?plan)$/i;
      let best = null;

      const walk = (node) => {
          if (!node || typeof node !== 'object' || visited.has(node)) return;
          visited.add(node);
          for (const [k, v] of Object.entries(node)) {
              if (typeof v === 'string' && v) {
                  if (KEY_RE.test(k)) {
                      const tier = parseTier(v);
                      if (tier && (tier !== 'FREE' || !best)) best = tier;
                  }
              } else if (v && typeof v === 'object') {
                  walk(v);
              }
          }
      };

      walk(root);
      return best;
  }

  function inferTierFromFlags(root) {
      const seen = new Set();
      let hit = null;

      const walk = (node) => {
          if (hit || !node || typeof node !== 'object' || seen.has(node)) return;
          seen.add(node);
          const attrs = node.accountAttributes;
          if (attrs) {
              const gates = node.featureGates || {};
              const isPro = Boolean(attrs.isTier1ConsumerAccount);
              const isUltra = Boolean(attrs.isTier2ConsumerAccount);
              const isNeon = Boolean(attrs.isTierNeonConsumerAccount);
              if (!isPro && !isUltra && !isNeon && (gates.canSeeHeliumToTier1Upsell || gates.canSeeTierHeliumLogo)) {
                  hit = 'PLUS';
              }
          }
          for (const v of Object.values(node)) {
              if (v && typeof v === 'object') walk(v);
          }
      };

      walk(root);
      return hit;
  }

  function compute(data, planHint = null, now = Date.now()) {
      if (!data) return null;
      const pools = Array.isArray(data.pools) ? data.pools : [];
      const parsedTier = parseTier(data.subscriptionTier);
      // 侧栏徽标显示付费档时，绝不允许再渲染成 Free —— 那说明取数失败或账号没对齐
      const planIsPaid = planHint === 'PLUS' || planHint === 'PRO' || planHint === 'ULTRA' || planHint === 'ULTRA_LITE';
      // 只要拿到了配额池数据，就一定不是免费账号（免费账号的 pools 始终为空）
      const isFreeAccount = !planIsPaid && pools.length === 0 && (Boolean(data.isFree) || parsedTier === 'FREE' || planHint === 'FREE');

      if (isFreeAccount) {
          return {
              tier: 'FREE',
              isFree: true,
              session: { pct: 0, level: 'ok', isFree: true },
              weekly: { pct: 0, level: 'ok', isFree: true },
          };
      }

      let tier = planHint;
      if (!tier) {
          tier = parsedTier === 'PRO' && data.tierHint === 'PLUS' ? 'PLUS' : parsedTier || data.tierHint || null;
      }
      if (pools.length > 0 && tier === 'FREE' && !/^TIER_?0$/i.test(String(data.subscriptionTier || ''))) tier = null;

      const pool = (type, windowMs) => {
          const p = pools.find((x) => x?.poolType === type);
          if (!p) return null;

          const pct = clamp((Number(p.percentageUsed) || 0) * 100);
          const resetAt = Date.parse(p.gxu?.windowRefreshesAt || '');
          const hasReset = Number.isFinite(resetAt);

          let elapsed = null;
          let runOutMs = null;
          if (hasReset) {
              const elapsedMs = Math.max(0, now - (resetAt - windowMs));
              elapsed = clamp(elapsedMs / windowMs, 0, 1);
              runOutMs = predictRunOut(pct, elapsedMs, resetAt, windowMs, now);
          }
          return { pct, level: levelOf(pct), resetAt: hasReset ? resetAt : null, elapsed, runOutMs };
      };

      return {
          tier,
          session: pool('GXU_FIVE_HOURLY', CFG.sessionWindowMs),
          weekly: pool('GXU_WEEKLY', CFG.weeklyWindowMs),
      };
  }

  // src/account.js
  function getCurrentUser() {
      const signOutLink = document.querySelector('a[href*="SignOutOptions"]');
      const href = signOutLink?.href || '';

      let index = '0';
      let match = location.pathname.match(/^\/u\/(\d+)/);

      if (!match) {
          const base = document.querySelector('base');
          match = (base?.getAttribute('href') || '').match(/\/u\/(\d+)\/?/);
      }
      if (!match) {
          const authuser = new URLSearchParams(location.search).get('authuser');
          if (authuser && /^\d+$/.test(authuser)) match = [null, authuser];
      }
      if (!match) match = href.match(/\/u\/(\d+)/);
      if (match) index = match[1];

      const pathPrefix = index === '0' && !match ? '' : `/u/${index}`;
      const usagePath = pathPrefix ? `${pathPrefix}/usage` : '/usage';

      const aria = signOutLink?.getAttribute('aria-label') ||
          document.querySelector('a[aria-label*="Google"][aria-label*="@"]')?.getAttribute('aria-label') || '';
      let email = '';
      let name = '';
      const emailMatch = aria.match(/\(([^)]+@[^)]+)\)/);
      if (emailMatch) email = emailMatch[1].trim();
      const nameMatch = aria.match(/Google (?:账号|Account)[：:]\s*([^\n(]+)/);
      if (nameMatch) name = nameMatch[1].trim();
      if (!email) {
          const footerInfo = document.querySelector('sidenav-mavatar-footer .mavatar-user-info, .mavatar-footer-left .mavatar-user-info');
          const fMatch = (footerInfo?.textContent || '').match(/([\w.+-]+@[\w-]+\.[\w.-]+)/);
          if (fMatch) email = fMatch[1].trim();
      }

      return { index, pathPrefix, usagePath, name, email };
  }

  function detectPlanBadge() {
      const parseBadge = (txt) => {
          const s = String(txt || '').replace(/\s+/g, ' ').trim();
          if (!s || s.length > 24) return null;
          return parseTier(s);
      };

      const scoped =
          document.querySelector('sidenav-mavatar-footer .mavatar-tier-label') ||
          document.querySelector('.mavatar-footer-left .mavatar-tier-label') ||
          document.querySelector('sidenav-mavatar [class*="tier-label"]');
      const scopedTier = parseBadge(scoped?.textContent);
      if (scopedTier) return scopedTier;

      const fallback = [...document.querySelectorAll('[class*="mavatar-tier-label"]')].find(
          (n) => !n.closest('[role="dialog"], .cdk-overlay-container'),
      );
      return parseBadge(fallback?.textContent);
  }

  async function fetchUsage(force) {
      const currentUser = getCurrentUser();
      const userSwitched = !S.user || S.user.usagePath !== currentUser.usagePath;
      S.user = currentUser;

      if (userSwitched) {
          S.data = null;
          S.view = null;
          S.lastReply = null;
          S.lastFetchAt = 0;
          S.error = null;
          S.emailTries = 0;
          force = true;
          S.inflight = null;
          S.fetchGen++;
      }

      if (!force && S.data && Date.now() - S.lastFetchAt < CFG.minFetchGap) return S.data;
      if (S.inflight) return S.inflight;

      const myGen = S.fetchGen;
      const targetUrl = S.user?.usagePath || '/usage';

      S.inflight = (async () => {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), CFG.fetchTimeout);
          try {
              const res = await fetch(targetUrl, { credentials: 'include', cache: 'no-store', signal: ctrl.signal });
              if (myGen !== S.fetchGen) return S.data;
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              const html = await res.text();
              if (myGen !== S.fetchGen) return S.data;

              const { items: arr, chunkLen, streamIds } = parseUsageChunks(html);
              if (!chunkLen) throw new Error(`No chunk found in ${targetUrl}`);
              if (!arr.length) throw new Error(`Failed to parse chunk JSON from ${targetUrl}`);
              if (myGen !== S.fetchGen) return S.data;

              let info = findUsageInfo(arr);

              if (info && !info.subscriptionTier) {
                  const tierHint = scanTier(arr);
                  const hasPools = Array.isArray(info.pools) && info.pools.length > 0;
                  if (tierHint && (tierHint !== 'FREE' || !hasPools)) info = { ...info, subscriptionTier: tierHint };
              }
              if (info) {
                  const flagTier = inferTierFromFlags(arr);
                  if (flagTier) info = { ...info, tierHint: flagTier };
              }

              if (!info) {
                  const list = Array.isArray(arr) ? arr : [];
                  const hasNullViewer = list.some((i) => i?.data && i.data.viewer === null);
                  const badge = detectPlanBadge();
                  const badgePaid = badge && badge !== 'FREE';

                  S.diag = {
                      at: new Date().toISOString(),
                      url: targetUrl,
                      pagePath: location.pathname,
                      status: res.status,
                      htmlLen: html.length,
                      chunkLen,
                      streamIds,
                      foundInfo: false,
                      viewerNull: hasNullViewer,
                      badge,
                      items: list.length,
                      keys: list.map((i) => Object.keys(i?.data?.viewer || {}).slice(0, 8)).slice(0, 3),
                  };

                  if (hasNullViewer && badgePaid) {
                      // 付费徽标却拿到匿名数据：多半是查错了账号，绝不能再假装 Free
                      throw new Error(`Account mismatch: ${targetUrl} viewer=null while badge is ${badge}`);
                  }
                  if (hasNullViewer) {
                      info = {
                          subscriptionTier: 'FREE',
                          isFree: true,
                          pools: [],
                          advancedSettings: null,
                          useOverageAiCredits: false,
                      };
                  } else {
                      throw new Error('getUsageInfo not present in response');
                  }
              }
              if (info) {
                  S.diag = {
                      at: new Date().toISOString(),
                      url: targetUrl,
                      pagePath: location.pathname,
                      status: res.status,
                      htmlLen: html.length,
                      chunkLen,
                      streamIds,
                      foundInfo: true,
                      viewerNull: false,
                      badge: detectPlanBadge(),
                      pools: Array.isArray(info.pools) ? info.pools.length : 0,
                      subscriptionTier: info.subscriptionTier ?? null,
                  };
              }
              S.data = info;
              S.lastFetchAt = Date.now();
              S.error = null;
          } catch (err) {
              if (myGen !== S.fetchGen) return S.data;
              S.error = err?.name === 'AbortError' ? 'Timeout' : String(err?.message || err);
              S.diag = { ...(S.diag || {}), at: new Date().toISOString(), error: S.error };
              console.warn('[Gemini Usage Tracker] fetchUsage error:', err, S.diag);
          } finally {
              clearTimeout(timer);
              if (myGen === S.fetchGen) S.inflight = null;
          }
          return S.data;
      })();

      return S.inflight;
  }

  // src/prefs.js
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

  function isConversationPath(pathname = '') {
      const p = String(pathname || '');
      return /^(?:\/u\/\d+)?\/(?:app\/[^/?#]+|gem\/[^/?#]+\/[^/?#]+)/.test(p);
  }

  function isNewChatPath(pathname = '') {
      const p = String(pathname || '');
      return /^(?:\/u\/\d+)?(?:\/|\/app\/?|\/gem\/[^/?#]+\/?)$/.test(p);
  }

  function normalizeLabel(text) {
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

  function normalizeThinkingLevel(text) {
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

  function extractLevelFromLabel(text) {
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

  function isThinkingLevelGroup(labels) {
      if (!Array.isArray(labels) || labels.length < 2) return false;
      const found = new Set();
      for (const raw of labels) {
          const key = normalizeThinkingLevel(raw) || extractLevelFromLabel(raw);
          if (key && CORE_LEVELS.has(key)) found.add(key);
      }
      return found.size >= 2;
  }

  function matchModelOption(optionTitle, fullText, savedModel) {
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

  function matchThinkingOption(optionTitle, fullText, savedThinking) {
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

  function getPrefs() {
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

  function savePrefs(patch) {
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

  function setSavedModel(label) {
      const clean = String(label || '').replace(/\s+/g, ' ').trim();
      if (!clean || clean.length > 40) {
          return savePrefs({ model: null });
      }
      return savePrefs({
          model: { label: clean, norm: normalizeLabel(clean) },
      });
  }

  function setSavedThinking(key, label) {
      if (!key) return savePrefs({ thinking: null });
      return savePrefs({
          thinking: { key, label: label || key },
      });
  }

  function setPrefsEnabled(enabled) {
      return savePrefs({ enabled: Boolean(enabled) });
  }

  let onChangeCb = null;
  function setPrefsChangeListener(fn) {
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

  function findModelPickerBtn() {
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

  function findThinkingPickerBtn() {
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

  function extractOptionTitle(el) {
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

  function setupPrefsListeners() {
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

  function onNewChatRoute() {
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

  function scheduleApplyNewChatPrefs(delayMs = 300, attempt = 0) {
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
  async function applyThinkingNow(key, label) {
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

  // src/styles.css
  const cssText = `
#gut, #gut * { box-sizing: border-box; }
#gut {
    --gut-text: var(--gem-sys-color--on-surface, var(--gem-sys-color-on-surface, #1f1f1f));
    --gut-text-2: var(--gem-sys-color--on-surface-variant, var(--gem-sys-color-on-surface-variant, #444746));
    --gut-text-3: var(--gem-sys-color--outline, var(--gem-sys-color-outline, #747775));
    --gut-panel-bg: var(--gem-sys-color--surface-container-lowest, var(--gem-sys-color-surface-container-lowest, #ffffff));
    --gut-surface: var(--gem-sys-color--surface-container, var(--gem-sys-color-surface-container, #f0f4f9));
    --gut-surface-high: var(--gem-sys-color--surface-container-low, var(--gem-sys-color-surface-container-low, #f8fafd));
    --gut-track: rgba(31, 31, 31, 0.085);
    --gut-state: rgba(31, 31, 31, 0.055);
    --gut-state-press: rgba(31, 31, 31, 0.105);
    --gut-border: rgba(15, 23, 42, 0.09);
    --gut-card-border: rgba(15, 23, 42, 0.065);
    --gut-card-border-hover: rgba(15, 23, 42, 0.12);
    --gut-shadow: 0 12px 34px -6px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.06);
    --gut-primary: var(--gem-sys-color--primary, var(--gem-sys-color-primary, #0b57d0));
    --gut-primary-end: #4285f4;
    --gut-primary-bg: var(--gem-sys-color--primary-container, var(--gem-sys-color-primary-container, #d3e3fd));
    --gut-primary-on-bg: var(--gem-sys-color--on-primary-container, var(--gem-sys-color-on-primary-container, #0842a0));
    --gut-ok-dot: #188038;
    --gut-warn: #e37400;   --gut-warn-end: #f9ab00;   --gut-warn-t: #b06000;   --gut-warn-bg: rgba(249, 171, 0, 0.14);
    --gut-danger: #d93025; --gut-danger-end: #ea4335; --gut-danger-t: #b3261e; --gut-danger-bg: rgba(217, 48, 37, 0.12);

    --gut-card: #f6f8fc;
    --gut-card: color-mix(in srgb, var(--gut-primary) 3.5%, var(--gut-surface-high));
    --gut-strip-bg: var(--lumi-sys-color--surface, var(--gem-sys-color--surface, #faf9f9));
    --gut-strip-sub: #5f6368;
    --gut-ring-bg: rgba(255, 255, 255, 0.88);
    --gut-ring-bg-hover: #ffffff;
    --gut-ring-shadow: 0 2px 10px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.05);

    width: 100%;
    max-width: var(--gut-w, 760px);
    margin: 6px auto 2px;
    padding: 0;
    position: relative;
    z-index: 50;
    text-align: left;
    font-family: 'Google Sans Flex', 'Google Sans Text', 'Google Sans', 'Segoe UI', Roboto, 'Microsoft YaHei', sans-serif;
    font-variant-numeric: tabular-nums;
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: translateY(4px);
    transition: opacity 0.25s cubic-bezier(0.2, 0, 0, 1), transform 0.25s cubic-bezier(0.2, 0, 0, 1), visibility 0s linear 0.25s;
}
#gut.is-ready {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transition: opacity 0.25s cubic-bezier(0.05, 0.7, 0.1, 1), transform 0.25s cubic-bezier(0.05, 0.7, 0.1, 1), visibility 0s;
}
#gut.is-open {
    z-index: 1000 !important;
}
#gut[data-theme="dark"] {
    --gut-text: var(--gem-sys-color--on-surface, var(--gem-sys-color-on-surface, #e3e3e3));
    --gut-text-2: var(--gem-sys-color--on-surface-variant, var(--gem-sys-color-on-surface-variant, #c4c7c5));
    --gut-text-3: var(--gem-sys-color--outline, var(--gem-sys-color-outline, #8e918f));
    --gut-surface: var(--gem-sys-color--surface-container, var(--gem-sys-color-surface-container, #1e1f20));
    --gut-surface-high: var(--gem-sys-color--surface-container-high, var(--gem-sys-color-surface-container-high, #282a2c));
    --gut-panel-bg: #232528;
    --gut-panel-bg: color-mix(in srgb, var(--gut-surface) 45%, var(--gut-surface-high));
    --gut-track: rgba(255, 255, 255, 0.10);
    --gut-state: rgba(255, 255, 255, 0.065);
    --gut-state-press: rgba(255, 255, 255, 0.12);
    --gut-border: rgba(255, 255, 255, 0.10);
    --gut-card-border: rgba(255, 255, 255, 0.07);
    --gut-card-border-hover: rgba(255, 255, 255, 0.13);
    --gut-shadow: 0 16px 42px rgba(0, 0, 0, 0.60), 0 4px 12px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    --gut-primary: var(--gem-sys-color--primary, var(--gem-sys-color-primary, #a8c7fa));
    --gut-primary-end: #8ab4f8;
    --gut-primary-bg: var(--gem-sys-color--primary-container, var(--gem-sys-color-primary-container, #1f3760));
    --gut-primary-on-bg: var(--gem-sys-color--on-primary-container, var(--gem-sys-color-on-primary-container, #d3e3fd));
    --gut-ok-dot: #81c995;
    --gut-warn: #fbbc04;   --gut-warn-end: #fde293;   --gut-warn-t: #fdd663;   --gut-warn-bg: rgba(253, 214, 99, 0.14);
    --gut-danger: #ea4335; --gut-danger-end: #f6aea9; --gut-danger-t: #f28b82; --gut-danger-bg: rgba(242, 139, 130, 0.15);
    --gut-card: #2b2d31;
    --gut-card: color-mix(in srgb, var(--gut-primary) 5%, var(--gut-surface-high));
    --gut-strip-bg: var(--lumi-sys-color--surface, var(--gem-sys-color--surface, #131314));
    --gut-strip-sub: #a8acab;
    --gut-ring-bg: rgba(30, 31, 32, 0.88);
    --gut-ring-bg-hover: rgba(40, 42, 44, 0.96);
    --gut-ring-shadow: 0 4px 14px rgba(0, 0, 0, 0.36), 0 1px 3px rgba(0, 0, 0, 0.28);
}

#gut [data-level="ok"]     { --lv: var(--gut-primary); --lv-end: var(--gut-primary-end); --lv-t: var(--gut-text);     --lv-bg: transparent; }
#gut [data-level="warn"]   { --lv: var(--gut-warn);    --lv-end: var(--gut-warn-end);    --lv-t: var(--gut-warn-t);   --lv-bg: var(--gut-warn-bg); }
#gut [data-level="danger"] { --lv: var(--gut-danger);  --lv-end: var(--gut-danger-end);  --lv-t: var(--gut-danger-t); --lv-bg: var(--gut-danger-bg); }

#gut button { appearance: none; background: transparent; border: 0; padding: 0; font: inherit; color: inherit; cursor: pointer; }
#gut svg { display: block; flex-shrink: 0; }
#gut [hidden] { display: none !important; }
#gut button:focus-visible, #gut a:focus-visible, #gut .gut-strip:focus-visible, #gut .gut-ring:focus-visible {
    outline: 2px solid var(--gut-primary);
    outline-offset: 2px;
}

/* ── 对话页右侧环形模式（ChatGPT 风格） ── */
#gut:not(.is-ring) .gut-ring { display: none; }
#gut.is-ring {
    position: fixed;
    left: var(--gut-ring-left, -9999px);
    top: var(--gut-ring-top, -9999px);
    width: 42px;
    height: 42px;
    max-width: none;
    margin: 0;
    z-index: 60;
}
#gut.is-ring .gut-strip { display: none; }

#gut .gut-ring {
    position: relative;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--gut-ring-bg);
    border: 1px solid var(--gut-border);
    box-shadow: var(--gut-ring-shadow);
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
#gut .gut-ring:hover {
    background: var(--gut-ring-bg-hover);
    border-color: var(--gut-card-border-hover);
    transform: scale(1.06);
}
#gut .gut-ring:active {
    transform: scale(0.95);
}
#gut.is-open .gut-ring,
#gut.is-pinned .gut-ring {
    background: var(--gut-ring-bg-hover);
    border-color: color-mix(in srgb, var(--gut-primary) 42%, var(--gut-border));
    box-shadow: var(--gut-ring-shadow), 0 0 0 3px color-mix(in srgb, var(--gut-primary) 12%, transparent);
}
#gut.is-generating .gut-ring {
    border-color: rgba(155, 114, 203, 0.36);
    box-shadow: var(--gut-ring-shadow), 0 0 12px rgba(155, 114, 203, 0.24);
}
#gut.is-done .gut-ring {
    animation: gut-done-flash 0.7s cubic-bezier(0.2, 0, 0, 1);
}

#gut .gut-ring-svg {
    width: 38px;
    height: 38px;
    display: block;
    overflow: visible;
}
#gut .gut-ring-track {
    stroke: var(--gut-track);
}
#gut .gut-ring-arc {
    stroke: var(--lv, var(--gut-primary));
    transform: rotate(-90deg);
    transform-origin: 20px 20px;
    transition: stroke-dashoffset 0.55s cubic-bezier(0.2, 0, 0, 1), stroke 0.3s ease, opacity 0.25s ease;
}
#gut:not(.is-generating):not(.is-loading) .gut-ring[data-level="danger"] .gut-ring-arc {
    animation: gut-danger-pulse 2.2s ease-in-out infinite;
}
#gut.is-generating .gut-ring-svg {
    animation: gut-spin 1.6s linear infinite;
}
#gut.is-generating .gut-ring-arc {
    stroke: url(#gut-ring-grad);
    transition: stroke-dashoffset 0.25s ease;
}
#gut.is-loading:not(.is-generating) .gut-ring-svg {
    animation: gut-spin 1.4s linear infinite;
}
#gut.is-loading:not(.is-generating) .gut-ring-arc {
    stroke: var(--gut-text-3);
    opacity: 0.6;
}

#gut .gut-ring-label {
    position: absolute;
    inset: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding-top: 1px;
    gap: 0.5px;
    line-height: 1;
    pointer-events: none;
    color: var(--lv-t, var(--gut-text));
    font-variant-numeric: tabular-nums;
}
#gut .gut-ring-val {
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: -0.3px;
}
#gut .gut-ring[data-wide="1"] .gut-ring-val {
    font-size: 9px;
    letter-spacing: -0.45px;
}
#gut .gut-ring[data-state="free"] .gut-ring-val {
    font-size: 8.5px;
    font-weight: 600;
    color: var(--gut-primary);
}
#gut .gut-ring[data-state="delta"] .gut-ring-val,
#gut .gut-ring[data-state="delta"] .gut-ring-unit {
    color: var(--gut-primary);
}
#gut .gut-ring-unit {
    font-size: 7px;
    font-weight: 500;
    opacity: 0.72;
    margin-top: 1px;
}

#gut .gut-ring-pin-dot {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--gut-primary);
    box-shadow: 0 0 0 1.5px var(--gut-ring-bg);
    opacity: 0;
    transform: scale(0.5);
    pointer-events: none;
    transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
#gut.is-pinned .gut-ring-pin-dot {
    opacity: 1;
    transform: scale(1);
}

#gut.is-ring .gut-panel {
    left: auto;
    right: var(--gut-ring-panel-right, 0px);
    bottom: calc(100% + 10px);
    width: var(--gut-ring-panel-w, 540px);
    transform-origin: bottom right;
}
#gut.is-ring .gut-panel::after {
    height: 18px;
}

#gut .gut-sr-only {
    position: absolute; width: 1px; height: 1px;
    padding: 0; margin: -1px; overflow: hidden;
    clip: rect(0,0,0,0); white-space: nowrap; border: 0;
}

/* ── 常驻条 ── */
#gut .gut-strip {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 7px 17px 8px;
    margin: 0;
    border-radius: 14px;
    background-color: transparent;
    cursor: pointer;
    user-select: none;
    outline: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 0.2s cubic-bezier(0.2, 0, 0, 1);
}
/* 无边界柔雾托底：保留原生渐隐与输入框阴影，仅在文字与进度条区域羽化柔化底层正文 */
#gut .gut-strip::before {
    content: '';
    position: absolute;
    inset: -2px -14px -6px;
    z-index: -1;
    pointer-events: none;
    background-color: color-mix(in srgb, var(--gut-strip-bg) 76%, transparent);
    -webkit-backdrop-filter: blur(6px);
    backdrop-filter: blur(6px);
    -webkit-mask-image:
        linear-gradient(to bottom, transparent 0%, #000 26%, #000 76%, transparent 100%),
        linear-gradient(to right, transparent 0%, #000 6%, #000 94%, transparent 100%);
    -webkit-mask-composite: source-in;
    mask-image:
        linear-gradient(to bottom, transparent 0%, #000 26%, #000 76%, transparent 100%),
        linear-gradient(to right, transparent 0%, #000 6%, #000 94%, transparent 100%);
    mask-composite: intersect;
}
#gut:not(.is-open) .gut-strip:hover { background-color: var(--gut-state); }
#gut:not(.is-open) .gut-strip:active { background-color: var(--gut-state-press); }
#gut.is-open .gut-strip { background-color: transparent; }

.input-area-container.is-zero-state #gut .gut-strip::before,
body.zero-state-theme #gut .gut-strip::before { display: none; }

/* 整数像素 scaleY(0.75 -> 1) 避免 3px/4px 切换导致的布局抖动与亚像素模糊 */
#gut .gut-bar {
    order: 2;
    height: 4px;
    margin: 0;
    border-radius: 999px;
    background: rgba(31, 31, 31, 0.12);
    box-shadow: 0 0 8px 2px color-mix(in srgb, var(--gut-strip-bg) 70%, transparent);
    overflow: hidden;
    position: relative;
    transform: scaleY(0.75);
    transform-origin: center;
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), background-color 0.2s ease, box-shadow 0.3s ease;
}
#gut[data-theme="dark"] .gut-bar { background: rgba(255, 255, 255, 0.15); }
.input-area-container.is-zero-state #gut:not(.is-generating) .gut-bar,
body.zero-state-theme #gut:not(.is-generating) .gut-bar { box-shadow: none; }
#gut .gut-strip:hover .gut-bar,
#gut.is-open .gut-bar,
#gut.is-generating .gut-bar {
    transform: scaleY(1);
}
#gut.is-generating .gut-bar {
    box-shadow: 0 0 10px rgba(155, 114, 203, 0.35);
}

#gut .gut-fill {
    height: 100%;
    width: 0;
    border-radius: 999px;
    position: relative;
    overflow: hidden;
    background: linear-gradient(90deg, var(--lv, var(--gut-primary)), var(--lv-end, var(--gut-primary)));
    transition: width 0.55s cubic-bezier(0.2, 0, 0, 1), min-width 0.3s ease, opacity 0.25s ease, background-color 0.3s ease;
}

#gut:not(.is-generating):not(.is-loading) .gut-fill[data-level="danger"] {
    animation: gut-danger-pulse 2.2s ease-in-out infinite;
}
@keyframes gut-danger-pulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.66; }
}

#gut.is-generating .gut-fill {
    width: 100% !important;
    min-width: 0 !important;
    opacity: 1 !important;
    background: transparent;
}
#gut.is-generating .gut-fill::after {
    content: '';
    position: absolute;
    inset: 0;
    width: 200%;
    background: linear-gradient(90deg, #4285f4 0%, #9b72cb 17.5%, #d96570 34%, #4285f4 50%, #9b72cb 67.5%, #d96570 84%, #4285f4 100%);
    will-change: transform;
    animation: gut-flow 1.6s linear infinite, gut-fade-in 0.35s cubic-bezier(0.23, 1, 0.32, 1);
}
@keyframes gut-fade-in {
    from { opacity: 0; }
}
@keyframes gut-flow {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
}

#gut.is-done .gut-fill {
    animation: gut-done-flash 0.7s cubic-bezier(0.2, 0, 0, 1);
}
@keyframes gut-done-flash {
    0%   { filter: brightness(1); }
    40%  { filter: brightness(1.45); }
    100% { filter: brightness(1); }
}

#gut.is-loading:not(.is-generating) .gut-fill,
#gut.is-loading .gut-row-fill {
    width: 100% !important;
    min-width: 0 !important;
    opacity: 0.45 !important;
    background: transparent;
}
#gut.is-loading:not(.is-generating) .gut-fill::after,
#gut.is-loading .gut-row-fill::after {
    content: '';
    position: absolute;
    inset: 0;
    width: 200%;
    background: linear-gradient(90deg, var(--gut-track) 0%, var(--gut-text-3) 25%, var(--gut-track) 50%, var(--gut-text-3) 75%, var(--gut-track) 100%);
    will-change: transform;
    animation: gut-flow 1.5s linear infinite;
}

#gut .gut-meta {
    order: 1;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    font-size: 12px;
    line-height: 16px;
    letter-spacing: 0.1px;
    color: var(--gut-strip-sub);
    text-shadow: 0 0 6px var(--gut-strip-bg), 0 0 12px var(--gut-strip-bg);
    white-space: nowrap;
}
.input-area-container.is-zero-state #gut .gut-meta,
body.zero-state-theme #gut .gut-meta { text-shadow: none; }
#gut .gut-meta-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
#gut .gut-meta-right { display: flex; align-items: center; gap: 5px; flex-shrink: 0; max-width: 45%; }

#gut .gut-dot {
    width: 3px; height: 3px; border-radius: 50%;
    background: currentColor; opacity: 0.6; flex-shrink: 0;
}

#gut .gut-live-dot {
    display: none;
    width: 6px; height: 6px; border-radius: 50%;
    background: linear-gradient(135deg, #4285f4, #d96570);
    flex-shrink: 0;
    animation: gut-live-ring 1.3s ease-in-out infinite;
}
#gut.is-generating .gut-live-dot { display: inline-block; }
@keyframes gut-live-ring {
    0%, 100% { transform: scale(0.9); box-shadow: 0 0 0 0 rgba(155, 114, 203, 0.5); }
    50%      { transform: scale(1.1); box-shadow: 0 0 0 4px rgba(155, 114, 203, 0); }
}
@keyframes gut-pulse {
    0%, 100% { transform: scale(0.85); opacity: 0.65; }
    50%      { transform: scale(1.15); opacity: 1; }
}

#gut .gut-main {
    color: var(--gut-text-2);
    font-weight: 500;
    flex-shrink: 0;
    transition: color 0.15s ease;
}
#gut .gut-strip:hover .gut-main, #gut.is-open .gut-main, #gut.is-generating .gut-main { color: var(--gut-text); }

#gut .gut-main[data-level="warn"]   { color: var(--gut-warn-t); }
#gut .gut-main[data-level="danger"] { color: var(--gut-danger-t); font-weight: 600; }

#gut .gut-sub { overflow: hidden; text-overflow: ellipsis; min-width: 0; flex-shrink: 1; }
#gut .gut-sub[data-tone="error"] { color: var(--gut-danger-t); font-weight: 500; }
#gut .gut-sub[data-tone="delta"] { color: var(--gut-primary); font-weight: 500; }

#gut .gut-plan {
    color: var(--gut-text-2);
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    transition: color 0.15s ease;
}
#gut .gut-strip:hover .gut-plan, #gut.is-open .gut-plan { color: var(--gut-text); }
#gut .gut-plan[data-level="warn"]   { color: var(--gut-warn-t); font-weight: 500; }
#gut .gut-plan[data-level="danger"] { color: var(--gut-danger-t); font-weight: 600; }

#gut .gut-chevron {
    color: var(--gut-strip-sub);
    opacity: 0.85;
    transition: transform 0.24s cubic-bezier(0.2, 0, 0, 1), opacity 0.15s ease, color 0.15s ease;
}
#gut .gut-strip:hover .gut-chevron { opacity: 1; color: var(--gut-text-2); }
#gut.is-open .gut-chevron { transform: rotate(180deg); opacity: 1; color: var(--gut-text); }
#gut.is-pinned .gut-chevron { color: var(--gut-primary); }

/* ── 悬浮面板：紧贴常驻条上方完全遮住输入框底边圆角，同时保持弹性浮出动效 ── */
#gut .gut-panel {
    position: absolute;
    left: 0; right: 0; width: auto;
    bottom: 100%;
    overflow: visible;
    padding: 15px 16px 13px;
    display: flex;
    flex-direction: column;
    gap: 13px;
    background: var(--gut-panel-bg);
    border: 1px solid var(--gut-border);
    border-radius: 20px;
    box-shadow: var(--gut-shadow);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform-origin: bottom center;
    transform: translateY(6px) scale(0.985);
    transition: opacity 0.16s cubic-bezier(0.2, 0, 0, 1), transform 0.22s cubic-bezier(0.2, 0, 0, 1), visibility 0s linear 0.22s;
    z-index: 1001;
}
#gut.is-open .gut-panel {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0) scale(1);
    transition: opacity 0.18s cubic-bezier(0.05, 0.7, 0.1, 1), transform 0.24s cubic-bezier(0.05, 0.7, 0.1, 1), visibility 0s;
}
#gut:not(.is-open) .gut-panel, #gut:not(.is-open) .gut-panel * {
    pointer-events: none !important;
}
#gut .gut-panel::after {
    content: '';
    position: absolute;
    left: 0; right: 0; top: 100%;
    height: 16px;
}

#gut .gut-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0;
}
#gut .gut-head-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
}
#gut .gut-head-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px; height: 32px;
    border-radius: 10px;
    background: rgba(66, 133, 244, 0.08);
    background: linear-gradient(135deg, rgba(66, 133, 244, 0.10), rgba(155, 114, 203, 0.10));
    flex-shrink: 0;
}
#gut[data-theme="dark"] .gut-head-icon {
    background: linear-gradient(135deg, rgba(168, 199, 250, 0.12), rgba(155, 114, 203, 0.14));
}
#gut .gut-gemini-logo { width: 20px; height: 20px; display: block; object-fit: contain; }
#gut .gut-sparkle-fallback { color: var(--gut-primary); }
#gut .gut-head-text { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
#gut .gut-head-line { display: flex; align-items: center; gap: 7px; min-width: 0; }
#gut .gut-title { font-size: 14.5px; line-height: 19px; font-weight: 600; letter-spacing: -0.15px; color: var(--gut-text); flex-shrink: 0; }

#gut .gut-tier {
    display: inline-flex;
    align-items: center;
    height: 19px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.25px;
    flex-shrink: 0;
    background: var(--gut-state);
    border: 1px solid var(--gut-card-border);
    color: var(--gut-text-2);
}
#gut .gut-tier[data-tier="PLUS"] {
    background: rgba(0, 123, 131, 0.10);
    border-color: rgba(0, 123, 131, 0.20);
    color: #007b83;
}
#gut[data-theme="dark"] .gut-tier[data-tier="PLUS"] {
    background: rgba(120, 217, 236, 0.14);
    border-color: rgba(120, 217, 236, 0.22);
    color: #78d9ec;
}
#gut .gut-tier[data-tier="PRO"] {
    background: var(--gut-primary-bg);
    border-color: rgba(11, 87, 208, 0.14);
    color: var(--gut-primary-on-bg);
}
#gut[data-theme="dark"] .gut-tier[data-tier="PRO"] {
    border-color: rgba(138, 180, 248, 0.22);
}
#gut .gut-tier[data-tier="ULTRA"],
#gut .gut-tier[data-tier="ULTRA_LITE"] {
    background: linear-gradient(135deg, rgba(66, 133, 244, 0.12), rgba(155, 114, 203, 0.16), rgba(217, 101, 112, 0.12));
    border-color: rgba(155, 114, 203, 0.25);
    color: #6b4aa8;
}
#gut[data-theme="dark"] .gut-tier[data-tier="ULTRA"],
#gut[data-theme="dark"] .gut-tier[data-tier="ULTRA_LITE"] {
    background: linear-gradient(135deg, rgba(138, 180, 248, 0.16), rgba(155, 114, 203, 0.24), rgba(242, 139, 130, 0.14));
    border-color: rgba(203, 182, 240, 0.26);
    color: #d7c7f7;
}

#gut .gut-account {
    max-width: 100%;
    font-size: 11.5px;
    line-height: 14px;
    color: var(--gut-text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

#gut .gut-head-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; margin-right: -5px; }

#gut .gut-icon-btn {
    width: 30px; height: 30px; border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--gut-text-2);
    transition: background-color 0.15s ease, color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}
#gut .gut-icon-btn:hover { background: var(--gut-state); color: var(--gut-text); }
#gut .gut-icon-btn:active { background: var(--gut-state-press); transform: scale(0.93); }

#gut .gut-pin svg { transform: rotate(35deg); transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1); }
#gut .gut-pin[aria-pressed="true"] {
    background: var(--gut-primary-bg);
    color: var(--gut-primary-on-bg);
    box-shadow: inset 0 0 0 1px rgba(11, 87, 208, 0.15);
}
#gut[data-theme="dark"] .gut-pin[aria-pressed="true"] {
    box-shadow: inset 0 0 0 1px rgba(138, 180, 248, 0.24);
}
#gut .gut-pin[aria-pressed="true"] svg { transform: rotate(0deg); }

#gut .gut-refresh[aria-busy="true"] { opacity: 0.8; }
#gut .gut-refresh[aria-busy="true"] svg { animation: gut-spin 0.75s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
@keyframes gut-spin { to { transform: rotate(360deg); } }

/* ── 用量卡片：双列紧凑网格 + 精致边框与层级 ── */
#gut .gut-rows {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    max-height: max(120px, calc(100dvh - 220px));
    overflow-y: auto;
    scrollbar-width: none;
}
#gut .gut-rows::-webkit-scrollbar {
    display: none;
}
#gut .gut-row {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 13px 14px 12px;
    border-radius: 15px;
    background: var(--gut-card);
    border: 1px solid var(--gut-card-border);
    transition: border-color 0.25s ease, background-color 0.25s ease;
}
#gut .gut-row:hover {
    border-color: var(--gut-card-border-hover);
}
#gut .gut-row:only-child {
    grid-column: 1 / -1;
}
#gut .gut-row[data-level="warn"] {
    background: color-mix(in srgb, var(--gut-warn) 4%, var(--gut-card));
    border-color: color-mix(in srgb, var(--gut-warn) 26%, var(--gut-card-border));
}
#gut .gut-row[data-level="danger"] {
    background: color-mix(in srgb, var(--gut-danger) 5%, var(--gut-card));
    border-color: color-mix(in srgb, var(--gut-danger) 30%, var(--gut-card-border));
}
#gut .gut-row[data-reset="soon"] {
    border-color: var(--gut-warn);
}
@supports (border-color: color-mix(in srgb, orange 55%, transparent)) {
    #gut .gut-row[data-reset="soon"] {
        border-color: color-mix(in srgb, var(--gut-warn) 58%, transparent);
    }
}

#gut .gut-row-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}
#gut .gut-row-title-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
}
#gut .gut-row-title {
    font-size: 13px;
    font-weight: 600;
    line-height: 17px;
    color: var(--gut-text);
}
#gut .gut-row-sub-wrap {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 5px;
    font-size: 11px;
    line-height: 14px;
    color: var(--gut-text-3);
}
#gut .gut-row-win { font-weight: 400; }
#gut .gut-row-elapsed {
    font-weight: 400;
    opacity: 0.9;
    transition: color 0.2s ease;
}
#gut .gut-row[data-pace="fast"] .gut-row-elapsed {
    color: var(--gut-warn-t);
    font-weight: 500;
    opacity: 1;
}

#gut .gut-row-pct {
    display: inline-flex;
    align-items: baseline;
    gap: 1px;
    padding: 2px 8px;
    margin: -2px -8px -2px 0;
    border-radius: 8px;
    background: var(--lv-bg, transparent);
    color: var(--lv-t, var(--gut-text));
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
    transition: color 0.3s, background-color 0.3s;
}
#gut .gut-row-pct-num {
    font-size: 22px;
    line-height: 24px;
    font-weight: 600;
    letter-spacing: -0.5px;
}
#gut .gut-row[data-free="1"] .gut-row-pct-num {
    font-size: 15px;
    line-height: 20px;
    font-weight: 600;
    letter-spacing: 0;
    color: var(--gut-primary);
}
#gut .gut-row-pct-unit {
    font-size: 12px;
    line-height: 14px;
    font-weight: 500;
    opacity: 0.65;
}

#gut .gut-row-track {
    position: relative;
    height: 8px;
    border-radius: 999px;
    background: var(--gut-track);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);
}
#gut[data-theme="dark"] .gut-row-track {
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.24);
}
#gut .gut-row-fill {
    height: 100%;
    width: 0;
    max-width: 100%;
    border-radius: 999px;
    position: relative;
    overflow: hidden;
    background: linear-gradient(90deg, var(--lv, var(--gut-primary)), var(--lv-end, var(--gut-primary)));
    transition: width 0.55s cubic-bezier(0.2, 0, 0, 1), min-width 0.3s ease, opacity 0.25s ease, background-color 0.3s;
}
#gut .gut-row-tick {
    position: absolute;
    top: -3px; bottom: -3px;
    width: 2.5px;
    border-radius: 999px;
    background: var(--gut-text-2);
    box-shadow: 0 0 0 2px var(--gut-card);
    opacity: 0.75;
    transform: translateX(-1.25px);
    transition: left 0.55s cubic-bezier(0.2, 0, 0, 1), width 0.15s ease, opacity 0.15s ease, background-color 0.2s ease;
}
#gut .gut-row[data-pace="fast"] .gut-row-tick {
    background: var(--gut-warn);
    opacity: 1;
}
#gut .gut-row-tick::after {
    content: '';
    position: absolute;
    top: -4px; bottom: -4px;
    left: -6px; right: -6px;
}
#gut .gut-row-tick:hover {
    width: 3.5px;
    transform: translateX(-1.75px);
    opacity: 1;
}

#gut .gut-row-foot {
    display: flex;
    flex-direction: column;
    gap: 7px;
    font-size: 11.5px;
    line-height: 16px;
    color: var(--gut-text-3);
}
#gut .gut-row-reset {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-height: 16px;
}
#gut .gut-row-reset span:first-child {
    color: var(--gut-text-2);
    font-weight: 500;
}
#gut .gut-row[data-reset="soon"] .gut-row-reset span:first-child {
    color: var(--gut-warn-t);
}

#gut .gut-row-hint {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    align-self: flex-start;
    padding: 4px 9px;
    border-radius: 8px;
    font-size: 11px;
    line-height: 15px;
    font-weight: 500;
    background: var(--gut-warn-bg);
    border: 1px solid rgba(227, 116, 0, 0.18);
    color: var(--gut-warn-t);
}
#gut .gut-row-hint[data-tone="danger"] {
    background: var(--gut-danger-bg);
    border-color: rgba(217, 48, 37, 0.22);
    color: var(--gut-danger-t);
}

/* ── 新对话记忆设置条 ── */
#gut .gut-prefs {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 12px;
    padding: 8px 12px;
    border-radius: 13px;
    background: var(--gut-card);
    border: 1px solid var(--gut-card-border);
    font-size: 11.5px;
    line-height: 16px;
    color: var(--gut-text-2);
    transition: opacity 0.2s ease, border-color 0.2s ease;
}
#gut .gut-prefs:hover {
    border-color: var(--gut-card-border-hover);
}
#gut .gut-prefs[data-disabled="1"] .gut-pref-model,
#gut .gut-prefs[data-disabled="1"] .gut-prefs-right {
    opacity: 0.5;
}
#gut .gut-prefs-left,
#gut .gut-prefs-right {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
}
#gut .gut-prefs-title {
    font-weight: 600;
    color: var(--gut-text);
    white-space: nowrap;
}
#gut .gut-prefs-label {
    color: var(--gut-text-3);
    white-space: nowrap;
}

#gut .gut-switch {
    position: relative;
    width: 28px;
    height: 16px;
    border-radius: 999px;
    background: var(--gut-track);
    border: 1px solid var(--gut-card-border);
    flex-shrink: 0;
    transition: background-color 0.2s ease, border-color 0.2s ease;
}
#gut .gut-switch.is-on {
    background: var(--gut-primary);
    border-color: transparent;
}
#gut .gut-switch-thumb {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24);
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
}
#gut[data-theme="dark"] .gut-switch.is-on .gut-switch-thumb {
    background: #0f172a;
}
#gut .gut-switch.is-on .gut-switch-thumb {
    transform: translateX(12px);
}

#gut .gut-pref-model {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 148px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--gut-state);
    border: 1px solid var(--gut-card-border);
    color: var(--gut-text-3);
    font-size: 11px;
    white-space: nowrap;
}
#gut .gut-pref-model[data-has="1"] {
    background: var(--gut-primary-bg);
    border-color: transparent;
    color: var(--gut-primary-on-bg);
    font-weight: 500;
}
#gut .gut-pref-model-text {
    overflow: hidden;
    text-overflow: ellipsis;
}
#gut .gut-pref-clear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    margin-right: -3px;
    border-radius: 50%;
    font-size: 12px;
    line-height: 1;
    opacity: 0.72;
    transition: background-color 0.15s ease, opacity 0.15s ease;
}
#gut .gut-pref-clear:hover {
    opacity: 1;
    background: rgba(0, 0, 0, 0.12);
}
#gut[data-theme="dark"] .gut-pref-clear:hover {
    background: rgba(255, 255, 255, 0.16);
}

#gut .gut-seg {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 999px;
    background: var(--gut-state);
    border: 1px solid var(--gut-card-border);
}
#gut .gut-seg-btn {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    line-height: 16px;
    font-weight: 500;
    color: var(--gut-text-2);
    white-space: nowrap;
    transition: background-color 0.15s ease, color 0.15s ease;
}
#gut .gut-seg-btn:hover {
    color: var(--gut-text);
    background: var(--gut-state);
}
#gut .gut-seg-btn.is-active {
    background: var(--gut-primary-bg);
    color: var(--gut-primary-on-bg);
    font-weight: 600;
}

/* ── 面板底部 ── */
#gut .gut-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-top: -2px;
    padding-top: 11px;
    border-top: 1px solid var(--gut-card-border);
    font-size: 12px;
    line-height: 16px;
    color: var(--gut-text-3);
}
#gut .gut-foot-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }

#gut .gut-status, #gut .gut-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 10px;
    border-radius: 999px;
    white-space: nowrap;
    text-decoration: none;
    transition: background-color 0.15s ease, color 0.15s ease, transform 0.12s ease;
}
#gut .gut-status {
    margin-left: -10px;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
}
#gut .gut-status:hover { background: var(--gut-state); color: var(--gut-text); }
#gut .gut-status:active, #gut .gut-link:active { transform: scale(0.97); }

#gut .gut-status-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--gut-ok-dot);
    flex-shrink: 0;
    transition: background-color 0.2s ease;
}
#gut.is-loading .gut-status-dot {
    background: var(--gut-primary);
    animation: gut-pulse 1.2s ease-in-out infinite;
}
#gut .gut-status[data-error="1"] { color: var(--gut-danger-t); }
#gut .gut-status[data-error="1"] .gut-status-dot { background: var(--gut-danger); animation: none; }
#gut .gut-status[data-synced="1"] .gut-status-dot { animation: gut-synced 0.7s cubic-bezier(0.23, 1, 0.32, 1); }
@keyframes gut-synced {
    0%   { box-shadow: 0 0 0 0 color-mix(in srgb, var(--gut-ok-dot) 55%, transparent); transform: scale(1.35); }
    100% { box-shadow: 0 0 0 7px color-mix(in srgb, var(--gut-ok-dot) 0%, transparent); transform: scale(1); }
}

#gut .gut-last-reply {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    background: var(--gut-primary-bg);
    color: var(--gut-primary-on-bg);
    white-space: nowrap;
    flex-shrink: 0;
}

#gut .gut-link {
    margin-right: 0;
    color: var(--gut-primary);
    background: rgba(11, 87, 208, 0.06);
    background: color-mix(in srgb, var(--gut-primary) 8%, transparent);
    font-weight: 500;
    flex-shrink: 0;
}
#gut .gut-link svg {
    transition: transform 0.18s cubic-bezier(0.23, 1, 0.32, 1);
}
#gut .gut-link:hover {
    background: var(--gut-primary-bg);
    color: var(--gut-primary-on-bg);
}
@media (hover: hover) and (pointer: fine) {
    #gut .gut-link:hover svg { transform: translate(1.5px, -1.5px); }
}

@media (max-width: 580px) {
    #gut .gut-rows { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
    #gut .gut-strip { padding: 7px 15px 8px; }
    #gut .gut-panel { left: 0; right: 0; padding: 14px 14px 12px; border-radius: 18px; }
}
@media (max-width: 460px) {
    #gut .gut-sub, #gut .gut-sub-dot { display: none !important; }
    #gut .gut-meta-right { max-width: 52%; }
}
@media (max-width: 360px) {
    #gut .gut-account, #gut .gut-last-reply { display: none !important; }
}
@media (prefers-reduced-motion: reduce) {
    #gut *, #gut *::before, #gut *::after { transition-duration: 0.001s !important; }
    #gut.is-generating .gut-fill::after,
    #gut.is-generating .gut-live-dot,
    #gut.is-generating .gut-ring-svg,
    #gut.is-loading .gut-fill::after,
    #gut.is-loading .gut-ring-svg,
    #gut.is-loading .gut-row-fill::after,
    #gut.is-loading .gut-status-dot,
    #gut:not(.is-generating):not(.is-loading) .gut-fill[data-level="danger"],
    #gut:not(.is-generating):not(.is-loading) .gut-ring[data-level="danger"] .gut-ring-arc,
    #gut .gut-status[data-synced="1"] .gut-status-dot,
    #gut.is-done .gut-fill,
    #gut.is-done .gut-ring { animation: none !important; }
}

`;

  // src/render.js
  function detectCurrentModel(force = false) {
      const now = Date.now();
      if (!force && now - S.modelCheckAt < 2000) return;
      S.modelCheckAt = now;
      const btn = $([
          'button.input-area-switch',
          '[data-test-id="bard-mode-menu-button"]',
          'bard-mode-switcher button',
          '[data-test-id="model-selector"]',
          'button[aria-label*="已选模型"]',
          'button[aria-label*="模式选择器"]',
          'button[aria-label*="Selected model" i]',
          'button[aria-label*="mode picker" i]',
      ].join(', '));
      const txt = extractCleanText(btn) || (btn?.innerText ?? btn?.textContent)?.replace(/\s+/g, ' ').trim();
      if (txt && txt.length <= 32 && txt !== S.currentModel) S.currentModel = txt;
  }

  function renderRow(row, p, kind, view) {
      if (view && !view.isFree && !p) {
          row.root.hidden = true;
          return;
      }
      row.root.hidden = false;

      if (p?.isFree) {
          row.root.dataset.level = 'ok';
          row.root.dataset.pace = '';
          row.root.dataset.free = '1';
          tweenValue(row.num, null, noop);
          setText(row.pctNum, 'Free');
          row.pctUnit.hidden = true;
          row.fill.style.width = '0%';
          row.fill.style.minWidth = '0';
          row.fill.style.opacity = '0';
          row.track.hidden = true;
          row.track.setAttribute('aria-valuenow', '0');
          row.elapsed.hidden = true;
          row.tick.style.display = 'none';
          row.root.dataset.reset = '';
          setText(row.resetLeft, kind === 'session' ? t('freeSessionDesc') : t('freeWeeklyDesc'));
          setText(row.resetRight, '');
          row.hint.hidden = true;
          return;
      }

      row.root.dataset.free = '';
      row.track.hidden = false;
      const pctVal = p ? p.pct : 0;
      const prevLevel = row.root.dataset.level;
      row.root.dataset.level = p ? p.level : 'ok';
      if (p) {
          tweenValue(row.num, pctVal, (v) => setText(row.pctNum, fmtPct(v)));
          setText(row.pctNum, fmtPct(row.num.v ?? pctVal));
          row.pctUnit.hidden = false;
          /* 等级升高（ok→warn→danger）时百分比胶囊轻弹一下，提示状态变化 */
          const rank = { ok: 0, warn: 1, danger: 2 };
          if (S.open && (rank[p.level] ?? 0) > (rank[prevLevel] ?? 0)) {
              play(row.pct, [{ transform: 'none' }, { transform: 'scale(1.12)', offset: 0.35 }, { transform: 'none' }],
                  { duration: 420, delay: 250 });
          }
      } else {
          tweenValue(row.num, null, noop);
          setText(row.pctNum, '--');
          row.pctUnit.hidden = true;
      }
      row.fill.style.width = `${pctVal}%`;
      row.fill.style.minWidth = pctVal > 0 ? '8px' : '0';
      row.fill.style.opacity = pctVal > 0 ? '' : '0';
      row.track.setAttribute('aria-valuenow', String(Math.round(pctVal)));

      if (p && p.elapsed != null) {
          const elapsedPct = Math.round(p.elapsed * 100);
          const fastPace = pctVal >= 10 && pctVal > elapsedPct + 5;
          row.root.dataset.pace = fastPace ? 'fast' : '';
          row.tick.style.display = '';
          row.tick.style.left = `${Math.min(98.5, Math.max(1.5, p.elapsed * 100))}%`;
          row.tick.title = t('elapsedTip', elapsedPct);
          row.elapsed.hidden = false;
          setText(row.elapsed, `· ${t('elapsedShort', elapsedPct)}`);
      } else {
          row.root.dataset.pace = '';
          row.tick.style.display = 'none';
          row.elapsed.hidden = true;
      }

      const soon = p?.resetAt && (p.resetAt - Date.now()) < 5 * 60 * 1000 && p.resetAt > Date.now();
      row.root.dataset.reset = soon ? 'soon' : '';

      if (p?.resetAt) {
          const at = kind === 'session' ? fmtClock(p.resetAt) : fmtDateTime(p.resetAt);
          setText(row.resetLeft, resetText(p.resetAt));
          setText(row.resetRight, t('resetAtClock', at));
      } else if (p) {
          setText(row.resetLeft, t('resetUnknown'));
          setText(row.resetRight, '');
      } else {
          setText(row.resetLeft, S.error ? t('failedShort') : t('loading'));
          setText(row.resetRight, '');
      }

      let hint = '';
      let urgent = false;
      if (p) {
          if (p.pct >= 100) {
              hint = t('exhausted');
              urgent = true;
          } else if (p.runOutMs) {
              const d = fmtDuration(p.runOutMs);
              if (d) hint = t('runOut', d);
              urgent = p.runOutMs < 30 * 60 * 1000;
          }
      }
      if (hint) {
          setShown(row.hint, true);
          row.hint.dataset.tone = urgent ? 'danger' : 'warn';
          setText(row.hintText, hint);
      } else {
          row.hint.hidden = true;
      }
  }

  let lastAnnouncedKey = '';
  function announceLevel(kind, pct) {
      if (!S.ui?.live) return;
      const key = kind === 'error' ? 'error' : `${kind}:${pct >= 100 ? 'full' : ''}`;
      if (key === lastAnnouncedKey) return;
      lastAnnouncedKey = key;
      if (kind === 'error') {
          setText(S.ui.live, t('failedShort'));
          return;
      }
      const p = Math.round(pct);
      if (pct >= 100) setText(S.ui.live, t('announceExhausted'));
      else if (kind === 'danger') setText(S.ui.live, t('announceDanger', p));
      else if (kind === 'warn') setText(S.ui.live, t('announceWarn', p));
      else setText(S.ui.live, `${t('s5h')} ${p}%`);
  }

  function renderStrip() {
      const u = S.ui;
      if (!u) return;

      const v = (S.view = compute(S.data, detectPlanBadge()));
      const ses = v?.session;
      const wk = v?.weekly;

      const isLoading = !S.data && !S.error;
      const wasLoading = u.root.classList.contains('is-loading');
      u.root.classList.toggle('is-loading', isLoading);
      /* 加载态的流光条强制 100% 宽，结束后先归零再生长，而不是从满格缩回去 */
      if (wasLoading && !isLoading) {
          resetFill(u.fill);
          for (const row of Object.values(u.rows)) resetFill(row.fill);
      }

      const sesPct = ses ? ses.pct : 0;
      u.fill.style.width = `${sesPct}%`;
      u.fill.style.minWidth = sesPct > 0 ? '6px' : '0';
      u.fill.style.opacity = sesPct > 0 ? '' : '0';
      u.fill.dataset.level = ses?.level || 'ok';
      u.bar.setAttribute('aria-valuenow', String(Math.round(sesPct)));

      u.strip.setAttribute('aria-label',
          `${t('tip')}: ${t('s5h')} ${ses ? fmtPct(ses.pct) : '--'}%, ${t('week')} ${wk ? fmtPct(wk.pct) : '--'}%`);
      if (u.ring) {
          u.ring.setAttribute('aria-label', u.strip.getAttribute('aria-label'));
      }

      if (u.link && S.user?.usagePath) u.link.href = S.user.usagePath;

      tweenValue(S.num.ses, ses && !v.isFree ? ses.pct : null, paintMeta);
      tweenValue(S.num.wk, wk && !v.isFree ? wk.pct : null, paintMeta);
      paintMeta();

      if (S.error) announceLevel('error', 0);
      else if (ses) announceLevel(ses.pct >= 100 ? 'danger' : ses.level, ses.pct);
  }

  function renderPanel() {
      const u = S.ui;
      if (!u) return;

      const v = S.view;
      const ses = v?.session;
      const wk = v?.weekly;

      if (v?.tier && TIER_LABEL[v.tier]) {
          const changed = !u.tierBadge.hidden && u.tierBadge.dataset.tier !== v.tier;
          setShown(u.tierBadge, true);
          u.tierBadge.dataset.tier = v.tier;
          setText(u.tierBadge, TIER_LABEL[v.tier]);
          if (changed && S.open) play(u.tierBadge, KF_POP_IN, { duration: 220 });
      } else {
          u.tierBadge.hidden = true;
      }

      if (S.user?.email) {
          u.account.hidden = false;
          setText(u.account, S.user.email);
          u.account.title = S.user.email;
      } else {
          u.account.hidden = true;
      }

      renderRow(u.rows.session, ses, 'session', v);
      renderRow(u.rows.weekly, wk, 'weekly', v);
      renderPrefsBar();

      if (u.link && S.user?.usagePath) u.link.href = S.user.usagePath;

      const ago = Date.now() - S.lastFetchAt;
      let status;
      if (S.error) status = t('failed');
      else if (!S.lastFetchAt) status = t('loading');
      else if (ago < 10_000) status = t('justNow');
      else if (ago < 60_000) status = t('agoS', Math.round(ago / 1000));
      else if (ago < 3_600_000) status = t('agoM', Math.round(ago / 60_000));
      else status = t('agoH', Math.round(ago / 3_600_000));
      setText(u.statusText, status);
      u.status.dataset.error = S.error ? '1' : '';

      const showLastReply = S.lastReply && S.lastReply.delta > 0.04 && (Date.now() - S.lastReply.at < CFG.lastReplyTtl);
      if (showLastReply) {
          setShown(u.lastReplyEl, true);
          setText(u.lastReplyEl, t('lastReply', fmtPct(S.lastReply.delta)));
      } else {
          u.lastReplyEl.hidden = true;
      }
  }

  function render(forcePanel = false) {
      renderStrip();
      if (S.open || forcePanel) renderPanel();
  }

  function paintMeta() {
      const u = S.ui;
      if (!u) return;
      const v = S.view;
      const ses = v?.session;
      const wk = v?.weekly;
      const g = S.gen;
      /* 文字里的百分比跟随计数动画（未在动画中时就是真实值） */
      const sesPctTxt = ses ? fmtPct(S.num.ses.v ?? ses.pct) : '--';
      const wkPctTxt = wk ? fmtPct(S.num.wk.v ?? wk.pct) : '--';

      let main, sub = '', plan = '', tone = '', mainLevel = '', planLevel = 'ok';

      if (S.mode === 'live' && g) {
          const sec = Math.floor((Date.now() - g.start) / 1000);
          main = `${t('generating')} ${fmtElapsed(sec)}`;
          sub = g.chars ? t('chars', g.chars.toLocaleString()) : '';
          plan = t('responding', S.currentModel);
      } else if (S.mode === 'done' && g) {
          const sec = Math.max(1, Math.round((g.end - g.start) / 1000));
          const charsStr = g.chars ? t('chars', g.chars.toLocaleString()) : '';
          main = `${t('done')} ${fmtElapsed(sec)}`;
          if (g.syncing) {
              sub = charsStr ? `${charsStr} · ${t('syncing')}` : t('syncing');
          } else if (g.delta > 0.04) {
              sub = charsStr ? `${charsStr} · ${t('thisReply', fmtPct(g.delta))}` : t('thisReply', fmtPct(g.delta));
              tone = 'delta';
          } else {
              sub = charsStr;
          }
          if (v?.isFree) {
              plan = t('freeCap');
          } else if (ses) {
              plan = `${t('s5h')} ${sesPctTxt}%`;
              planLevel = ses.level || 'ok';
          } else if (wk) {
              plan = `${t('week')} ${wkPctTxt}%`;
              planLevel = wk.level || 'ok';
          }
      } else if (!S.data && !S.error) {
          main = t('loading');
          sub = '';
          plan = '';
      } else if (v?.isFree) {
          main = t('freePlan');
          sub = S.error ? t('failedShort') : t('freeSub');
          if (S.error) { tone = 'error'; mainLevel = 'danger'; }
          plan = t('freeCap');
      } else {
          main = `${t('s5h')} ${sesPctTxt}%`;
          if (S.error) {
              sub = t('failedShort');
              tone = 'error';
          } else {
              sub = ses?.resetAt ? resetText(ses.resetAt) : '';
          }
          mainLevel = S.error ? 'danger' : (ses?.level || 'ok');
          if (wk) {
              plan = `${t('week')} ${wkPctTxt}%`;
              planLevel = wk.level || 'ok';
          } else if (v?.tier && TIER_LABEL[v.tier]) {
              plan = TIER_LABEL[v.tier];
          } else {
              plan = `${t('week')} --%`;
          }
      }

      /* 状态切换（空闲 / 生成中 / 完成 / 加载 / 出错）时文字带轻微模糊上浮交替；计时、计数等同状态更新不动 */
      const phase = `${S.mode}|${!S.data && !S.error ? 'L' : ''}|${S.error ? 'E' : ''}|${v?.isFree ? 'F' : ''}`;
      const phaseChanged = Boolean(u.phase) && u.phase !== phase;
      u.phase = phase;
      if (phaseChanged) {
          play(u.metaLeft, KF_SWAP_IN, { duration: 280 });
          play(u.metaRight, KF_SWAP_IN, { duration: 280, delay: 40, fill: 'backwards' });
      } else if (tone === 'delta' && u.sub.dataset.tone !== 'delta') {
          play(u.sub, KF_SWAP_IN, { duration: 300 });
      }

      setText(u.main, main);
      setText(u.sub, sub);
      setText(u.plan, plan);
      u.main.dataset.level = mainLevel;
      u.plan.dataset.level = planLevel;
      u.sub.hidden = !sub;
      u.subDot.hidden = !sub;
      if (u.sub.dataset.tone !== tone) u.sub.dataset.tone = tone;

      renderRing();
  }

  function renderRing() {
      const u = S.ui;
      if (!u?.ring) return;
      const v = S.view;
      const ses = v?.session;
      const wk = v?.weekly;
      const g = S.gen;
      const isLoading = !S.data && !S.error;

      let state = '';
      let level = ses?.level || 'ok';
      let valTxt = '--';
      let showUnit = false;
      let arcPct = 0;
      let tip = t('tip');

      if (S.mode === 'live' && g) {
          const sec = Math.floor((Date.now() - g.start) / 1000);
          state = 'live';
          level = 'ok';
          valTxt = sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m`;
          arcPct = 68;
          tip = `${t('generating')} ${fmtElapsed(sec)} · ${S.currentModel}`;
      } else if (S.mode === 'done' && g && g.delta > 0.04) {
          state = 'delta';
          valTxt = `+${fmtPct(g.delta)}`;
          showUnit = true;
          arcPct = ses ? Math.max(ses.pct, 2.5) : 0;
          tip = `${t('thisReply', fmtPct(g.delta))} · ${t('s5h')} ${ses ? fmtPct(ses.pct) : '--'}%`;
      } else if (isLoading) {
          state = 'loading';
          level = 'ok';
          valTxt = '…';
          arcPct = 35;
          tip = t('loading');
      } else if (v?.isFree) {
          state = S.error ? 'error' : 'free';
          level = S.error ? 'danger' : 'ok';
          valTxt = S.error ? '!' : 'Free';
          arcPct = S.error ? 100 : 28;
          tip = S.error ? t('failedShort') : `${t('freePlan')} · ${t('freeSub')}`;
      } else if (S.error && !ses) {
          state = 'error';
          level = 'danger';
          valTxt = '!';
          arcPct = 100;
          tip = t('failedShort');
      } else {
          const curPct = ses ? (S.num.ses.v ?? ses.pct) : 0;
          valTxt = ses ? fmtPct(curPct) : '--';
          showUnit = Boolean(ses);
          level = S.error ? 'danger' : (ses?.level || 'ok');
          arcPct = ses && ses.pct > 0 ? Math.max(ses.pct, 2.5) : 0;
          const parts = [`${t('s5h')} ${ses ? fmtPct(ses.pct) : '--'}%`];
          if (ses?.resetAt) parts.push(resetText(ses.resetAt));
          if (wk) parts.push(`${t('week')} ${fmtPct(wk.pct)}%`);
          tip = parts.join(' · ');
      }

      u.ring.dataset.state = state;
      u.ring.dataset.level = level;
      u.ring.dataset.wide = valTxt.length >= 3 ? '1' : '';
      if (u.ring.title !== tip) u.ring.title = tip;

      setText(u.ringVal, valTxt);
      u.ringUnit.hidden = !showUnit;

      const offset = (RING_CIRC * (1 - Math.min(100, Math.max(0, arcPct)) / 100)).toFixed(2);
      if (u.ringArc.style.strokeDashoffset !== offset) {
          u.ringArc.style.strokeDashoffset = offset;
      }
  }

  function renderPrefsBar() {
      const u = S.ui;
      if (!u?.prefsBar) return;

      const inConversation = isConversationPath(location.pathname);
      u.prefsBar.hidden = inConversation;
      if (inConversation) return;

      const prefs = getPrefs();

      u.prefsBar.dataset.disabled = prefs.enabled ? '' : '1';
      u.prefsToggle.setAttribute('aria-checked', String(Boolean(prefs.enabled)));
      u.prefsToggle.classList.toggle('is-on', Boolean(prefs.enabled));

      if (prefs.model?.label) {
          setText(u.prefsModelText, prefs.model.label);
          u.prefsModelChip.dataset.has = '1';
          u.prefsModelClear.hidden = false;
      } else {
          setText(u.prefsModelText, t('prefsModelAuto'));
          u.prefsModelChip.dataset.has = '';
          u.prefsModelClear.hidden = true;
      }

      const activeKey = prefs.thinking?.key || '';
      let matchedStandard = false;
      for (const btn of u.prefsLevelBtns) {
          const isOn = (btn.dataset.levelKey || '') === activeKey;
          if (isOn) matchedStandard = true;
          btn.classList.toggle('is-active', isOn);
          btn.setAttribute('aria-pressed', String(isOn));
      }

      if (activeKey && !matchedStandard) {
          u.prefsLevelCustom.hidden = false;
          setText(u.prefsLevelCustom, prefs.thinking.label || activeKey);
      } else {
          u.prefsLevelCustom.hidden = true;
      }
  }

  async function refresh(force = false) {
      if (!S.ui || (!force && document.hidden)) return S.data;
      S.ui.root.setAttribute('aria-busy', 'true');
      try {
          const data = await fetchUsage(Boolean(force));
          render();
          return data;
      } finally {
          S.ui.root.setAttribute('aria-busy', 'false');
      }
  }

  // src/ui.js
  function injectStyle() {
      if (document.getElementById(SID)) return;
      const style = document.createElement('style');
      style.id = SID;
      style.textContent = cssText;
      (document.head || document.documentElement).appendChild(style);
  }

  function buildRow(titleKey, winKey) {
      const r = {};
      r.pctNum = h('span', { class: 'gut-row-pct-num', text: '--' });
      r.pctUnit = h('span', { class: 'gut-row-pct-unit', text: '%', hidden: true });
      r.pct = h('div', { class: 'gut-row-pct' }, r.pctNum, r.pctUnit);

      r.root = h('div', { class: 'gut-row', 'data-level': 'ok' },
          h('div', { class: 'gut-row-head' },
              h('div', { class: 'gut-row-title-wrap' },
                  h('span', { class: 'gut-row-title', text: t(titleKey) }),
                  h('div', { class: 'gut-row-sub-wrap' },
                      h('span', { class: 'gut-row-win', text: t(winKey) }),
                      (r.elapsed = h('span', { class: 'gut-row-elapsed', hidden: true })))),
              r.pct),
          h('div', { class: 'gut-row-track', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0', 'aria-label': t(titleKey) },
              (r.fill = h('div', { class: 'gut-row-fill' })),
              (r.tick = h('div', { class: 'gut-row-tick' }))),
          h('div', { class: 'gut-row-foot' },
              h('div', { class: 'gut-row-reset' },
                  (r.resetLeft = h('span')),
                  (r.resetRight = h('span'))),
              (r.hint = h('div', { class: 'gut-row-hint', hidden: true },
                  icon(ICON.warn, 13),
                  (r.hintText = h('span'))))));
      r.track = r.root.querySelector('.gut-row-track');
      r.tick.style.display = 'none';
      r.num = { v: null, to: null, raf: 0 };
      return r;
  }

  function buildUI() {
      const u = {};

      u.bar = h('div', {
          class: 'gut-bar',
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': '0',
          'aria-label': t('s5h'),
      }, (u.fill = h('div', { class: 'gut-fill', 'data-level': 'ok' })));

      u.strip = h('div', {
          class: 'gut-strip',
          role: 'button',
          tabindex: '0',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          'aria-controls': 'gut-panel',
          'aria-label': t('tip'),
      },
          u.bar,
          h('div', { class: 'gut-meta' },
              (u.metaLeft = h('div', { class: 'gut-meta-left' },
                  h('span', { class: 'gut-live-dot' }),
                  (u.main = h('span', { class: 'gut-main' })),
                  (u.subDot = h('span', { class: 'gut-dot gut-sub-dot' })),
                  (u.sub = h('span', { class: 'gut-sub' })))),
              (u.metaRight = h('div', { class: 'gut-meta-right' },
                  (u.plan = h('span', { class: 'gut-plan', 'data-level': 'ok' })),
                  icon(ICON.chevron, 14, 'gut-chevron')))));

      const ringSvg = s('svg', {
          class: 'gut-ring-svg',
          viewBox: '0 0 40 40',
          width: '38',
          height: '38',
          'aria-hidden': 'true',
      },
          s('defs', {},
              s('linearGradient', { id: 'gut-ring-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
                  s('stop', { offset: '0%', 'stop-color': '#4285f4' }),
                  s('stop', { offset: '52%', 'stop-color': '#9b72cb' }),
                  s('stop', { offset: '100%', 'stop-color': '#d96570' }))),
          s('circle', {
              class: 'gut-ring-track',
              cx: '20', cy: '20', r: String(RING_R),
              fill: 'none', 'stroke-width': '2.6',
          }),
          (u.ringArc = s('circle', {
              class: 'gut-ring-arc',
              cx: '20', cy: '20', r: String(RING_R),
              fill: 'none', 'stroke-width': '2.6', 'stroke-linecap': 'round',
              'stroke-dasharray': String(RING_CIRC),
              'stroke-dashoffset': String(RING_CIRC),
          })));

      u.ringVal = h('span', { class: 'gut-ring-val', text: '--' });
      u.ringUnit = h('span', { class: 'gut-ring-unit', text: '%', hidden: true });
      u.ring = h('button', {
          class: 'gut-ring',
          type: 'button',
          'data-level': 'ok',
          'aria-haspopup': 'dialog',
          'aria-expanded': 'false',
          'aria-controls': 'gut-panel',
          'aria-label': t('tip'),
      },
          ringSvg,
          h('span', { class: 'gut-ring-label' }, u.ringVal, u.ringUnit),
          h('span', { class: 'gut-ring-pin-dot', 'aria-hidden': 'true' }));

      u.rows = {
          session: buildRow('sessionTitle', 'sessionWin'),
          weekly: buildRow('weeklyTitle', 'weeklyWin'),
      };

      u.pinBtn = h('button', {
          class: 'gut-icon-btn gut-pin',
          type: 'button',
          title: t('pin'),
          'aria-label': t('pin'),
          'aria-pressed': 'false',
      }, icon(ICON.pin, 16));

      u.refreshBtn = h('button', {
          class: 'gut-icon-btn gut-refresh',
          type: 'button',
          title: t('refresh'),
          'aria-label': t('refresh'),
          'aria-busy': 'false',
      }, icon(ICON.refresh, 18));

      const logoImg = h('img', {
          class: 'gut-gemini-logo',
          src: PANEL_ICON_URI,
          width: 20, height: 20, alt: 'Gemini',
      });
      const logoFallback = icon(ICON.sparkle, 18, 'gut-sparkle-fallback');
      logoFallback.setAttribute('hidden', '');
      logoImg.addEventListener('error', () => {
          logoImg.setAttribute('hidden', '');
          logoFallback.removeAttribute('hidden');
      }, { once: true });

      u.prefsToggle = h('button', {
          class: 'gut-switch',
          type: 'button',
          role: 'switch',
          'aria-checked': 'true',
          title: t('prefsEnableTip'),
          'aria-label': t('prefsEnableTip'),
      }, h('span', { class: 'gut-switch-thumb' }));

      u.prefsModelText = h('span', { class: 'gut-pref-model-text', text: t('prefsModelAuto') });
      u.prefsModelClear = h('button', {
          class: 'gut-pref-clear',
          type: 'button',
          title: t('prefsClearModel'),
          'aria-label': t('prefsClearModel'),
          text: '×',
          hidden: true,
      });
      u.prefsModelChip = h('span', { class: 'gut-pref-model' }, u.prefsModelText, u.prefsModelClear);

      const levelDefs = [
          { key: '', label: t('prefsLevelAuto'), rawLabel: '' },
          { key: 'low', label: t('prefsLevelLow'), rawLabel: 'Low' },
          { key: 'medium', label: t('prefsLevelMed'), rawLabel: 'Medium' },
          { key: 'high', label: t('prefsLevelHigh'), rawLabel: 'High' },
      ];
      u.prefsLevelBtns = levelDefs.map((d) => {
          const btn = h('button', {
              class: 'gut-seg-btn',
              type: 'button',
              'data-level-key': d.key,
              'aria-pressed': 'false',
              text: d.label,
          });
          btn.addEventListener('click', () => {
              if (!d.key) setSavedThinking(null);
              else applyThinkingNow(d.key, d.rawLabel);
          });
          return btn;
      });
      u.prefsLevelCustom = h('button', {
          class: 'gut-seg-btn is-active',
          type: 'button',
          'aria-pressed': 'true',
          hidden: true,
      });

      u.prefsBar = h('div', { class: 'gut-prefs' },
          h('div', { class: 'gut-prefs-left' },
              u.prefsToggle,
              h('span', { class: 'gut-prefs-title', text: t('prefsTitle') }),
              u.prefsModelChip),
          h('div', { class: 'gut-prefs-right' },
              h('span', { class: 'gut-prefs-label', text: t('prefsThinking') }),
              h('div', { class: 'gut-seg', role: 'group', 'aria-label': t('prefsThinking') },
                  ...u.prefsLevelBtns,
                  u.prefsLevelCustom)));

      u.prefsToggle.addEventListener('click', () => {
          const cur = getPrefs();
          setPrefsEnabled(!cur.enabled);
      });
      u.prefsModelClear.addEventListener('click', (e) => {
          e.stopPropagation();
          setSavedModel(null);
      });

      u.panel = h('div', { id: 'gut-panel', class: 'gut-panel', role: 'dialog', 'aria-hidden': 'true', inert: true, 'aria-label': t('panelTitle') },
          (u.head = h('div', { class: 'gut-head' },
              h('div', { class: 'gut-head-left' },
                  h('span', { class: 'gut-head-icon' }, logoImg, logoFallback),
                  h('div', { class: 'gut-head-text' },
                      h('div', { class: 'gut-head-line' },
                          h('span', { class: 'gut-title', text: t('panelTitle') }),
                          (u.tierBadge = h('span', { class: 'gut-tier', hidden: true }))),
                      (u.account = h('span', { class: 'gut-account', hidden: true })))),
              h('div', { class: 'gut-head-actions' }, u.pinBtn, u.refreshBtn))),
          h('div', { class: 'gut-rows' }, u.rows.session.root, u.rows.weekly.root),
          u.prefsBar,
          (u.foot = h('div', { class: 'gut-foot' },
              h('div', { class: 'gut-foot-left' },
                  (u.status = h('button', { class: 'gut-status', type: 'button', title: t('refresh') },
                      (u.statusDot = h('span', { class: 'gut-status-dot' })),
                      (u.statusText = h('span')))),
                  (u.lastReplyEl = h('span', { class: 'gut-last-reply', hidden: true }))),
              (u.link = h('a', { class: 'gut-link', href: '/usage', target: '_blank', rel: 'noopener' },
                  h('span', { text: t('details') }), icon(ICON.open, 12))))));

      u.live = h('div', { class: 'gut-sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });

      u.root = h('div', { id: ID, class: 'is-loading' }, u.strip, u.ring, u.panel, u.live);

      /* 交互：悬停预览 / 点击常驻条切换展开 / 图钉按钮真正固定 */
      u.root.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          S.hovered = true;
          clearTimeout(S.closeTimer);
          if (!S.open && !e.buttons) {
              clearTimeout(S.openTimer);
              S.openTimer = setTimeout(openPanel, CFG.hoverOpenDelay);
          }
      });
      u.root.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          S.hovered = false;
          clearTimeout(S.openTimer);
          if (S.open && !S.pinned && !S.sticky) {
              S.closeTimer = setTimeout(() => closePanel(), CFG.hoverCloseDelay);
          }
      });
      u.strip.addEventListener('click', toggleStrip);
      u.strip.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleStrip();
          }
      });
      u.ring.addEventListener('click', toggleStrip);
      u.pinBtn.addEventListener('click', () => {
          if (!S.pinned) {
              S.sticky = true;
              setPinned(true);
          } else {
              setPinned(false);
              S.sticky = false;
              if (!S.hovered) closePanel();
          }
      });
      u.refreshBtn.addEventListener('click', triggerManualRefresh);
      u.status.addEventListener('click', triggerManualRefresh);

      return u;
  }

  async function triggerManualRefresh() {
      const u = S.ui;
      if (!u || S.manualBusy) return;
      S.manualBusy = true;
      const myGen = ++S.manualGen;
      const t0 = Date.now();
      u.refreshBtn.setAttribute('aria-busy', 'true');
      if (S.error || !S.data) setText(u.statusText, t('loading'));
      try {
          await refresh(true);
      } finally {
          const left = Math.max(0, 550 - (Date.now() - t0));
          setTimeout(() => {
              if (myGen !== S.manualGen) return;
              S.manualBusy = false;
              stopRefreshSpin();
              if (!S.error) flashSynced();
          }, left);
      }
  }

  /* 刷新图标从当前角度顺势转完一圈再停，而不是瞬间弹回 0° */
  function stopRefreshSpin() {
      const btn = S.ui?.refreshBtn;
      if (!btn) return;
      const svg = btn.querySelector('svg');
      let angle = 0;
      try {
          const m = svg && getComputedStyle(svg).transform;
          if (m && m !== 'none') {
              const mx = new DOMMatrixReadOnly(m);
              angle = (Math.atan2(mx.b, mx.a) * 180 / Math.PI + 360) % 360;
          }
      } catch { /* 读不到角度就直接停 */ }
      btn.setAttribute('aria-busy', 'false');
      if (angle > 1) {
          play(svg, [{ transform: `rotate(${angle}deg)` }, { transform: 'rotate(360deg)' }],
              { duration: Math.round(180 + (360 - angle) / 360 * 360) });
      }
  }

  /* 刷新成功：状态点泛起一圈波纹，状态文字轻切换 */
  function flashSynced() {
      const u = S.ui;
      if (!u) return;
      clearTimeout(S.syncedTimer);
      delete u.status.dataset.synced;
      void u.status.offsetWidth;
      u.status.dataset.synced = '1';
      S.syncedTimer = setTimeout(() => { if (S.ui) delete S.ui.status.dataset.synced; }, 800);
      if (S.open) play(u.statusText, KF_SWAP_IN, { duration: 260 });
  }

  function setPinned(val) {
      S.pinned = Boolean(val);
      if (!S.ui) return;
      S.ui.root.classList.toggle('is-pinned', S.pinned);
      S.ui.pinBtn.setAttribute('aria-pressed', String(S.pinned));
      const label = S.pinned ? t('unpin') : t('pin');
      S.ui.pinBtn.setAttribute('title', label);
      S.ui.pinBtn.setAttribute('aria-label', label);
  }

  function openPanel() {
      clearTimeout(S.openTimer);
      clearTimeout(S.closeTimer);
      if (S.open || !S.ui) return;
      S.open = true;
      S.ui.root.classList.add('is-open');
      S.ui.strip.setAttribute('aria-expanded', 'true');
      S.ui.ring.setAttribute('aria-expanded', 'true');
      S.ui.panel.setAttribute('aria-hidden', 'false');
      S.ui.panel.inert = false;
      detectCurrentModel(true);
      renderPrefsBar();
      const freshUser = getCurrentUser();
      const switched = S.user && freshUser.usagePath !== S.user.usagePath;
      if (!S.user || switched || (freshUser.email && !S.user.email)) {
          S.user = freshUser;
      }
      /* 隔一段时间再打开才播完整入场（进度条从 0 生长 + 数字计数），频繁悬停只保留轻量错落淡入 */
      const full = motionOK() && S.data && Date.now() - S.closedAt > CFG.introGap;
      if (full) {
          for (const row of Object.values(S.ui.rows)) {
              resetFill(row.fill);
              cancelAnimationFrame(row.num.raf);
              row.num.raf = 0;
              if (row.num.v != null) row.num.v = 0;
          }
      }
      render(true);
      playPanelIntro(full);
      if (switched || S.error || Date.now() - S.lastFetchAt > CFG.hoverRefreshGap) refresh(true);
  }

  function playPanelIntro(full) {
      const u = S.ui;
      if (!u || !motionOK()) return;
      const parts = [
          u.head,
          ...Object.values(u.rows).filter((r) => !r.root.hidden).map((r) => r.root),
          ...(u.prefsBar && !u.prefsBar.hidden ? [u.prefsBar] : []),
          u.foot,
      ];
      const delays = [0, 35, 70, 95, 115];
      parts.forEach((el, i) => {
          play(el, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
              { duration: 240, delay: delays[Math.min(i, delays.length - 1)], fill: 'backwards' });
      });
      if (!full) return;
      for (const row of Object.values(u.rows)) {
          if (row.root.hidden || row.tick.style.display === 'none') continue;
          play(row.tick, [{ opacity: 0, transform: 'translateX(-1.25px) scaleY(0.2)', offset: 0 }],
              { duration: 280, delay: 260, fill: 'backwards' });
      }
  }

  function closePanel(restoreFocus = false) {
      clearTimeout(S.openTimer);
      clearTimeout(S.closeTimer);
      if (S.open) S.closedAt = Date.now();
      S.open = false;
      S.sticky = false;
      setPinned(false);
      if (!S.ui) return;
      S.ui.root.classList.remove('is-open');
      S.ui.strip.setAttribute('aria-expanded', 'false');
      S.ui.ring.setAttribute('aria-expanded', 'false');
      S.ui.panel.setAttribute('aria-hidden', 'true');
      S.ui.panel.inert = true;
      if (restoreFocus) (S.layout === 'ring' ? S.ui.ring : S.ui.strip).focus({ preventScroll: true });
  }

  function toggleStrip() {
      if (S.open && (S.sticky || S.pinned)) {
          closePanel();
      } else {
          S.sticky = true;
          openPanel();
      }
  }

  // src/live.js
  const STOP_SEL = [
      'button.stop',
      'button[aria-label*="停止"]',
      'button[aria-label*="Stop" i]',
      '[data-test-id="stop-button"]',
  ].join(',');

  function isVisibleBtn(b) {
      return Boolean(b && !b.disabled && (b.offsetParent !== null || b.getClientRects().length > 0));
  }

  function findStopBtn() {
      const now = Date.now();
      if (now - stopCache.at < 250) return stopCache.el;
      let found = null;
      const scope = S.areaContainer?.isConnected ? S.areaContainer : S.anchor?.isConnected ? S.anchor : null;
      if (scope) {
          for (const b of scope.querySelectorAll(STOP_SEL)) {
              if (isVisibleBtn(b)) { found = b; break; }
          }
      } else {
          for (const b of document.querySelectorAll(STOP_SEL)) {
              if (!b.closest('model-response, response-container, message-content') && isVisibleBtn(b)) {
                  found = b;
                  break;
              }
          }
      }
      stopCache.el = found;
      stopCache.at = now;
      return found;
  }

  function getLastResponseEl() {
      const resps = document.querySelectorAll('model-response');
      if (resps.length) {
          const lastResp = resps[resps.length - 1];
          const msgs = lastResp.querySelectorAll('message-content');
          return msgs.length ? msgs[msgs.length - 1] : null;
      }
      const nodes = document.querySelectorAll('message-content');
      if (nodes.length) return nodes[nodes.length - 1];
      const fallback = [...document.querySelectorAll('[data-test-id*="model-response"], [data-message-author-role="model"], .markdown-main-panel')]
          .filter((el) => !el.closest('#gut, form'));
      return fallback.length ? fallback[fallback.length - 1] : null;
  }

  function getTextSig(txt) {
      const len = txt.length;
      return len <= 64 ? `${len}:${txt}` : `${len}:${txt.slice(0, 32)}:${txt.slice(-32)}`;
  }

  function countCleanChars(root) {
      if (!root) return 0;
      let total = 0;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
              if (node.nodeType === 1) {
                  return node.matches('mat-icon, svg, button, [aria-hidden="true"], .code-block-decoration')
                      ? NodeFilter.FILTER_REJECT
                      : NodeFilter.FILTER_SKIP;
              }
              return NodeFilter.FILTER_ACCEPT;
          },
      });
      let n;
      while ((n = walker.nextNode())) {
          const val = n.nodeValue;
          if (val && val.trim()) total += val.length;
      }
      return total;
  }

  function countLastResponse(g, clean = false) {
      const last = getLastResponseEl();
      if (!last) return 0;
      if (g && last === g.prevLastEl && !g.inPlaceChanged) {
          const raw = last.textContent;
          if (getTextSig(raw) === g.prevLastSig) return 0;
          g.inPlaceChanged = true;
          return clean ? countCleanChars(last) : raw.length;
      }
      return clean ? countCleanChars(last) : last.textContent.length;
  }

  function startLive() {
      if (!S.ui) return;
      clearTimeout(S.doneTimer);
      clearTimeout(S.doneClassTimer);
      clearInterval(S.liveTimer);
      detectCurrentModel(true);

      const prevLast = getLastResponseEl();
      const prevTxt = prevLast ? prevLast.textContent : '';

      S.mode = 'live';
      S.gen = {
          start: Date.now(),
          end: 0,
          chars: 0,
          basePct: S.view?.session?.pct ?? null,
          idleSince: 0,
          syncing: false,
          delta: null,
          prevLastEl: prevLast,
          prevLastSig: getTextSig(prevTxt),
          inPlaceChanged: false,
      };
      S.ui.root.classList.add('is-generating');
      S.ui.root.classList.remove('is-done');
      S.liveTimer = setInterval(liveTick, 500);
      liveTick();
  }

  function liveTick() {
      const g = S.gen;
      if (S.mode !== 'live' || !g) return clearInterval(S.liveTimer);

      if (findStopBtn()) {
          g.idleSince = 0;
          g.chars = countLastResponse(g, true);
          paintMeta();
      } else if (!g.idleSince) {
          g.idleSince = Date.now();
      } else if (Date.now() - g.idleSince > 600) {
          endLive();
      }
  }

  function endLive() {
      clearInterval(S.liveTimer);
      const g = S.gen;
      if (!g) return;
      g.end = Date.now();
      const cleanChars = countLastResponse(g, true);
      if (cleanChars > 0) g.chars = cleanChars;

      g.prevLastEl = null;
      g.prevLastSig = '';

      g.syncing = !S.view?.isFree;
      S.mode = 'done';
      S.ui.root.classList.remove('is-generating');
      S.ui.root.classList.add('is-done');
      clearTimeout(S.doneClassTimer);
      S.doneClassTimer = setTimeout(() => S.ui?.root.classList.remove('is-done'), 800);
      paintMeta();
      syncAfterReply(g);
  }

  async function syncAfterReply(g) {
      const alive = () => S.gen === g && S.mode === 'done';

      if (!S.view?.isFree) {
          const before = g.basePct;
          const waits = [1200, 2200, 3200];

          for (const wait of waits) {
              await sleep(wait);
              if (!alive()) return;

              await fetchUsage(true);
              if (!alive()) return;

              const after = compute(S.data, detectPlanBadge())?.session?.pct;
              if (before != null && after != null && after > before + 0.04) {
                  g.delta = after - before;
                  break;
              }
          }
      }

      g.syncing = false;
      if (g.delta > 0.04) {
          S.lastReply = { delta: g.delta, chars: g.chars, at: Date.now() };
      }
      render();

      clearTimeout(S.doneTimer);
      S.doneTimer = setTimeout(() => {
          if (S.gen === g && S.mode === 'done') {
              S.mode = 'idle';
              S.gen = null;
              paintMeta();
          }
      }, CFG.doneHold);
  }

  // src/mount.js
  const RING_SIZE = 42;
  const RING_GAP = 12;

  let lastBannerCheckAt = 0;
  let lastBannerRefreshAt = 0;

  function fixQuotaBannerTimezone() {
      if (lang !== 'zh' || !CFG.timeZone) return;
      const now = Date.now();
      if (now - lastBannerCheckAt < 400) return;
      lastBannerCheckAt = now;

      const container = S.areaContainer?.isConnected ? S.areaContainer : $('.input-area-container');
      if (!container) return;

      const resetAt = S.view?.session?.resetAt ||
          Date.parse(S.data?.pools?.find((p) => p.poolType === 'GXU_FIVE_HOURLY')?.gxu?.windowRefreshesAt || '');
      const targetStr = resetAt ? fmtBannerClock(resetAt) : '';

      const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
          acceptNode(el) {
              if (el.matches('#gut, rich-textarea, [contenteditable="true"], textarea')) {
                  return NodeFilter.FILTER_REJECT;
              }
              return el.children.length === 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          },
      });

      let el;
      while ((el = walker.nextNode())) {
          const txt = el.textContent?.trim();
          if (!txt || !txt.endsWith('重置')) continue;
          if (/^(?:用量)?限额将在.+重置$/.test(txt) && (!TZ_SUFFIX || !txt.includes(TZ_SUFFIX.trim()))) {
              if (targetStr) {
                  const nextTxt = `用量限额将在 ${targetStr} 重置`;
                  if (txt !== nextTxt) el.textContent = nextTxt;
              } else if (!S.inflight && !S.view?.isFree && now - lastBannerRefreshAt > 10_000) {
                  lastBannerRefreshAt = now;
                  refresh(true);
              }
          }
      }
  }

  function getBgLuminance(el) {
      if (!el) return null;
      const bg = getComputedStyle(el).backgroundColor;
      const m = bg && bg.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
      if (!m) return null;
      const alpha = m[4] === undefined ? 1 : Number(m[4]);
      if (alpha < 0.1) return null;
      return 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]);
  }

  function syncTheme() {
      if (!S.ui) return;
      const html = document.documentElement;
      const body = document.body;
      const attrTheme = (html?.getAttribute('data-theme') || body?.getAttribute('data-theme') || '').toLowerCase();
      const has = (c) => body?.classList.contains(c) || html?.classList.contains(c);

      let dark = null;
      if (attrTheme === 'dark' || attrTheme === 'light') {
          dark = attrTheme === 'dark';
      } else if (has('dark-theme')) {
          dark = true;
      } else if (has('light-theme')) {
          dark = false;
      } else {
          const lum = getBgLuminance(body) ?? getBgLuminance(html);
          if (lum != null) {
              dark = lum < 128;
          } else {
              const scheme = (getComputedStyle(html).colorScheme || (body ? getComputedStyle(body).colorScheme : '') || '').toLowerCase();
              if (scheme === 'dark' || scheme === 'light') dark = scheme === 'dark';
              else dark = matchMedia('(prefers-color-scheme: dark)').matches;
          }
      }

      const v = dark ? 'dark' : 'light';
      if (S.ui.root.dataset.theme !== v) S.ui.root.dataset.theme = v;
  }

  function observeAnchorSize(anchor) {
      if (!window.ResizeObserver || !anchor || S.resizeObsTarget === anchor) return;
      S.resizeObs?.disconnect();
      S.resizeObsTarget = anchor;
      S.resizeObs = new ResizeObserver((entries) => {
          const entry = entries[0];
          const w = Math.round(entry?.borderBoxSize?.[0]?.inlineSize || entry?.contentRect?.width || 0);
          if (w >= 240 && Math.abs(w - S.lastAnchorW) >= 2) {
              S.lastAnchorW = w;
              S.ui?.root.style.setProperty('--gut-w', `${w}px`);
          }
          if (S.layout === 'ring' || isConversationPath(location.pathname)) {
              place();
          }
      });
      S.resizeObs.observe(anchor);
  }

  function observeLayoutContainer(target) {
      if (!window.ResizeObserver || !target || S.layoutResizeTarget === target) return;
      S.layoutResizeObs?.disconnect();
      S.layoutResizeTarget = target;
      S.layoutResizeObs = new ResizeObserver(() => {
          if (S.ui && S.anchor?.isConnected && (S.layout === 'ring' || isConversationPath(location.pathname))) {
              place();
              pumpRingSync(360);
          }
      });
      S.layoutResizeObs.observe(target);
  }

  function findWideContainer(anchor, rect) {
      let cur = anchor?.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
          const r = cur.getBoundingClientRect();
          if (r.width > rect.width + 64) return cur;
          cur = cur.parentElement;
      }
      return document.body;
  }

  function syncRingPosition(rect) {
      const root = S.ui?.root;
      if (!root || S.layout !== 'ring') return;
      const r = rect || S.anchor?.getBoundingClientRect();
      if (!r || r.width < 200 || r.height < 20 || r.bottom <= 0 || r.top >= window.innerHeight) {
          root.classList.remove('is-ready');
          return;
      }

      const left = Math.round(r.right + RING_GAP);
      const bottomOffset = Math.min(Math.max(6, Math.round((r.height - RING_SIZE) / 2)), 14);
      const rawTop = Math.round(r.bottom - RING_SIZE - bottomOffset);
      const top = Math.min(window.innerHeight - RING_SIZE - 8, Math.max(8, rawTop));

      const panelW = Math.min(540, Math.max(300, window.innerWidth - 24));
      const defaultPanelRight = left + RING_SIZE;
      const defaultPanelLeft = defaultPanelRight - panelW;
      let panelRight = 0;
      if (defaultPanelLeft < 12) {
          panelRight = defaultPanelLeft - 12;
      } else if (defaultPanelRight > window.innerWidth - 12) {
          panelRight = defaultPanelRight - (window.innerWidth - 12);
      }

      root.style.setProperty('--gut-ring-left', `${left}px`);
      root.style.setProperty('--gut-ring-top', `${top}px`);
      root.style.setProperty('--gut-ring-panel-w', `${panelW}px`);
      root.style.setProperty('--gut-ring-panel-right', `${Math.round(panelRight)}px`);
      root.classList.add('is-ready');
  }

  function pumpRingSync(durationMs = 360) {
      if (S.layout !== 'ring') return;
      S.ringSyncUntil = Math.max(S.ringSyncUntil, performance.now() + durationMs);
      if (S.ringSyncRaf) return;
      const step = (now) => {
          S.ringSyncRaf = 0;
          if (S.layout !== 'ring' || !S.anchor?.isConnected) return;
          syncRingPosition();
          if (now < S.ringSyncUntil) {
              S.ringSyncRaf = requestAnimationFrame(step);
          }
      };
      S.ringSyncRaf = requestAnimationFrame(step);
  }

  function areaTick() {
      fixQuotaBannerTimezone();
      if (S.ui && S.mode !== 'live' && findStopBtn()) startLive();
  }

  function setupAreaObserver(container) {
      if (!container || S.areaObsTarget === container) return;
      S.areaObserver?.disconnect();
      S.areaObsTarget = container;
      S.areaObserver = new MutationObserver((records) => {
          if (S.ui && records.every((r) => S.ui.root.contains(r.target))) return;
          if (S.areaTickTimer) return;
          S.areaTickTimer = setTimeout(() => {
              S.areaTickTimer = 0;
              areaTick();
          }, CFG.tickDelay);
      });
      S.areaObserver.observe(container, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['aria-label'],
      });
  }

  function stopBootObserver() {
      if (S.bootObserver) {
          S.bootObserver.disconnect();
          S.bootObserver = null;
      }
  }

  function ensureBootObserver() {
      if (S.bootObserver || !document.body) return;
      S.bootObserver = new MutationObserver(() => {
          scheduleAttach();
      });
      S.bootObserver.observe(document.body, { childList: true, subtree: true });
  }

  function setupThemeObserver() {
      if (S.themeObserver) return;
      S.themeObserver = new MutationObserver(syncTheme);
      const opts = { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] };
      S.themeObserver.observe(document.documentElement, opts);
      if (document.body) {
          S.themeObserver.observe(document.body, opts);
      }
  }

  function findAnchor() {
      // 1. 兼容旧版 Angular 架构（如 Notebooks 或未灰度页面）
      const v2 = $('input-area-v2');
      if (v2 && v2.isConnected) {
          const editor = v2.querySelector('rich-textarea, .ql-editor, [contenteditable="true"]');
          const rect = v2.getBoundingClientRect();
          if (editor && rect.width >= 200 && rect.height >= 20) return v2;
      }

      // 2. 适配新版 React/StyleX 架构（<form> + [contenteditable="true"]）
      const editors = [...document.querySelectorAll('[data-test-id="prompt-input"], rich-textarea, .ql-editor, [contenteditable="true"]')].filter(
          (el) => el.isConnected && !el.closest('#gut, [role="dialog"], [aria-modal="true"]'),
      );
      if (!editors.length) return null;

      const editor =
          editors.find((el) => el.matches('[data-test-id="prompt-input"]')) ||
          editors.find((el) => el.closest('form')) ||
          editors[0];
      const maxH = Math.max(260, window.innerHeight * 0.55);
      const candidates = [];
      const form = editor.closest('form');
      if (form) {
          candidates.push(form);
          if (form.parentElement) candidates.push(form.parentElement);
      }
      let p = editor.parentElement;
      for (let i = 0; i < 6 && p && p !== document.body; i++) {
          if (!candidates.includes(p)) candidates.push(p);
          p = p.parentElement;
      }
      for (const el of candidates) {
          const rect = el.getBoundingClientRect();
          if (rect.width >= 200 && rect.height >= 20 && rect.height <= maxH) return el;
      }
      return null;
  }

  function place() {
      const a = S.anchor;
      const root = S.ui?.root;
      if (!a?.isConnected || !root) return;

      const rect = a.getBoundingClientRect();
      if (rect.width < 200 || rect.height < 20) return;

      let insertAfter = a;
      const maxH = Math.max(300, window.innerHeight * 0.6);
      while (insertAfter.parentElement && insertAfter.parentElement !== document.body) {
          const parent = insertAfter.parentElement;
          const cs = getComputedStyle(parent);
          const isRowFlex = cs.display.includes('flex') && cs.flexDirection.startsWith('row');
          if (!isRowFlex) break;
          const pr = parent.getBoundingClientRect();
          if (pr.height > maxH) break;
          insertAfter = parent;
      }

      const container = a.closest('.input-area-container') || insertAfter.parentElement;
      if (!container) return;

      S.areaContainer = container;
      const w = Math.round(rect.width);
      if (w >= 240) {
          S.lastAnchorW = w;
          root.style.setProperty('--gut-w', `${w}px`);
      }

      const wide = findWideContainer(a, rect);
      const wideRect = wide ? wide.getBoundingClientRect() : null;
      const rightBound = Math.min(window.innerWidth, wideRect ? wideRect.right : window.innerWidth);
      const availRight = rightBound - rect.right;
      const wantsRing = isConversationPath(location.pathname);
      const useRing = wantsRing && availRight >= RING_SIZE + RING_GAP + 6;

      if (useRing) {
          S.layout = 'ring';
          root.classList.add('is-ring');
          if (root.parentElement !== document.body && document.body) {
              document.body.appendChild(root);
          }
          syncRingPosition(rect);
          observeLayoutContainer(wide);
      } else {
          S.layout = 'strip';
          root.classList.remove('is-ring');
          root.style.removeProperty('--gut-ring-left');
          root.style.removeProperty('--gut-ring-top');
          root.style.removeProperty('--gut-ring-panel-w');
          root.style.removeProperty('--gut-ring-panel-right');

          const toggle = container.querySelector('chat-spark-toggle');
          if (toggle?.parentNode === container) {
              if (toggle.previousElementSibling !== root) container.insertBefore(root, toggle);
          } else if (insertAfter.nextElementSibling !== root) {
              insertAfter.insertAdjacentElement('afterend', root);
          }
          root.classList.add('is-ready');
      }

      stopBootObserver();
      observeAnchorSize(a);
      setupAreaObserver(container);
      renderPrefsBar();
  }

  function attach() {
      const anchor = S.anchor?.isConnected ? S.anchor : findAnchor();
      if (!anchor) {
          ensureBootObserver();
          return;
      }
      S.anchor = anchor;

      if (!S.ui) {
          S.ui = buildUI();
          setPrefsChangeListener(renderPrefsBar);
          syncTheme();
          place();
          render(true);
          refresh(true);
          onNewChatRoute();
          return;
      }
      place();
      syncTheme();
      onNewChatRoute();
  }

  function scheduleAttach() {
      if (S.schedHandle) return;
      const run = () => {
          S.schedHandle = 0;
          attach();
      };
      S.schedHandle = window.requestIdleCallback
          ? requestIdleCallback(run, { timeout: 600 })
          : setTimeout(run, 50);
  }

  function healthTick() {
      if (document.hidden) return;
      onNewChatRoute();
      if (!S.anchor?.isConnected || !S.ui?.root.isConnected) {
          S.ui?.root.classList.remove('is-ready');
          S.areaObserver?.disconnect();
          S.areaObsTarget = null;
          S.resizeObs?.disconnect();
          S.resizeObsTarget = null;
          S.layoutResizeObs?.disconnect();
          S.layoutResizeTarget = null;
          ensureBootObserver();
          scheduleAttach();
          return;
      }

      const wantsRing = isConversationPath(location.pathname);
      if (wantsRing !== (S.layout === 'ring')) {
          place();
      } else if (S.layout === 'ring') {
          syncRingPosition();
      }

      if (S.user && !S.user.email && S.emailTries < 8) {
          S.emailTries++;
          const fresh = getCurrentUser();
          if (fresh.usagePath !== S.user.usagePath) {
              refresh(true);
          } else if (fresh.email) {
              S.user = fresh;
              if (S.open) renderPanel();
          }
      }

      if (S.ui && S.mode !== 'live' && findStopBtn()) startLive();
  }

  function slowTick() {
      if (document.hidden || !S.ui || S.mode === 'live') return;
      render();
      const now = Date.now();
      const stale = [S.view?.session, S.view?.weekly].some(
          (p) => p?.resetAt && now > p.resetAt + 2000 && S.lastFetchAt < p.resetAt);
      if (stale) refresh(true);
  }

  function onRouteChange() {
      S.emailTries = 0;
      scheduleAttach();
      onNewChatRoute();
      if (S.ui && S.anchor?.isConnected) {
          place();
          if (S.layout === 'ring') pumpRingSync(450);
      }
      const newUser = getCurrentUser();
      if (S.user && S.user.usagePath !== newUser.usagePath) refresh(true);
  }

  function setupHooks() {
      if (!history.__gutPatched) {
          history.__gutPatched = true;
          for (const method of ['pushState', 'replaceState']) {
              const original = history[method];
              history[method] = function (...args) {
                  const res = original.apply(this, args);
                  onRouteChange();
                  return res;
              };
          }
      }
      window.addEventListener('popstate', onRouteChange, { passive: true });
      window.addEventListener('hashchange', scheduleAttach, { passive: true });
      window.addEventListener('resize', () => {
          if (S.ui && S.anchor?.isConnected) {
              place();
              if (S.layout === 'ring') pumpRingSync(300);
          }
      }, { passive: true });

      document.addEventListener('visibilitychange', () => {
          if (document.hidden) return;
          scheduleAttach();
          refresh(false);
      }, { passive: true });
      window.addEventListener('focus', () => refresh(false), { passive: true });
      window.addEventListener('blur', () => {
          S.hovered = false;
          if (S.open && !S.pinned && !S.sticky) closePanel();
      }, { passive: true });

      const closeIfOutside = (e) => {
          if (!S.open || !S.ui || S.pinned || S.prefsApplying) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
          if (!path.includes(S.ui.root) && !S.ui.root.contains(e.target)) closePanel();
      };
      document.addEventListener('pointerdown', closeIfOutside, true);
      document.addEventListener('focusin', closeIfOutside, true);
      document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && S.open && !S.prefsApplying) {
              const focusInside = S.ui?.root.contains(document.activeElement);
              closePanel(focusInside);
          }
      }, true);

      matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', syncTheme);
  }

  // src/index.js
  function init() {
      if (window.__geminiUsageTrackerLoaded) return;
      window.__geminiUsageTrackerLoaded = true;

      /* 诊断入口：在 gemini.google.com 的控制台执行 __gutDebug() 可导出当前抓取状态 */
      window.__gutDebug = () => ({
          version: VERSION,
          page: location.pathname + location.search,
          layout: S.layout,
          user: S.user,
          error: S.error,
          diag: S.diag,
          view: S.view,
          data: S.data,
          prefs: S.prefs,
          prefsDiag: S.prefsDiag,
      });

      const start = () => {
          injectStyle();
          setupHooks();
          setupPrefsListeners();
          setupThemeObserver();
          ensureBootObserver();
          scheduleAttach();

          setInterval(() => {
              if (!document.hidden && S.mode !== 'live') refresh(false);
          }, CFG.pollInterval);
          setInterval(slowTick, 15_000);
          setInterval(healthTick, 1500);
      };

      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
      else start();
  }

  init();
})();
