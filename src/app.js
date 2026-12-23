import { CONCEPTS, MAX_PICKS } from "./concepts.js";
import {
  createGarden,
  pickConcept,
  returnConcept,
  bloomGarden,
  canBloom,
  observeFuture,
  nextBloom,
  universeCardText,
} from "./core.js";
import { ICONS } from "./icons.js";

const $ = (selector) => document.querySelector(selector);
const pad = (value) => String(value).padStart(2, "0");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const narrowQuery = window.matchMedia("(max-width: 1040px)");

const dom = {
  screenGrid: $("#screenGrid"),
  shelfCount: $("#shelfCount"),
  bloomZone: $("#bloomZone"),
  bloomSvg: $("#bloomSvg"),
  bloomSlots: $("#bloomSlots"),
  slotCount: $("#slotCount"),
  bloomHint: $("#bloomHint"),
  bloomBtn: $("#bloomBtn"),
  bloomBtnText: $("#bloomBtnText"),
  bloomBtnArrow: $("#bloomBtnArrow"),
  universeReveal: $("#universeReveal"),
  dragMote: $("#dragMote"),
  toast: $("#toast"),
  liveRegion: $("#liveRegion"),
  manualBtn: $("#manualBtn"),
  manualDialog: $("#manualDialog"),
  manualClose: $("#manualClose"),
  manualCloseBottom: $("#manualCloseBottom"),
};

let state = createGarden();
let isBlooming = false;
let bloomTimer = 0;
let toastTimer = 0;
let suppressClick = false;
let suppressTimer = 0;
let press = null;

const getConcept = (id) => CONCEPTS.find((concept) => concept.id === id);
const pickedConcepts = () => state.selectedIds.map(getConcept);

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showToast(message, duration = 2600) {
  dom.toast.textContent = message;
  dom.toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => dom.toast.classList.remove("is-visible"), duration);
}

