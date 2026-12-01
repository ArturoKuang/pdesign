#!/usr/bin/env bun
/**
 * ui-verify.mjs (v2.1) — Zero-dependency deterministic UI/UX verification gate (pdesign Tier-1 + Rung-5)
 * Drives real headless Chromium via Chrome DevTools Protocol (CDP).
 *
 * Usage:
 *   bun ui-verify.mjs <url-or-file> [--out dir] [--states s1,s2] [--themes light,dark]
 *                     [--viewports 1440x900,390x844] [--strict-tokens] [--strict-motion]
 *                     [--auto-probe] [--probes <json-or-file>]
 */

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (existsSync(p)) return p;
  }
  throw new Error('No Chrome/Chromium binary found. Set CHROME_PATH.');
}

function parseArgs(argv) {
  const args = {
    target: null,
    out: null,
    states: ['default'],
    themes: ['default'],
    viewports: [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'mobile', width: 390, height: 844 },
    ],
    strictTokens: false,
    strictMotion: false,
    autoProbe: false,
    probes: [],
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--states') args.states = argv[++i].split(',').filter(Boolean);
    else if (a === '--themes') args.themes = argv[++i].split(',').filter(Boolean);
    else if (a === '--strict-tokens') args.strictTokens = true;
    else if (a === '--strict-motion') args.strictMotion = true;
    else if (a === '--auto-probe') args.autoProbe = true;
    else if (a === '--probes') {
      const raw = argv[++i];
      const text = existsSync(raw) ? readFileSync(raw, 'utf8') : raw;
      args.probes = JSON.parse(text);
    } else if (a === '--viewports') {
      args.viewports = argv[++i].split(',').map((v) => {
        const [w, h] = v.split('x').map(Number);
        return { name: w <= 500 ? `mobile-${w}` : `desktop-${w}`, width: w, height: h };
      });
    } else if (!a.startsWith('--')) {
      args.target = a;
    }
  }
  if (!args.target) {
    console.error('Usage: bun ui-verify.mjs <url-or-file> [--out dir] [--states s1,s2] [--themes light,dark] [--strict-tokens] [--strict-motion] [--auto-probe]');
    process.exit(2);
  }
  return args;
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
  }

  async connect() {
    await new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => res();
      this.ws.onerror = (err) => rej(err);
      this.ws.onmessage = (evt) => {
        const msg = JSON.parse(typeof evt.data === 'string' ? evt.data : new TextDecoder().decode(evt.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
          else resolve(msg.result);
        } else if (msg.method) {
          this.events.push(msg);
        }
      };
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    try { this.ws?.close(); } catch {}
  }
}

async function waitForDebugger(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`Timed out waiting for Chrome CDP on port ${port}`);
}

function makeDomAuditFn(requestedWidth, requestedHeight) {
  return `(() => {
  const vw = ${requestedWidth};
  const vh = ${requestedHeight};
  const actualInnerWidth = window.innerWidth;
  const isMobile = vw <= 480;
  const minTarget = isMobile ? 44 : 24;

  const isVisible = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0.5 || r.height <= 0.5) return false;
    if (r.width <= 1.5 && r.height <= 1.5 && st.overflow === 'hidden') return false;
    return true;
  };

  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? '#' + el.id : '';
    const cls = typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.')
      : '';
    const txt = (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 32);
    return tag + id + cls + (txt ? '("' + txt + '")' : '');
  };

  const parseRGBA = (str) => {
    if (!str || str === 'transparent') return [0, 0, 0, 0];
    const m = str.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,\\s/]+([\\d.]+))?\\s*\\)/i);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  };

  const compositeOver = (fg, bg) => {
    const a = fg[3];
    const outA = a + bg[3] * (1 - a);
    if (outA === 0) return [255, 255, 255, 1];
    return [
      (fg[0] * a + bg[0] * bg[3] * (1 - a)) / outA,
      (fg[1] * a + bg[1] * bg[3] * (1 - a)) / outA,
      (fg[2] * a + bg[2] * bg[3] * (1 - a)) / outA,
      outA,
    ];
  };

  const resolveEffectiveBg = (el) => {
    const layers = [];
    let cur = el;
    let hasComplexBg = false;
    while (cur && cur.nodeType === 1) {
      const st = getComputedStyle(cur);
      if (st.backgroundImage && st.backgroundImage !== 'none') hasComplexBg = true;
      const rgba = parseRGBA(st.backgroundColor);
      if (rgba && rgba[3] > 0) layers.push(rgba);
      if (rgba && rgba[3] >= 0.999) break;
      cur = cur.parentElement;
    }
    let acc = [255, 255, 255, 1];
    const rootBg = parseRGBA(getComputedStyle(document.documentElement).backgroundColor);
    if (rootBg && rootBg[3] > 0) acc = compositeOver(rootBg, acc);
    for (let i = layers.length - 1; i >= 0; i--) {
      acc = compositeOver(layers[i], acc);
    }
    return { rgba: acc, hasComplexBg };
  };

  const relLum = ([r, g, b]) => {
    const chan = [r, g, b].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  };

  const contrastRatio = (c1, c2) => {
    const l1 = relLum(c1);
    const l2 = relLum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  const violations = [];
  const metrics = {
    viewport: { width: vw, height: vh },
    docScrollWidth: document.documentElement.scrollWidth,
    interactiveCount: 0,
    checkedContrastNodes: 0,
    maxCardNesting: 0,
  };

  // 1. Horizontal overflow (catches both scrollWidth > vw and mobile viewport zoom-out)
  const effectiveScrollWidth = Math.max(document.documentElement.scrollWidth, actualInnerWidth);
  if (effectiveScrollWidth > vw + 1) {
    violations.push({
      check: 'horizontal-overflow',
      severity: 'P0',
      detail: 'Document width (' + effectiveScrollWidth + 'px) exceeds target viewport (' + vw + 'px)',
      selector: 'html',
    });
  }

  const allEls = Array.from(document.querySelectorAll('*'));

  const overflowOffenders = [];
  for (const el of allEls) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 2) {
      let p = el.parentElement;
      let insideScroller = false;
      while (p) {
        const pst = getComputedStyle(p);
        if ((pst.overflowX === 'auto' || pst.overflowX === 'scroll') && p.scrollWidth > p.clientWidth) {
          insideScroller = true;
          break;
        }
        p = p.parentElement;
      }
      if (!insideScroller && overflowOffenders.length < 5) {
        overflowOffenders.push({ selector: describe(el), right: Math.round(r.right), vw });
      }
    }
  }
  for (const o of overflowOffenders) {
    violations.push({
      check: 'element-overflow',
      severity: 'P0',
      detail: 'Element right edge ' + o.right + 'px exceeds viewport ' + o.vw + 'px',
      selector: o.selector,
    });
  }

  // 2. Unintended clipped text
  let clipCount = 0;
  for (const el of allEls) {
    if (!isVisible(el) || clipCount >= 8) continue;
    const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!hasDirectText) continue;
    const st = getComputedStyle(el);
    if (st.overflowX === 'hidden' || st.overflowX === 'clip') {
      if (el.scrollWidth > el.clientWidth + 2) {
        const isEllipsisWithTitle = st.textOverflow === 'ellipsis' && (el.getAttribute('title') || el.getAttribute('aria-label'));
        if (!isEllipsisWithTitle) {
          clipCount++;
          violations.push({
            check: 'clipped-text',
            severity: 'P1',
            detail: 'Text clipped horizontally (scrollWidth ' + el.scrollWidth + ' > clientWidth ' + el.clientWidth + ')' + (st.textOverflow === 'ellipsis' ? ' without title/aria-label' : ''),
            selector: describe(el),
          });
        }
      }
    }
  }

  // 3. WCAG AA Contrast
  let contrastFailures = 0;
  for (const el of allEls) {
    if (!isVisible(el)) continue;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!hasDirectText) continue;
    const st = getComputedStyle(el);
    const fg = parseRGBA(st.color);
    if (!fg || fg[3] === 0) continue;
    const { rgba: bg, hasComplexBg } = resolveEffectiveBg(el);
    if (hasComplexBg) continue;
    const effFg = fg[3] < 1 ? compositeOver(fg, bg) : fg;
    const ratio = contrastRatio(effFg, bg);
    const fontSize = parseFloat(st.fontSize);
    const weight = parseInt(st.fontWeight, 10) || 400;
    const isLarge = fontSize >= 24 || (fontSize >= 18.67 && weight >= 700);
    const minRatio = isLarge ? 3.0 : 4.5;
    metrics.checkedContrastNodes++;
    if (ratio < minRatio && contrastFailures < 10) {
      contrastFailures++;
      violations.push({
        check: 'wcag-contrast',
        severity: 'P0',
        detail: 'Contrast ' + ratio.toFixed(2) + ':1 < ' + minRatio + ':1 (fontSize=' + fontSize + 'px, fg=' + st.color + ')',
        selector: describe(el),
      });
    }
  }

  // 4 & 5. Interactive hitbox overlap, occlusion, and target size
  const interactiveSel = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [role="switch"], [tabindex]:not([tabindex="-1"])';
  const interactives = Array.from(document.querySelectorAll(interactiveSel)).filter((el) => isVisible(el) && !el.disabled);
  metrics.interactiveCount = interactives.length;

  const rects = interactives.map((el) => ({ el, r: el.getBoundingClientRect() }));
  for (const { el, r } of rects) {
    const isInlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && !!el.closest('p, li');
    if (!isInlineLink && (r.width < minTarget - 0.5 || r.height < minTarget - 0.5)) {
      violations.push({
        check: 'target-size',
        severity: isMobile ? 'P0' : 'P1',
        detail: 'Target ' + Math.round(r.width) + 'x' + Math.round(r.height) + 'px < ' + minTarget + 'x' + minTarget + 'px (' + (isMobile ? 'mobile' : 'desktop') + ')',
        selector: describe(el),
      });
    }

    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx >= 0 && cx <= vw && cy >= 0 && cy <= vh) {
      const topEl = document.elementFromPoint(cx, cy);
      if (topEl && topEl !== el && !el.contains(topEl) && !topEl.contains(el)) {
        violations.push({
          check: 'hitbox-occlusion',
          severity: 'P0',
          detail: 'Interactive center occluded by ' + describe(topEl),
          selector: describe(el),
        });
      }
    }
  }

  let overlapCount = 0;
  for (let i = 0; i < rects.length && overlapCount < 5; i++) {
    for (let j = i + 1; j < rects.length && overlapCount < 5; j++) {
      const a = rects[i], b = rects[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (a.el.dataset.uiAllowOverlap || b.el.dataset.uiAllowOverlap) continue;
      const ox = Math.max(0, Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left));
      const oy = Math.max(0, Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top));
      if (ox * oy > 4) {
        overlapCount++;
        violations.push({
          check: 'hitbox-overlap',
          severity: 'P0',
          detail: 'Overlaps (' + Math.round(ox * oy) + 'px²) with ' + describe(b.el),
          selector: describe(a.el),
        });
      }
    }
  }

  // 6. Landmarks & heading order
  const mains = document.querySelectorAll('main, [role="main"]');
  if (mains.length !== 1) {
    violations.push({
      check: 'landmarks',
      severity: 'P1',
      detail: 'Expected exactly 1 <main> landmark, found ' + mains.length,
      selector: 'body',
    });
  }

  const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(isVisible);
  let prevLevel = 0;
  for (const h of headings) {
    const lvl = parseInt(h.tagName[1], 10);
    if (prevLevel > 0 && lvl > prevLevel + 1) {
      violations.push({
        check: 'heading-order',
        severity: 'P1',
        detail: 'Skipped heading level: h' + prevLevel + ' -> h' + lvl,
        selector: describe(h),
      });
    }
    prevLevel = lvl;
  }

  // 7. Placeholder copy check
  const bodyText = (document.body.innerText || '').toLowerCase();
  if (/\\blorem ipsum\\b|\\bdolor sit amet\\b|\\bplaceholder text\\b/.test(bodyText)) {
    violations.push({
      check: 'placeholder-copy',
      severity: 'P1',
      detail: 'Detected lorem ipsum / placeholder copy in rendered text',
      selector: 'body',
    });
  }

  // 8. Card-in-card nesting slop (v2 tightened: max allowed depth = 1)
  const isBoxy = (el) => {
    if (el.dataset.uiAllowNest !== undefined) return false;
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A|TABLE|TH|TD|HEADER|FOOTER|NAV|DIALOG|MAIN|BODY|HTML)$/.test(el.tagName)) return false;
    if (el.getAttribute('role') === 'dialog' || el.closest('[role="dialog"], dialog')) return false;
    const st = getComputedStyle(el);
    const hasBorder = ['borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth']
      .every((k) => parseFloat(st[k]) >= 1) && parseRGBA(st.borderTopColor)?.[3] > 0.05;
    const hasRadius = parseFloat(st.borderTopLeftRadius) >= 4;
    const hasShadow = st.boxShadow && st.boxShadow !== 'none';
    const r = el.getBoundingClientRect();
    // Ignore tiny icon badges / avatars / status pills (focus on card-sized containers)
    if (r.width < 120 || r.height < 60) return false;
    return hasRadius && (hasBorder || hasShadow);
  };
  for (const el of allEls) {
    if (!isVisible(el) || !isBoxy(el)) continue;
    let depth = 1;
    let p = el.parentElement;
    while (p) {
      if (isBoxy(p)) depth++;
      p = p.parentElement;
    }
    if (depth > metrics.maxCardNesting) metrics.maxCardNesting = depth;
  }
  if (metrics.maxCardNesting >= 2) {
    violations.push({
      check: 'card-nesting-slop',
      severity: 'P1',
      detail: 'Detected ' + metrics.maxCardNesting + ' levels of nested bordered/elevated cards (v2 max allowed: 1)',
      selector: 'body',
    });
  }

  // 9. Inline raw color check
  const inlineRawColors = [];
  for (const el of allEls) {
    const s = el.getAttribute('style') || '';
    if (/#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(/.test(s) && inlineRawColors.length < 5) {
      inlineRawColors.push(describe(el));
    }
  }
  if (inlineRawColors.length > 0) {
    violations.push({
      check: 'inline-raw-color',
      severity: 'P1',
      detail: 'Raw color literals in inline style attribute on: ' + inlineRawColors.join(', '),
      selector: inlineRawColors[0],
    });
  }

  // 10. [v2] Duplicate visible primary CTA in same viewport
  const visibleCtaMap = new Map();
  for (const { el, r } of rects) {
    if (el.dataset.uiAllowDuplicate !== undefined) continue;
    if (el.closest('table, tr, [role="row"], tbody')) continue;
    if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
    const tag = el.tagName;
    if (tag !== 'BUTTON' && tag !== 'A') continue;
    const label = (el.textContent || '').trim().replace(/\\s+/g, ' ').toLowerCase();
    if (label.length < 4 || label.length > 36) continue;
    const st = getComputedStyle(el);
    const bg = parseRGBA(st.backgroundColor);
    const hasGradient = st.backgroundImage && st.backgroundImage !== 'none';
    const isSolidCta = hasGradient || (bg && bg[3] > 0.7 && !(bg[0] > 240 && bg[1] > 240 && bg[2] > 240));
    if (!isSolidCta) continue;
    if (!visibleCtaMap.has(label)) visibleCtaMap.set(label, []);
    visibleCtaMap.get(label).push(describe(el));
  }
  for (const [label, list] of visibleCtaMap.entries()) {
    if (list.length >= 2) {
      violations.push({
        check: 'duplicate-visible-cta',
        severity: 'P1',
        detail: 'Same solid CTA "' + label + '" rendered ' + list.length + ' times simultaneously in viewport (' + list.join(', ') + ')',
        selector: list[0],
      });
    }
  }

  // 11. [v2] Display headline orphan / dangling short word check (h1/h2 >= 28px)
  const DANGLING = new Set(['on', 'in', 'of', 'to', 'for', 'with', 'the', 'a', 'an', 'at', 'by', 'and', 'or']);
  for (const h of headings) {
    if ((h.tagName !== 'H1' && h.tagName !== 'H2') || h.dataset.uiAllowWrap !== undefined) continue;
    const st = getComputedStyle(h);
    if (parseFloat(st.fontSize) < 28) continue;
    const words = [];
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = walker.nextNode())) {
      const str = tn.nodeValue || '';
      const regex = /\\S+/g;
      let m;
      while ((m = regex.exec(str))) {
        const range = document.createRange();
        range.setStart(tn, m.index);
        range.setEnd(tn, m.index + m[0].length);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          words.push({ word: m[0], top: Math.round(rect.top), left: rect.left, right: rect.right });
        }
      }
    }
    if (words.length < 4) continue;
    const lines = [];
    for (const w of words) {
      let line = lines.find((l) => Math.abs(l.top - w.top) <= 6);
      if (!line) { line = { top: w.top, words: [] }; lines.push(line); }
      line.words.push(w);
    }
    if (lines.length < 2) continue;
    lines.sort((a, b) => a.top - b.top);
    const lastLine = lines[lines.length - 1];
    const prevLine = lines[lines.length - 2];
    const lastWidth = lastLine.words[lastLine.words.length - 1].right - lastLine.words[0].left;
    const prevWidth = prevLine.words[prevLine.words.length - 1].right - prevLine.words[0].left;
    const prevLastWord = prevLine.words[prevLine.words.length - 1].word.toLowerCase().replace(/[^a-z]/g, '');
    if (lastLine.words.length === 1 && lastLine.words[0].word.length <= 12 && prevWidth > 0 && lastWidth / prevWidth < 0.35) {
      violations.push({
        check: 'headline-orphan-word',
        severity: 'P1',
        detail: 'Orphan word "' + lastLine.words[0].word + '" on final line of ' + h.tagName + ' (consider text-wrap: balance)',
        selector: describe(h),
      });
    } else if (DANGLING.has(prevLastWord)) {
      violations.push({
        check: 'headline-orphan-word',
        severity: 'P1',
        detail: 'Dangling preposition/article "' + prevLastWord + '" at end of line before "' + lastLine.words.map((x) => x.word).join(' ') + '" (use text-wrap: balance)',
        selector: describe(h),
      });
    }
  }

  // 12. [v2] Range slider tick-to-thumb geometric alignment check
  const sliders = Array.from(document.querySelectorAll('input[type="range"]')).filter(isVisible);
  for (const sl of sliders) {
    const min = parseFloat(sl.min || '0');
    const max = parseFloat(sl.max || '100');
    const val = parseFloat(sl.value || '0');
    if (!(max > min) || val === min || val === max) continue;
    const r = sl.getBoundingClientRect();
    const expectedX = r.left + ((val - min) / (max - min)) * r.width;
    const container = sl.parentElement?.parentElement || sl.parentElement;
    if (!container) continue;
    const candidates = Array.from(container.querySelectorAll('span, div, p, li, output')).filter((el) => {
      if (!isVisible(el) || el.contains(sl)) return false;
      const t = (el.textContent || '').trim();
      if (t !== String(val)) return false;
      const er = el.getBoundingClientRect();
      return er.top >= r.bottom - 4 && er.top <= r.bottom + 48;
    });
    for (const tick of candidates) {
      const tr = tick.getBoundingClientRect();
      const tickCenterX = tr.left + tr.width / 2;
      const delta = Math.abs(tickCenterX - expectedX);
      if (delta > Math.max(24, r.width * 0.08)) {
        violations.push({
          check: 'slider-tick-alignment',
          severity: 'P1',
          detail: 'Slider tick "' + val + '" center (' + Math.round(tickCenterX) + 'px) is ' + Math.round(delta) + 'px off from thumb position (' + Math.round(expectedX) + 'px)',
          selector: describe(sl),
        });
      }
    }
  }

  // State signature (full <main> FNV-1a hash + text length + child count)
  const mainEl = document.querySelector('main, [role="main"]') || document.body;
  const fullText = (mainEl.innerText || '').replace(/\\s+/g, ' ').trim();
  let h = 2166136261;
  for (let i = 0; i < fullText.length; i++) {
    h ^= fullText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const stateSignature = (h >>> 0).toString(16) + ':' + fullText.length + ':' + mainEl.querySelectorAll('*').length;

  return { violations, metrics, stateSignature };
})()`;
}