function announce(message) {
  dom.liveRegion.textContent = message;
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

function seededRandom(seed) {
  let value = (seed >>> 0) || 1;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/*  屏幕长廊                                                           */
/* ------------------------------------------------------------------ */

function renderShelf() {
  const picked = new Set(state.selectedIds);
  const locked = state.phase !== "planting";
  const previousFocus = document.activeElement?.dataset?.screenId;

  dom.screenGrid.innerHTML = CONCEPTS.map((concept, index) => {
    const isPicked = picked.has(concept.id);
    const classes = ["glass-screen", isPicked && "is-picked", locked && "is-locked", isPicked && locked && "is-taken-away"].filter(Boolean).join(" ");
    const label = isPicked ? `把「${concept.name}」放回屏幕` : `从屏幕里取出「${concept.name}」`;
    const stateText = isPicked ? (locked ? "已取走 · 花已盛开" : "已取走 · 点此放回") : locked ? "这一幕已经散场" : "伸手取物";
    return `
      <button class="${classes}" type="button" data-screen-id="${concept.id}" style="--spark:${concept.color};--deep:${concept.deep}" aria-pressed="${isPicked}" aria-label="${esc(label)}" ${locked ? "disabled" : ""}>
        <span class="screen-window">
          <span class="screen-glare" aria-hidden="true"></span>
          <span class="screen-no">NO.${pad(index + 1)}</span>
          <span class="screen-cat">${esc(concept.category)}</span>
          <span class="screen-icon">${ICONS[concept.icon]}</span>
          <span class="screen-empty" aria-hidden="true"><i>✦</i><span>已取走</span></span>
          <span class="screen-state"><span>${stateText}</span><span class="screen-arrow" aria-hidden="true">${isPicked ? "↩" : "→"}</span></span>
        </span>
        <span class="screen-caption">
          <span class="screen-text"><strong class="screen-name">${esc(concept.name)}</strong><small class="screen-sub">${esc(isPicked && !locked ? "放回屏幕，重新取用" : concept.lawTitle)}</small></span>
          <span class="screen-glyph" aria-hidden="true">${concept.glyph}</span>
        </span>
      </button>`;
  }).join("");

  dom.shelfCount.textContent = String(state.selectedIds.length);
  if (previousFocus) {
    const nextButton = dom.screenGrid.querySelector(`[data-screen-id="${previousFocus}"]`);
    if (nextButton && !nextButton.disabled) nextButton.focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ */
/*  维度之花：花苞、盛开与花房                                          */
/* ------------------------------------------------------------------ */

function buildBloomSvg(picked, mode) {
  const open = mode === "animating" || mode === "bloomed";
  const hasPicked = picked.length > 0;
  const gradientColors = hasPicked ? picked.map((concept) => concept.color) : ["#8ee6b6"];
  const budStops =
    gradientColors
      .map((color, index) => `<stop offset="${Math.round((index / Math.max(1, gradientColors.length)) * 74)}%" stop-color="${color}"/>`)
      .join("") + `<stop offset="100%" stop-color="#ffe7a8"/>`;
  const petalDefs = hasPicked
    ? picked
        .map(
          (concept, index) => `
          <linearGradient id="petal-${index}" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stop-color="${concept.deep}"/>
            <stop offset=".48" stop-color="${concept.color}"/>
            <stop offset="1" stop-color="#fff3c4"/>
          </linearGradient>
          <linearGradient id="petal-inner-${index}" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stop-color="${concept.color}"/>
            <stop offset="1" stop-color="#fff6d8"/>
          </linearGradient>`,
        )
        .join("")
    : "";

  const stars = [
    [36, 42, 1.8, 0.65],
    [386, 52, 1.4, 0.55],
    [62, 121, 1.2, 0.4],
    [348, 146, 1.8, 0.5],
    [30, 244, 1.2, 0.45],
    [388, 286, 2, 0.55],
    [114, 58, 1, 0.45],
    [304, 34, 1.3, 0.5],
    [128, 350, 1.1, 0.35],
    [312, 366, 1.3, 0.45],
    [166, 28, 1.1, 0.5],
    [254, 14, 1.1, 0.4],
    [380, 212, 1, 0.35],
  ]
    .map(([x, y, r, opacity]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3d4" opacity="${opacity}"/>`)
    .join("");

  let flowerBody = "";
  if (!open) {
    const orbitMotes = picked
      .map((concept, index) => {
        const side = index % 2 === 0 ? -1 : 1;
        const x = 210 + side * (58 + index * 5);
        const y = 166 + index * 26;
        return `<circle cx="${x}" cy="${y}" r="${6.6 - index * 0.6}" fill="${concept.color}" stroke="#fff7dd" stroke-width="1.6"/>`;
      })
      .join("");
    flowerBody = `
      <g class="bloom-bud">
        <ellipse cx="210" cy="281" rx="54" ry="12" fill="#041411" opacity=".4"/>
        <path class="bud-leaf bud-leaf--left" d="M210 284C166 258 153 195 186 118C186 186 204 238 210 284Z" fill="url(#bloomBud)" stroke="#e7f0bd" stroke-opacity=".45" stroke-width="1.6"/>
        <path class="bud-leaf bud-leaf--right" d="M210 284C254 258 267 195 234 118C234 186 216 238 210 284Z" fill="url(#bloomBud)" stroke="#e7f0bd" stroke-opacity=".4" stroke-width="1.6"/>
        <path d="M210 280C182 244 182 176 210 104C238 176 238 244 210 280Z" fill="url(#bloomBud)" stroke="#fff0c6" stroke-opacity=".7" stroke-width="1.8"/>
        <path d="M210 118C202 172 204 230 210 276" fill="none" stroke="#fff7db" stroke-opacity=".55" stroke-width="1.8"/>
        <path d="M210 104l2.4 8.2 8.2 2.4-8.2 2.4-2.4 8.2-2.4-8.2-8.2-2.4 8.2-2.4Z" fill="#fff4c7"/>
        ${orbitMotes}
      </g>`;
  } else {
    const outer = [];
    const inner = [];
    picked.forEach((concept, conceptIndex) => {
      for (let j = 0; j < 3; j++) {
        const angle = conceptIndex * 40 + j * 120;
        const order = conceptIndex * 3 + j;
        outer.push(`
          <g class="petal-group" transform="translate(210 174) rotate(${angle})" style="--d:${(order * 0.052).toFixed(3)}s">
            <g class="petal-inner">
              <path d="M0 8C-48-16-59-90-10-158C-3-167 3-167 10-158C59-90 48-16 0 8Z" fill="url(#petal-${conceptIndex})" stroke="#fff4d7" stroke-opacity=".55" stroke-width="1.5"/>
              <path d="M0 4C-4-50 3-112 0-150M0-70C-19-89-26-112-26-129M0-70C19-89 26-112 26-129" fill="none" stroke="#fff8e4" stroke-opacity=".36" stroke-width="1.4"/>
              <circle cx="0" cy="-149" r="2.2" fill="#fff6d9" opacity=".8"/>
            </g>
          </g>`);
      }
    });
    for (let k = 0; k < 6; k++) {
      const conceptIndex = k % picked.length;
      const angle = 20 + k * 60;
      inner.push(`
        <g class="petal-group petal-group--inner" transform="translate(210 174) rotate(${angle})" style="--d:${(0.3 + k * 0.055).toFixed(3)}s">
          <g class="petal-inner">
            <path d="M0 4C-32-14-40-60-8-108C-2-116 2-116 8-108C40-60 32-14 0 4Z" fill="url(#petal-inner-${conceptIndex})" stroke="#fff4d7" stroke-opacity=".5" stroke-width="1.3"/>
            <path d="M0 0C-2-40 2-76 0-100" fill="none" stroke="#fffbea" stroke-opacity=".42" stroke-width="1.2"/>
          </g>
        </g>`);
    }
    flowerBody = `
      ${inner.join("")}
      ${outer.join("")}
      <g class="bloom-core" transform="translate(210 174)">
        <circle r="46" fill="#ffd88a" opacity=".24" filter="url(#bloomGlow)"/>
        <circle r="35" fill="url(#bloomOrb)" stroke="#fff6d9" stroke-opacity=".7" stroke-width="1.4"/>
        <circle r="26" fill="none" stroke="#fff8e1" stroke-opacity=".5" stroke-width="2" stroke-dasharray="1.5 5.5"/>
        <path d="M0-18C15-11 18 5 4 14C-10 21-22 8-14-3C-8-11 4-8 3 0" fill="none" stroke="#fffbe9" stroke-opacity=".85" stroke-width="2.1" stroke-linecap="round"/>
        <circle cx="8" cy="-14" r="2.2" fill="#fffbe9"/>
        <circle cx="-15" cy="9" r="1.4" fill="#fffbe9" opacity=".8"/>
        <circle r="42" fill="none" stroke="#fff4cf" stroke-opacity=".25" stroke-width="1"/>
      </g>`;
  }

  const motePositions = [
    [56, 102, 4.2],
    [362, 92, 3.4],
    [89, 252, 3],
    [346, 258, 3.8],
    [116, 46, 2.4],
    [308, 50, 2.8],
    [45, 176, 2.2],
    [378, 178, 2.5],
  ];
  const motes = motePositions
    .map(([x, y, r], index) => {
      const color = index % 4 === 3 || !hasPicked ? "#ffe4a3" : picked[index % picked.length].color;
      return `<circle class="bloom-mote" cx="${x}" cy="${y}" r="${r}" fill="${color}" style="--md:${index * 0.47}s" opacity="${open ? ".92" : ".65"}"/>`;
    })
    .join("");

  const label = open
    ? `一朵已经盛开的维度之花，花瓣映着${picked.map((concept) => `「${concept.name}」`).join("、")}的颜色。`
    : `一朵合拢的花苞，已经装入 ${picked.length} 缕概念。`;

  return `
    <defs>
      <radialGradient id="bloomAura" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ffb2d0" stop-opacity=".32"/>
        <stop offset=".55" stop-color="#9067ff" stop-opacity=".16"/>
        <stop offset="1" stop-color="#102a26" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bloomOrb" cx=".38" cy=".3" r=".78">
        <stop offset="0" stop-color="#fffbe6"/>
        <stop offset=".28" stop-color="#ffe18a"/>
        <stop offset=".6" stop-color="#ff8aa6"/>
        <stop offset="1" stop-color="#8b62f0"/>
      </radialGradient>
      <linearGradient id="bloomVase" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#3d9277" stop-opacity=".74"/>
        <stop offset=".55" stop-color="#145344" stop-opacity=".74"/>
        <stop offset="1" stop-color="#061d1a" stop-opacity=".82"/>
      </linearGradient>
      <linearGradient id="bloomBud" x1="0" y1="1" x2="0" y2="0">${budStops}</linearGradient>
      <filter id="bloomGlow" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="9"/>
      </filter>
      ${petalDefs}
    </defs>
    <circle cx="210" cy="176" r="158" fill="url(#bloomAura)"/>
    <g class="bloom-sky">
      ${stars}
      <path d="M74 72l2.8 8.2 8.2 2.8-8.2 2.8L74 94l-2.8-8.2L63 83l8.2-2.8Z" fill="#fff2cd" opacity=".75"/>
      <path d="M352 76l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#ffe4a3" opacity=".7"/>
    </g>
    <g class="bloom-orbits" fill="none" stroke="#fff4d6" stroke-opacity=".23" stroke-width="1.1">
      <ellipse cx="210" cy="174" rx="178" ry="66" transform="rotate(-22 210 174)" stroke-dasharray="2 7"/>
      <ellipse cx="210" cy="174" rx="148" ry="114" transform="rotate(28 210 174)" stroke-dasharray="3 9" opacity=".55"/>
    </g>
    <g class="bloom-stem" fill="none" stroke-linecap="round">
      <path d="M210 270C200 305 220 321 210 346" stroke="#79c898" stroke-width="4.8"/>
      <path d="M210 301C181 291 161 271 155 249C183 252 202 270 210 301Z" fill="#1c6b56" stroke="#85d2a3" stroke-width="1.6"/>
      <path d="M210 317C239 312 258 293 267 272C241 275 222 290 210 317Z" fill="#1c6b56" stroke="#85d2a3" stroke-width="1.6"/>
      <path d="M166 260c14 6 28 17 39 32M255 286c-13 6-27 17-39 27" stroke="#85d2a3" stroke-width="1.2" opacity=".55"/>
    </g>
    ${flowerBody}
    <g class="bloom-motes">${motes}</g>
    <g class="bloom-vase">
      <ellipse cx="210" cy="402" rx="70" ry="8" fill="#041411" opacity=".5"/>
      <path d="M155 344h110l-8 27c-5 22-17 31-47 31s-42-9-47-31Z" fill="url(#bloomVase)" stroke="#f7e6c3" stroke-opacity=".6" stroke-width="2"/>
      <ellipse cx="210" cy="344" rx="55" ry="10" fill="#173f37" stroke="#f7e6c3" stroke-opacity=".65" stroke-width="2"/>
      <path d="M178 361c-2 18 6 28 17 33" fill="none" stroke="#fff7e0" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>
    </g>`;
}

function renderBloom() {
  const picked = pickedConcepts();
  const count = picked.length;
  const locked = state.phase !== "planting";
  const mode = isBlooming ? "animating" : state.phase === "bloomed" ? "bloomed" : "planting";

  dom.slotCount.textContent = `${count} / ${MAX_PICKS}`;
  dom.bloomSvg.classList.toggle("is-bud", mode === "planting");
  dom.bloomSvg.classList.toggle("is-unfurling", mode === "animating");
  dom.bloomSvg.classList.toggle("is-bloomed", mode === "bloomed");
  dom.bloomSvg.classList.toggle("is-ready", count === MAX_PICKS && mode === "planting");
  dom.bloomSvg.innerHTML = buildBloomSvg(picked, mode);
  dom.bloomSvg.setAttribute(
    "aria-label",
    mode === "planting"
      ? count === MAX_PICKS
        ? "一朵合拢的花苞，三缕概念都到齐了，只等你让它盛开。"
        : `一朵合拢的花苞，已经装入 ${count} 缕概念，还差 ${MAX_PICKS - count} 缕。`
      : `一朵盛开的维度之花，花瓣映着${picked.map((concept) => `「${concept.name}」`).join("、")}的颜色。`,
  );

  const slotPlaceholders = ["等一缕光", "等一个新名字", "等最后一句"];
  dom.bloomSlots.innerHTML = Array.from({ length: MAX_PICKS }, (_, index) => {
    const concept = picked[index];
    if (!concept) {
      return `<div class="slot-chip slot-chip--empty"><span class="slot-dot">${pad(index + 1)}</span><span class="slot-name">${slotPlaceholders[index]}</span></div>`;
    }
    return `
      <button class="slot-chip slot-chip--filled" type="button" data-remove-id="${concept.id}" style="--spark:${concept.color}" aria-label="把「${esc(concept.name)}」放回屏幕" ${locked ? "disabled" : ""}>
        <span class="slot-dot"><span aria-hidden="true">${concept.glyph}</span></span>
        <span class="slot-name">${esc(concept.name)}</span>
        <span class="slot-remove" aria-hidden="true">×</span>
      </button>`;
  }).join("");

  let hint = "";
  if (mode === "planting") {
    if (count === 0) hint = "从屏幕里任取三样东西，投进这间花房。";
    else if (count === 1) hint = `花苞动了动。它记住了「${picked[0].name}」。`;
    else if (count === 2) hint = "还差最后一缕。花苞已经在发光了。";
    else hint = "三缕概念都到齐了。让它开吧。";
  } else if (mode === "animating") {
    hint = "正在盛开……别眨眼。";
  } else {
    hint = "花开了。下面掉出了一片新的宇宙。";
  }
  dom.bloomHint.textContent = hint;

  if (mode === "animating") {
    dom.bloomBtn.disabled = true;
    dom.bloomBtnText.textContent = "正在盛开……";
    dom.bloomBtnArrow.textContent = "✦";
  } else if (mode === "bloomed") {
    dom.bloomBtn.disabled = false;
    dom.bloomBtnText.textContent = "再看一眼这片宇宙";
    dom.bloomBtnArrow.textContent = "↓";
  } else {
    dom.bloomBtn.disabled = !canBloom(state);
    dom.bloomBtnText.textContent = count === MAX_PICKS ? "让维度之花盛开" : `再摘 ${MAX_PICKS - count} 样，花苞才会醒`;
    dom.bloomBtnArrow.textContent = "→";
  }
  dom.bloomBtn.classList.toggle("is-ready", mode === "planting" && canBloom(state));
  dom.bloomZone.classList.toggle("is-bloomed", mode === "bloomed");
  dom.bloomZone.classList.toggle("is-drag-over", false);
  dom.bloomZone.setAttribute("aria-busy", String(isBlooming));
}

function renderAll() {
  renderShelf();
  renderBloom();
  document.body.dataset.phase = state.phase;
}

/* ------------------------------------------------------------------ */
/*  宇宙切片与未来观测台                                                */
/* ------------------------------------------------------------------ */

function buildUniverseSeal(universe, chosen) {
  const orbitConfig = [
    { rotation: -22, rx: 116, ry: 44, planetRx: 104 },
    { rotation: 32, rx: 102, ry: 42, planetRx: 90 },
    { rotation: 78, rx: 86, ry: 62, planetRx: 73 },
  ];
  return `
    <svg class="universe-seal-svg" viewBox="0 0 300 250" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="sealHalo" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#ff9fc4" stop-opacity=".35"/>
          <stop offset=".55" stop-color="#8b67ff" stop-opacity=".17"/>
          <stop offset="1" stop-color="#0b2223" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="sealCore" cx=".38" cy=".32" r=".78">
          <stop offset="0" stop-color="#fffbe6"/>
          <stop offset=".35" stop-color="#ffda7f"/>
          <stop offset=".72" stop-color="#ff85a8"/>
          <stop offset="1" stop-color="#7b5ef0"/>
        </radialGradient>
      </defs>
      <circle cx="150" cy="122" r="118" fill="url(#sealHalo)"/>
      <g fill="#fff2cf">
        <circle cx="31" cy="47" r="1.6" opacity=".7"/>
        <circle cx="264" cy="35" r="2" opacity=".65"/>
        <circle cx="277" cy="180" r="1.5" opacity=".55"/>
        <circle cx="39" cy="196" r="1.8" opacity=".6"/>
        <path d="M256 92l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" opacity=".8"/>
        <path d="M54 108l1.6 5 5 1.6-5 1.6-1.6 5-1.6-5-5-1.6 5-1.6Z" opacity=".65"/>
      </g>
      ${chosen
        .map((concept, index) => {
          const orbit = orbitConfig[index];
          return `<g transform="rotate(${orbit.rotation} 150 122)">
            <ellipse cx="150" cy="122" rx="${orbit.rx}" ry="${orbit.ry}" fill="none" stroke="#fff3d4" stroke-opacity=".25" stroke-width="1.3" stroke-dasharray="3 7"/>
            <g transform="translate(${150 + orbit.planetRx} 122)">
              <circle r="14" fill="${concept.color}" stroke="#fff8e2" stroke-opacity=".85" stroke-width="1.7"/>
              <text x="0" y="4.6" text-anchor="middle" font-size="14" font-weight="700" fill="#14322e" stroke="none" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${concept.glyph}</text>
            </g>
          </g>`;
        })
        .join("")}
      <circle cx="150" cy="122" r="34" fill="#ffd88a" opacity=".24"/>
      <circle cx="150" cy="122" r="30" fill="url(#sealCore)" stroke="#fff2d2" stroke-opacity=".65" stroke-width="1.6"/>
      <path d="M150 100l4.4 13.6L168 118l-13.6 4.4L150 136l-4.4-13.6L132 118l13.6-4.4Z" fill="#fffbe8"/>
      <circle cx="150" cy="122" r="40" fill="none" stroke="#fff2d2" stroke-opacity=".28" stroke-width="1.1" stroke-dasharray="2 6"/>
    </svg>`;
}

function buildCloudDots(universe, chosen) {
  const random = seededRandom(universe.seed ^ 0x9e3779b9);
  return Array.from({ length: 26 }, (_, index) => {
    const x = 8 + random() * 84;
    const y = 8 + random() * 84;
    const size = 3 + random() * 7;
    const delay = random() * 4;
    const duration = 2.4 + random() * 3.2;
    const color = index % 5 === 4 ? "#ffe4a3" : chosen[index % chosen.length].color;
    return `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;background:${color};--d:${delay.toFixed(2)}s;--du:${duration.toFixed(2)}s"></i>`;
  }).join("");
}

function renderUniverse() {
  const universe = state.universe;
  if (!universe) return;
  const chosen = universe.conceptIds.map(getConcept);
  const observed = universe.prophecy !== null;
  const glyphs = universe.title.split("");

  dom.universeReveal.innerHTML = `
    <div class="universe-frame">
      <header class="universe-top">
        <span><i aria-hidden="true">✦</i> UNIVERSE SPECIMEN · 宇宙标本</span>
        <span>${esc(universe.id)} · 第 ${esc(universe.serial)} 号</span>
      </header>
      <div class="universe-main">
        <div class="universe-copy">
          <p class="universe-kicker">花心掉出来的新世界</p>
          <h2 class="universe-title" id="universeTitle" tabindex="-1">${esc(universe.title)}</h2>
          <p class="universe-epithet">${esc(universe.epithet)}</p>
          <p class="universe-source">由 ${chosen.map((concept) => `<span style="--spark:${concept.color}">「${esc(concept.name)}」</span>`).join(" ")} 共同授粉</p>
          <div class="universe-meta">
            <span>今夜第 ${state.bloomCount} 朵花</span>
            <span>${chosen.length} 条基本法</span>
            <span>${observed ? "未来已定档" : "未来未观测"}</span>
          </div>
        </div>
        <div class="universe-sigil">
          ${buildUniverseSeal(universe, chosen)}
        </div>
      </div>
      <div class="universe-laws-wrap">
        <div class="universe-laws-head"><span>THE THREE LAWS</span><h3>这个宇宙的三条基本法</h3></div>
        <ol class="universe-laws">
          ${chosen
            .map(
              (concept, index) => `
            <li style="--spark:${concept.color};--deep:${concept.deep}">
              <span class="law-no">${pad(index + 1)}</span>
              <div class="law-mark" aria-hidden="true">${concept.glyph}</div>
              <div class="law-copy">
                <span class="law-name">${esc(concept.name)}</span>
                <h4>${esc(concept.lawTitle)}</h4>
                <p>${esc(concept.law)}</p>
              </div>
            </li>`,
            )
            .join("")}
        </ol>
      </div>
      <div class="future-console ${observed ? "is-observed" : ""}">
        <div class="future-copy">
          <p class="future-kicker">THE FUTURE CONSOLE · 未来观测台</p>
          <h3>${observed ? "这条时间线，已经定档。" : "明天，仍是一团概率云。"}</h3>
          <p class="future-text" id="futureText" tabindex="-1">${
            observed
              ? `「${esc(universe.prophecy)}」`
              : "无数个明天正在同时发生、互相争论。你可以睁开全知之眼，把未来看成唯一的一句话——只有一次。"
          }</p>
          <button class="observe-btn" id="observeBtn" type="button" ${observed ? "disabled" : ""}>${
            observed ? "已观测 · 未来不再翻涌" : "睁开全知之眼"
          }</button>
          <p class="future-after">${
            observed
              ? "你得到了确定性，也失去了一片会争论的云。没关系，花房不会收利息。"
              : "观测之前，这里什么都可能发生。观测之后，只剩一句很确定的预言。"
          }</p>
        </div>
        <div class="probability-cloud ${observed ? "is-collapsed" : ""}" aria-hidden="true">
          ${
            observed
              ? `<div class="oracle-core"><span>${glyphs.map((glyph) => `<b>${glyph}</b>`).join("")}</span></div>`
              : buildCloudDots(universe, chosen)
          }
        </div>
      </div>
      <div class="universe-actions">
        <button class="again-btn" id="againBtn" type="button"><span>再种一朵，下一片宇宙</span><span aria-hidden="true">→</span></button>
        <button class="copy-btn" id="copyBtn" type="button">复制宇宙名片</button>
      </div>
      <p class="universe-foot">“把不可能取出来，再把可能的明天留给自己。” —— 维度花房，今夜第 ${state.bloomCount} 次盛开</p>
    </div>`;
}

/* ------------------------------------------------------------------ */
/*  行为                                                               */
/* ------------------------------------------------------------------ */

function requestPick(conceptId) {
  if (state.phase !== "planting") return;
  const concept = getConcept(conceptId);
  if (!concept) return;
  const { state: nextState, event } = pickConcept(state, conceptId);
  if (event.type === "picked") {
    state = nextState;
    renderAll();
    const count = state.selectedIds.length;
    if (count === MAX_PICKS) {
      showToast("三缕概念都到齐了。让它盛开吧。");
      announce(`已取出「${concept.name}」。花苞里有 ${count} / ${MAX_PICKS} 缕概念，可以让维度之花盛开了。`);
      if (narrowQuery.matches) {
        window.setTimeout(() => {
          if (state.phase === "planting") dom.bloomZone.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
        }, 260);
      }
    } else {
      showToast(`「${concept.name}」被摘下来了。还差 ${MAX_PICKS - count} 缕。`);
      announce(`已取出「${concept.name}」。花苞里有 ${count} / ${MAX_PICKS} 缕概念。`);
    }
  } else if (event.type === "full") {
    showToast("花苞只抱得动三缕概念。先让它们盛开，或者把一缕放回屏幕。");
    nudgeBloom();
  }
}

function requestReturn(conceptId) {
  if (state.phase !== "planting") return;
  const concept = getConcept(conceptId);
  const { state: nextState, event } = returnConcept(state, conceptId);
  if (event.type === "returned") {
    state = nextState;
    renderAll();
    const screen = dom.screenGrid.querySelector(`[data-screen-id="${conceptId}"]`);
    if (screen) screen.focus({ preventScroll: true });
    showToast(`「${concept.name}」被放回了屏幕。花苞里还剩 ${state.selectedIds.length} 缕。`);
    announce(`已把「${concept.name}」放回屏幕。`);
  }
}

function nudgeBloom() {
  dom.bloomZone.classList.remove("is-jiggling");
  void dom.bloomZone.offsetWidth;
  dom.bloomZone.classList.add("is-jiggling");
  window.setTimeout(() => dom.bloomZone.classList.remove("is-jiggling"), 500);
}

function scrollToUniverse() {
  dom.universeReveal.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

function requestBloom() {
  if (isBlooming) return;
  if (state.phase === "bloomed") {
    scrollToUniverse();
    return;
  }
  if (!canBloom(state)) {
    showToast(`还差 ${MAX_PICKS - state.selectedIds.length} 缕概念。花苞就会开。`);
    nudgeBloom();
    return;
  }
  const { state: nextState, event } = bloomGarden(state);
  if (event.type !== "bloomed") return;
  state = nextState;
  isBlooming = true;
  renderAll();
  announceBlooming();
  window.clearTimeout(bloomTimer);
  bloomTimer = window.setTimeout(
    () => {
      isBlooming = false;
      renderAll();
      renderUniverse();
      dom.universeReveal.hidden = false;
      dom.universeReveal.classList.remove("is-entering");
      void dom.universeReveal.offsetWidth;
      dom.universeReveal.classList.add("is-entering");
      window.setTimeout(() => dom.universeReveal.classList.remove("is-entering"), 800);
      dom.universeReveal.querySelector("#universeTitle")?.focus({ preventScroll: true });
      announce(`维度之花盛开了。新宇宙《${state.universe.title}》诞生：${state.universe.epithet}`);
      scrollToUniverse();
    },
    reduceMotion.matches ? 120 : 1600,
  );
}

function announceBlooming() {
  announce("花苞开始舒展，维度之花正在盛开。");
  showToast("花苞开始舒展了……别眨眼。", 1800);
}

function handleObserve() {
  if (!state.universe) return;
  const { state: nextState, event } = observeFuture(state);
  if (event.type === "observed") {
    state = nextState;
    renderUniverse();
    dom.universeReveal.querySelector("#futureText")?.focus({ preventScroll: true });
    announce(`全知之眼睁开。未来坍缩为一句话：${event.prophecy}`);
    showToast("未来坍缩成了一句话。");
  } else if (event.type === "already-observed") {
    showToast("已经看过了：这条时间线不会再翻涌。");
  }
}

function handleAgain() {
  if (state.phase !== "bloomed" || isBlooming) return;
  state = nextBloom(state);
  dom.universeReveal.hidden = true;
  dom.universeReveal.classList.remove("is-entering");
  dom.universeReveal.innerHTML = "";
  renderAll();
  const firstScreen = dom.screenGrid.querySelector("button[data-screen-id]");
  if (firstScreen) firstScreen.focus({ preventScroll: true });
  showToast("新的花苞醒了。今晚还能再种一朵。");
  announce("新的花苞醒了。花房已经准备迎接下一片宇宙。");
  document.getElementById("atelier")?.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

async function handleCopy(button) {
  if (!state.universe) return;
  const ok = await copyText(universeCardText(state.universe));
  if (ok) {
    showToast("宇宙名片已复制，去给朋友看看你的新世界。");
    announce("宇宙名片已经复制到剪贴板。");
    if (button) {
      const original = button.textContent;
      button.textContent = "已复制 ✓";
      window.setTimeout(() => {
        if (button.isConnected) button.textContent = original;
      }, 1700);
    }
  } else {
    showToast("复制没有成功，可以直接截图保存这张宇宙名片。");
  }
}

/* ------------------------------------------------------------------ */
/*  把屏幕里的东西拖进花房（鼠标/触控笔）；点击与触屏轻点作为等价入口       */
/* ------------------------------------------------------------------ */

function moveDrag(event) {
  if (!press?.dragging) return;
  dom.dragMote.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) rotate(-4deg)`;
  const under = document.elementFromPoint(event.clientX, event.clientY);
  dom.bloomZone.classList.toggle("is-drag-over", Boolean(under?.closest("#bloomZone")));
}

function stopDragVisuals() {
  dom.dragMote.classList.remove("is-visible");
  dom.bloomZone.classList.remove("is-drag-over");
  document.body.classList.remove("is-dragging");
}

function cancelDrag() {
  if (press?.dragging) stopDragVisuals();
  press = null;
}

function onPointerDown(event) {
  if (event.pointerType === "touch" || event.button !== 0) return;
  const button = event.target.closest("button[data-screen-id]");
  if (!button || state.phase !== "planting" || button.disabled) return;
  const id = button.dataset.screenId;
  if (state.selectedIds.includes(id)) return;
  press = { pointerId: event.pointerId, id, button, startX: event.clientX, startY: event.clientY, dragging: false };
}

function onPointerMove(event) {
  if (!press || event.pointerId !== press.pointerId) return;
  const distance = Math.hypot(event.clientX - press.startX, event.clientY - press.startY);
  if (!press.dragging && distance > 8) {
    const concept = getConcept(press.id);
    if (!concept || state.phase !== "planting" || state.selectedIds.includes(press.id)) {
      press = null;
      return;
    }
    press.dragging = true;
    dom.dragMote.innerHTML = `<div class="drag-mote-disc">${ICONS[concept.icon]}</div><span>${esc(concept.name)}</span>`;
    dom.dragMote.style.setProperty("--spark", concept.color);
    dom.dragMote.style.setProperty("--deep", concept.deep);
    dom.dragMote.classList.add("is-visible");
    document.body.classList.add("is-dragging");
  }
  if (press.dragging) {
    event.preventDefault();
    moveDrag(event);
  }
}

function onPointerUp(event) {
  if (!press || event.pointerId !== press.pointerId) return;
  const finished = press;
  press = null;
  if (!finished.dragging) return;
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const overBloom = Boolean(under?.closest("#bloomZone"));
  stopDragVisuals();
  suppressClick = true;
  window.clearTimeout(suppressTimer);
  suppressTimer = window.setTimeout(() => {
    suppressClick = false;
  }, 0);
  if (overBloom) {
    requestPick(finished.id);
  } else if (state.selectedIds.length >= MAX_PICKS) {
    showToast("花苞已经满了。先把一缕概念放回屏幕吧。");
  } else {
    showToast("松手太早了。把概念拖进花苞里才算签收。");
  }
}

/* ------------------------------------------------------------------ */
/*  事件与启动                                                         */
/* ------------------------------------------------------------------ */

function bindEvents() {
  dom.screenGrid.addEventListener("pointerdown", onPointerDown);
  dom.screenGrid.addEventListener("dragstart", (event) => event.preventDefault());
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", cancelDrag);
  window.addEventListener("blur", cancelDrag);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && press) cancelDrag();
  });

  dom.screenGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-screen-id]");
    if (!button) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (state.phase !== "planting") return;
    const conceptId = button.dataset.screenId;
    if (state.selectedIds.includes(conceptId)) requestReturn(conceptId);
    else requestPick(conceptId);
  });

  dom.bloomSlots.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove-id]");
    if (!button || button.disabled) return;
    requestReturn(button.dataset.removeId);
  });

  dom.bloomBtn.addEventListener("click", requestBloom);

  dom.universeReveal.addEventListener("click", (event) => {
    if (event.target.closest("#observeBtn")) handleObserve();
    else if (event.target.closest("#againBtn")) handleAgain();
    else if (event.target.closest("#copyBtn")) handleCopy(event.target.closest("#copyBtn"));
  });

  dom.manualBtn.addEventListener("click", () => dom.manualDialog.showModal());
  dom.manualClose.addEventListener("click", () => dom.manualDialog.close());
  dom.manualCloseBottom.addEventListener("click", () => dom.manualDialog.close());
  dom.manualDialog.addEventListener("click", (event) => {
    if (event.target === dom.manualDialog) dom.manualDialog.close();
  });
}

bindEvents();
renderAll();