async function runAXAudit(cdp) {
  const violations = [];
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const interactiveRoles = new Set([
    'button', 'link', 'textbox', 'checkbox', 'combobox', 'tab', 'menuitem', 'switch', 'radio', 'searchbox', 'slider',
  ]);
  for (const n of nodes || []) {
    if (n.ignored) continue;
    const role = n.role?.value;
    if (!interactiveRoles.has(role)) continue;
    const name = (n.name?.value || '').trim();
    if (!name) {
      violations.push({
        check: 'ax-unnamed-control',
        severity: 'P0',
        detail: `Interactive AX node (role="${role}") has empty accessible name`,
        selector: `ax:${role}#${n.nodeId}`,
      });
    }
  }
  return violations;
}

async function runKeyboardAudit(cdp) {
  const violations = [];
  await cdp.eval(`(() => { if (document.activeElement) document.activeElement.blur(); document.body.focus(); })()`);
  const seenSet = new Set();
  let missingFocusIndicator = 0;
  for (let i = 0; i < 20; i++) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    const info = await cdp.eval(`(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      const st = getComputedStyle(el);
      const hasOutline = st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 1;
      const hasShadow = st.boxShadow && st.boxShadow !== 'none';
      const id = el.tagName + (el.id ? '#' + el.id : '') + ':' + (el.textContent || '').trim().slice(0, 20);
      return { id, hasIndicator: hasOutline || hasShadow, outline: st.outline };
    })()`);
    if (!info) break;
    if (seenSet.has(info.id)) break;
    seenSet.add(info.id);
    if (!info.hasIndicator && missingFocusIndicator < 5) {
      missingFocusIndicator++;
      violations.push({
        check: 'focus-indicator',
        severity: 'P0',
        detail: `Focused control lacks visible outline or box-shadow indicator (outline="${info.outline}")`,
        selector: info.id,
      });
    }
  }
  return { violations, tabStopsReached: seenSet.size };
}

async function runMotionAndTouchAudit(cdp, vp, includeStylesheetAudit) {
  const violations = [];
  const isMobile = vp.width <= 480;

  // 1. Mobile input font-size check (iOS Safari auto-zooms inputs < 16px)
  if (isMobile) {
    const zoomIssues = await cdp.eval(`(() => {
      const ignored = new Set(['checkbox', 'radio', 'range', 'file', 'button', 'submit', 'reset', 'hidden', 'color', 'image']);
      const issues = [];
      for (const el of document.querySelectorAll('input, select, textarea')) {
        if (el.tagName === 'INPUT' && ignored.has((el.type || 'text').toLowerCase())) continue;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const fs = parseFloat(st.fontSize);
        if (fs < 15.9) {
          issues.push({
            fontSize: Math.round(fs * 10) / 10,
            selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.name ? '[name="' + el.name + '"]' : ''),
          });
        }
      }
      return issues;
    })()`);
    for (const item of zoomIssues || []) {
      violations.push({
        check: 'mobile-input-zoom',
        group: 'motion',
        severity: 'P1',
        detail: `Mobile form control computed font-size is ${item.fontSize}px (< 16px triggers iOS Safari auto-zoom)`,
        selector: item.selector,
      });
    }
  }

  if (!includeStylesheetAudit) {
    return { violations };
  }

  // 2. CSSOM & computed-style motion/touch hygiene audit
  const cssAudit = await cdp.eval(`(() => {
    const LAYOUT_PROPS = new Set([
      'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
      'top', 'right', 'bottom', 'left',
      'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
      'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      'font-size',
    ]);
    const parseDurationMs = (raw) => {
      if (!raw) return 0;
      return Math.max(0, ...String(raw).split(',').map((part) => {
        const s = part.trim();
        if (s.endsWith('ms')) return parseFloat(s) || 0;
        if (s.endsWith('s')) return (parseFloat(s) || 0) * 1000;
        return 0;
      }));
    };

    const issues = [];
    const seen = new Set();
    const pushUnique = (check, detail, selector) => {
      const key = check + '|' + selector + '|' + detail;
      if (seen.has(key)) return;
      seen.add(key);
      issues.push({ check, detail, selector });
    };

    let hasReducedMotionMedia = false;
    let hasActiveMotionRules = false;

    const walkRules = (rules, ctx) => {
      if (!rules) return;
      for (const rule of Array.from(rules)) {
        if (rule.type === CSSRule.MEDIA_RULE) {
          const cond = (rule.conditionText || rule.media?.mediaText || '').toLowerCase();
          const isReduced = cond.includes('prefers-reduced-motion');
          if (isReduced) hasReducedMotionMedia = true;
          walkRules(rule.cssRules, {
            inReducedMotion: ctx.inReducedMotion || isReduced,
            inHoverMedia: ctx.inHoverMedia || /hover\\s*:\\s*hover/.test(cond),
          });
        } else if (rule.type === CSSRule.KEYFRAMES_RULE) {
          const name = rule.name || 'unnamed';
          hasActiveMotionRules = true;
          for (const kf of Array.from(rule.cssRules || [])) {
            const keyText = (kf.keyText || '').toLowerCase();
            const isStart = keyText.split(',').some((k) => {
              const t = k.trim();
              return t === '0%' || t === 'from';
            });
            for (const prop of Array.from(kf.style || [])) {
              const p = prop.toLowerCase();
              if (LAYOUT_PROPS.has(p)) {
                pushUnique(
                  'motion-layout-property',
                  '@keyframes ' + name + ' animates layout property "' + p + '" (use transform/opacity/clip-path)',
                  '@keyframes ' + name
                );
              }
            }
            if (isStart) {
              const tf = (kf.style?.getPropertyValue('transform') || '').replace(/\\s+/g, '');
              if (/(^|[^a-zA-Z])scale(3d)?\\(0(,0(,0)?)?\\)/.test(tf)) {
                pushUnique(
                  'motion-scale-from-zero',
                  '@keyframes ' + name + ' starts from ' + tf + ' (prefer scale(0.95) + opacity: 0)',
                  '@keyframes ' + name
                );
              }
            }
          }
        } else if (rule.type === CSSRule.STYLE_RULE) {
          const sel = rule.selectorText || '';
          const st = rule.style;
          if (!st) continue;

          // Unscoped :hover check (sticky hover on touch devices)
          if (!ctx.inHoverMedia && !ctx.inReducedMotion && /:hover\\b/.test(sel)) {
            pushUnique(
              'mobile-unscoped-hover',
              'Selector "' + sel + '" uses :hover outside @media (hover: hover) (causes sticky hover on touch)',
              sel
            );
          }

          // 100vh shell check (mobile address-bar clipping)
          for (const dimProp of ['height', 'min-height']) {
            const val = (st.getPropertyValue(dimProp) || '').trim();
            if (/\\b100vh\\b/i.test(val) && !/\\b100[ds]vh\\b/i.test(rule.cssText || '')) {
              pushUnique(
                'mobile-100vh-shell',
                'Rule "' + sel + '" uses ' + dimProp + ': ' + val + ' (prefer 100dvh or 100svh for mobile)',
                sel
              );
            }
          }

          if (!ctx.inReducedMotion) {
            // Transition checks (handles both expanded longhands and var()-containing shorthands)
            const tPropRaw = (st.getPropertyValue('transition-property') || '').trim();
            const tDurRaw = (st.getPropertyValue('transition-duration') || '').trim();
            const tShort = (st.getPropertyValue('transition') || '').trim();
            const durMs = parseDurationMs(tDurRaw || (tShort.match(/\\b\\d*\\.?\\d+m?s\\b/g) || []).join(','));

            if (durMs > 0 && tPropRaw !== 'none' && tShort !== 'none') {
              hasActiveMotionRules = true;
              let props = [];
              if (tPropRaw) {
                props = tPropRaw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
              } else if (tShort) {
                // Split shorthand on top-level commas (ignoring commas inside var()/cubic-bezier())
                const segs = [];
                let depth = 0;
                let cur = '';
                for (const ch of tShort) {
                  if (ch === '(') depth++;
                  else if (ch === ')') depth = Math.max(0, depth - 1);
                  if (ch === ',' && depth === 0) {
                    segs.push(cur.trim());
                    cur = '';
                  } else {
                    cur += ch;
                  }
                }
                if (cur.trim()) segs.push(cur.trim());
                const timingWords = new Set(['ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'step-start', 'step-end', 'normal', 'allow-discrete']);
                for (const seg of segs) {
                  const stripped = seg.replace(/[a-z-]+\\([^)]*\\)/gi, ' ').trim();
                  const tokens = stripped.split(/\\s+/).filter(Boolean);
                  const propTok = tokens.find((tok) => !/^\\d*\\.?\\d+m?s$/i.test(tok) && !timingWords.has(tok.toLowerCase()));
                  props.push((propTok || 'all').toLowerCase());
                }
              } else {
                props = ['all'];
              }
              if (props.includes('all')) {
                pushUnique(
                  'motion-transition-all',
                  'Rule "' + sel + '" uses transition: all (' + durMs + 'ms); list explicit compositor properties',
                  sel
                );
              }
              for (const p of props) {
                if (LAYOUT_PROPS.has(p)) {
                  pushUnique(
                    'motion-layout-property',
                    'Rule "' + sel + '" transitions layout property "' + p + '" (' + durMs + 'ms); animate transform/opacity instead',
                    sel
                  );
                }
              }
              if (durMs > 400 && !/data-allow-slow-motion/.test(sel)) {
                pushUnique(
                  'motion-excessive-duration',
                  'Rule "' + sel + '" transition duration is ' + durMs + 'ms (> 400ms feels sluggish for UI)',
                  sel
                );
              }
            }

            const aName = (st.getPropertyValue('animation-name') || '').trim();
            const aDur = parseDurationMs(st.getPropertyValue('animation-duration'));
            const aShort = (st.getPropertyValue('animation') || '').trim();
            if ((aName && aName !== 'none' && aDur > 0) || (aShort && aShort !== 'none' && parseDurationMs((aShort.match(/\\b\\d*\\.?\\d+m?s\\b/g) || []).join(',')) > 0)) {
              hasActiveMotionRules = true;
            }
          }

          // Recurse into CSS-nested rules inside style rules
          if (rule.cssRules && rule.cssRules.length > 0) {
            walkRules(rule.cssRules, ctx);
          }
        } else if (rule.cssRules && rule.cssRules.length > 0) {
          walkRules(rule.cssRules, ctx);
        }
      }
    };

    for (const sheet of Array.from(document.styleSheets || [])) {
      try {
        walkRules(sheet.cssRules, { inReducedMotion: false, inHoverMedia: false });
      } catch {
        // Cross-origin stylesheet; skip gracefully
      }
    }

    // Collect currently visible elements that have active transitions or animations
    const animatedEls = [];
    for (const el of document.querySelectorAll('*')) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const tDur = parseDurationMs(st.transitionDuration);
      const aDur = st.animationName && st.animationName !== 'none' ? parseDurationMs(st.animationDuration) : 0;
      if (tDur > 50 || aDur > 50) {
        hasActiveMotionRules = true;
        animatedEls.push({
          selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/)[0] : ''),
          tDur,
          aDur,
        });
      }
    }

    return { issues, hasReducedMotionMedia, hasActiveMotionRules, animatedCount: animatedEls.length };
  })()`);

  for (const item of cssAudit?.issues || []) {
    violations.push({
      check: item.check,
      group: 'motion',
      severity: 'P1',
      detail: item.detail,
      selector: item.selector,
    });
  }

  // 3. Real CDP prefers-reduced-motion: reduce emulation verification
  if (cssAudit?.hasActiveMotionRules) {
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    try {
      const stillAnimated = await cdp.eval(`(() => {
        const parseDurationMs = (raw) => {
          if (!raw) return 0;
          return Math.max(0, ...String(raw).split(',').map((part) => {
            const s = part.trim();
            if (s.endsWith('ms')) return parseFloat(s) || 0;
            if (s.endsWith('s')) return (parseFloat(s) || 0) * 1000;
            return 0;
          }));
        };
        const offenders = [];
        for (const el of document.querySelectorAll('*')) {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const tDur = st.transitionProperty !== 'none' ? parseDurationMs(st.transitionDuration) : 0;
          const aDur = st.animationName && st.animationName !== 'none' ? parseDurationMs(st.animationDuration) : 0;
          if (tDur > 50 || aDur > 50) {
            offenders.push({
              selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/)[0] : ''),
              tDur,
              aDur,
            });
            if (offenders.length >= 5) break;
          }
        }
        return offenders;
      })()`);

      if (!cssAudit.hasReducedMotionMedia || (stillAnimated && stillAnimated.length > 0)) {
        const sample = (stillAnimated || []).map((o) => `${o.selector}(t=${o.tDur}ms,a=${o.aDur}ms)`).join(', ');
        violations.push({
          check: 'motion-reduced-motion-missing',
          group: 'motion',
          severity: 'P1',
          detail: !cssAudit.hasReducedMotionMedia
            ? `Page defines animations/transitions without any @media (prefers-reduced-motion: reduce) rule${sample ? ` (still active under reduce: ${sample})` : ''}`
            : `Under prefers-reduced-motion: reduce, animated elements still run >50ms: ${sample}`,
          selector: '@media (prefers-reduced-motion: reduce)',
        });
      }
    } finally {
      await cdp.send('Emulation.setEmulatedMedia', { features: [] });
    }
  }

  return { violations };
}

async function runInteractiveProbes(cdp, customProbes, autoProbe) {
  const results = [];
  const violations = [];

  if (autoProbe) {
    // Auto-probe 1: Range slider responsiveness
    const sliderProbe = await cdp.eval(`(() => {
      const sl = document.querySelector('input[type="range"]');
      if (!sl) return null;
      const main = document.querySelector('main, [role="main"]') || document.body;
      const before = main.innerText;
      const min = parseFloat(sl.min || '0');
      const max = parseFloat(sl.max || '100');
      const orig = sl.value;
      const next = String(Math.min(max, Math.max(min, Number(orig) + 3)));
      sl.value = next;
      sl.dispatchEvent(new Event('input', { bubbles: true }));
      sl.dispatchEvent(new Event('change', { bubbles: true }));
      const after = main.innerText;
      sl.value = orig;
      sl.dispatchEvent(new Event('input', { bubbles: true }));
      sl.dispatchEvent(new Event('change', { bubbles: true }));
      return { name: 'auto:range-slider', passed: before !== after, orig, next };
    })()`);
    if (sliderProbe) {
      results.push(sliderProbe);
      if (!sliderProbe.passed) {
        violations.push({
          check: 'interactive-probe',
          severity: 'P0',
          detail: `Range slider change (${sliderProbe.orig} -> ${sliderProbe.next}) produced no observable <main> text update`,
          selector: 'input[type="range"]',
        });
      }
    }

    // Auto-probe 2: Accordion / disclosure aria-expanded toggle
    const accProbe = await cdp.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button[aria-expanded]')).find((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (!btn) return null;
      const before = btn.getAttribute('aria-expanded');
      btn.click();
      const after = btn.getAttribute('aria-expanded');
      btn.click(); // restore
      return { name: 'auto:aria-expanded', passed: before !== after, before, after };
    })()`);
    if (accProbe) {
      results.push(accProbe);
      if (!accProbe.passed) {
        violations.push({
          check: 'interactive-probe',
          severity: 'P0',
          detail: `Clicking button[aria-expanded="${accProbe.before}"] did not toggle aria-expanded`,
          selector: 'button[aria-expanded]',
        });
      }
    }

    // Auto-probe 3: Tablist switching
    const tabProbe = await cdp.eval(`(() => {
      const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter((t) => t.getBoundingClientRect().width > 0);
      const inactive = tabs.find((t) => t.getAttribute('aria-selected') === 'false');
      if (!inactive) return null;
      const activeBefore = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      inactive.click();
      const switched = inactive.getAttribute('aria-selected') === 'true';
      if (activeBefore) activeBefore.click();
      return { name: 'auto:tablist', passed: switched };
    })()`);
    if (tabProbe) {
      results.push(tabProbe);
      if (!tabProbe.passed) {
        violations.push({
          check: 'interactive-probe',
          severity: 'P0',
          detail: 'Clicking inactive [role="tab"] did not set aria-selected="true"',
          selector: '[role="tab"]',
        });
      }
    }
  }

  for (const p of customProbes || []) {
    const label = p.name || `probe:${p.click || p.key}`;
    if (p.click) {
      const clicked = await cdp.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(p.click)});
        if (!el) return false;
        el.click();
        return true;
      })()`);
      if (!clicked) {
        results.push({ name: label, passed: false, reason: `Selector not found: ${p.click}` });
        violations.push({ check: 'interactive-probe', severity: 'P0', detail: `Probe click target missing: ${p.click}`, selector: p.click });
        continue;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    if (p.expectVisible) {
      const vis = await cdp.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(p.expectVisible)});
        if (!el) return false;
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      })()`);
      if (!vis) {
        results.push({ name: label, passed: false, reason: `Expected visible: ${p.expectVisible}` });
        violations.push({ check: 'interactive-probe', severity: 'P0', detail: `Expected visible after action: ${p.expectVisible}`, selector: p.expectVisible });
        continue;
      }
    }
    if (p.key === 'Escape') {
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await new Promise((r) => setTimeout(r, 150));
    }
    if (p.expectHidden) {
      const hid = await cdp.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(p.expectHidden)});
        if (!el) return true;
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display === 'none' || st.visibility === 'hidden' || r.width === 0 || r.height === 0;
      })()`);
      if (!hid) {
        results.push({ name: label, passed: false, reason: `Expected hidden: ${p.expectHidden}` });
        violations.push({ check: 'interactive-probe', severity: 'P0', detail: `Expected hidden after key/action: ${p.expectHidden}`, selector: p.expectHidden });
        continue;
      }
    }
    results.push({ name: label, passed: true });
  }

  return { results, violations };
}

function checkStaticSourceTokens(filePath) {
  const violations = [];
  if (!existsSync(filePath)) return violations;
  const src = readFileSync(filePath, 'utf8');
  const styleBlocks = filePath.endsWith('.css')
    ? [src]
    : [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  let rawOutsideRoot = 0;
  for (const css of styleBlocks) {
    const stripped = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(:root|\[data-theme[^\]]*\])[^{]*\{[^}]*\}/g, '');
    const hexMatches = stripped.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    rawOutsideRoot += hexMatches.length;
  }
  if (rawOutsideRoot > 0) {
    violations.push({
      check: 'css-raw-hex-outside-tokens',
      severity: 'P1',
      detail: `Found ${rawOutsideRoot} raw hex color literal(s) outside :root / [data-theme] token blocks`,
      selector: filePath,
    });
  }
  return violations;
}

async function main() {
  const args = parseArgs(process.argv);
  const chromePath = findChrome();
  const port = 19222 + Math.floor(Math.random() * 1000);
  const userDataDir = `/tmp/ui-verify-chrome-${port}`;
  mkdirSync(userDataDir, { recursive: true });
  if (args.out) mkdirSync(args.out, { recursive: true });

  const isLocalFile = !/^https?:\/\//i.test(args.target);
  const targetUrl = isLocalFile ? pathToFileURL(resolve(args.target)).href : args.target;

  const chrome = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-scrollbars',
    'about:blank',
  ], { stdio: 'ignore' });

  let cdp;
  try {
    const wsUrl = await waitForDebugger(port);
    cdp = new CDPClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Accessibility.enable');

    const report = {
      version: 2.1,
      target: args.target,
      url: targetUrl,
      timestamp: new Date().toISOString(),
      runs: [],
      probeResults: [],
      staticViolations: isLocalFile ? checkStaticSourceTokens(resolve(args.target)) : [],
      summary: { rung: 4, totalViolations: 0, p0: 0, p1: 0, motionViolations: 0, statesVerified: 0, probesPassed: 0, screenshots: [] },
    };

    const stateSignatures = new Map();
    let probesRan = false;

    for (const theme of args.themes) {
      for (const state of args.states) {
        for (let vpIdx = 0; vpIdx < args.viewports.length; vpIdx++) {
          const vp = args.viewports[vpIdx];
          cdp.events = [];
          await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: vp.width,
            height: vp.height,
            deviceScaleFactor: 2,
            mobile: vp.width <= 480,
          });
          const navUrl = state === 'default'
            ? targetUrl
            : `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}state=${encodeURIComponent(state)}`;
          await cdp.send('Page.navigate', { url: navUrl });
          await new Promise((r) => setTimeout(r, 350));

          await cdp.eval(`(() => {
            const theme = ${JSON.stringify(theme)};
            const state = ${JSON.stringify(state)};
            if (theme !== 'default') {
              if (typeof window.__SET_UI_THEME__ === 'function') window.__SET_UI_THEME__(theme);
              else document.documentElement.dataset.theme = theme;
            }
            if (state !== 'default') {
              if (typeof window.__SET_UI_STATE__ === 'function') window.__SET_UI_STATE__(state);
              else {
                const btn = document.querySelector('[data-ui-state="' + state + '"]');
                if (btn) btn.click();
              }
            }
          })()`);
          await new Promise((r) => setTimeout(r, 200));

          const runtimeViolations = [];
          for (const ev of cdp.events) {
            if (ev.method === 'Runtime.exceptionThrown') {
              runtimeViolations.push({
                check: 'runtime-exception',
                severity: 'P0',
                detail: ev.params?.exceptionDetails?.text || 'Uncaught JS exception',
                selector: 'window',
              });
            }
            if (ev.method === 'Runtime.consoleAPICalled' && ev.params?.type === 'error') {
              runtimeViolations.push({
                check: 'console-error',
                severity: 'P0',
                detail: (ev.params.args || []).map((a) => a.value || a.description).join(' '),
                selector: 'console',
              });
            }
          }

          const domRes = await cdp.eval(makeDomAuditFn(vp.width, vp.height));
          const axViolations = await runAXAudit(cdp);
          // v2: Run keyboard Tab focus audit on BOTH desktop and mobile!
          const kbRes = await runKeyboardAudit(cdp);

          // v2.1: Run motion & mobile-touch hygiene audit when --strict-motion is enabled
          let motionViolations = [];
          if (args.strictMotion) {
            const mRes = await runMotionAndTouchAudit(cdp, vp, vpIdx === 0);
            motionViolations = mRes.violations;
          }

          // v2: Run interactive Rung-5 probes once on desktop default state
          let probeViolations = [];
          if (!probesRan && vp.width > 480 && (args.autoProbe || args.probes.length > 0)) {
            probesRan = true;
            const pr = await runInteractiveProbes(cdp, args.probes, args.autoProbe);
            report.probeResults = pr.results;
            probeViolations = pr.violations;
          }

          if (vp.width > 480 && theme === args.themes[0]) {
            stateSignatures.set(state, domRes.stateSignature);
          }

          const runViolations = [
            ...runtimeViolations,
            ...domRes.violations,
            ...axViolations,
            ...kbRes.violations,
            ...motionViolations,
            ...probeViolations,
          ];

          let screenshotPath = null;
          if (args.out) {
            const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
            const fname = `${theme}-${state}-${vp.name}.png`;
            screenshotPath = join(resolve(args.out), fname);
            writeFileSync(screenshotPath, Buffer.from(shot.data, 'base64'));
            report.summary.screenshots.push(screenshotPath);
          }

          report.runs.push({
            theme,
            state,
            viewport: vp.name,
            metrics: { ...domRes.metrics, tabStopsReached: kbRes.tabStopsReached },
            violations: runViolations,
            screenshot: screenshotPath,
          });
        }
      }
    }

    if (args.states.length > 1) {
      const uniqueSigs = new Set(stateSignatures.values());
      report.summary.statesVerified = uniqueSigs.size;
      if (uniqueSigs.size < args.states.length) {
        report.staticViolations.push({
          check: 'state-coverage',
          severity: 'P0',
          detail: `Requested ${args.states.length} states (${args.states.join(', ')}) but only ${uniqueSigs.size} distinct rendered states observed`,
          selector: 'state-matrix',
        });
      }
    } else {
      report.summary.statesVerified = 1;
    }

    const allViolations = [
      ...report.staticViolations,
      ...report.runs.flatMap((r) => r.violations),
    ];
    report.summary.totalViolations = allViolations.length;
    report.summary.p0 = allViolations.filter((v) => v.severity === 'P0').length;
    report.summary.p1 = allViolations.filter((v) => v.severity === 'P1').length;
    report.summary.motionViolations = allViolations.filter((v) => v.group === 'motion').length;
    report.summary.probesPassed = report.probeResults.filter((p) => p.passed).length;
    const hasBlockingTokenP1 = args.strictTokens && allViolations.some((v) => v.severity === 'P1' && v.group !== 'motion');
    const hasBlockingMotion = args.strictMotion && report.summary.motionViolations > 0;
    report.summary.verdict = report.summary.p0 === 0 && !hasBlockingTokenP1 && !hasBlockingMotion ? 'PASS' : 'FAIL';
    report.summary.rung = (report.summary.verdict === 'PASS' && report.summary.probesPassed > 0) ? 5 : 4;

    if (args.out) {
      writeFileSync(join(resolve(args.out), 'ui-verify-report.json'), JSON.stringify(report, null, 2));
    }

    console.log(JSON.stringify(report, null, 2));
    process.exit(report.summary.verdict === 'PASS' ? 0 : 1);
  } finally {
    cdp?.close();
    try { chrome.kill('SIGKILL'); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
