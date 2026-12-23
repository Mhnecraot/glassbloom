/**
 * 维度花房的纯状态机。不碰 DOM，不依赖时间或随机数：
 * 同一组三缕概念，无论摘取顺序如何，都会长出同一朵宇宙。
 */
import { CONCEPTS, EPITHETS, PROPHECIES, MAX_PICKS } from "./concepts.js";

/** FNV-1a 32-bit：把小而稳定的字符串变成为这朵花独有的星图编号。 */
function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createGarden() {
  return {
    phase: "planting",
    selectedIds: [],
    universe: null,
    bloomCount: 0,
    history: [],
  };
}

export function canBloom(state) {
  return state.phase === "planting" && state.selectedIds.length === MAX_PICKS;
}

/** 按「三、二、一」把三缕概念变成一片新宇宙的样子。 */
export function buildUniverse(ids, concepts = CONCEPTS) {
  if (!Array.isArray(ids) || ids.length !== MAX_PICKS) {
    throw new Error(`buildUniverse 需要恰好 ${MAX_PICKS} 个概念 ID`);
  }
  if (new Set(ids).size !== MAX_PICKS) throw new Error("三缕概念必须互不相同");
  const chosen = concepts.filter((concept) => ids.includes(concept.id));
  if (chosen.length !== MAX_PICKS) throw new Error("存在未知的概念 ID");

  const conceptIds = chosen.map((concept) => concept.id);
  const seed = hashSeed(`${conceptIds.join("|")}::玻璃花房`);
  return {
    id: `GB-${seed.toString(16).toUpperCase().padStart(8, "0").slice(0, 6)}`,
    serial: String(1000 + (seed % 9000)),
    seed,
    title: chosen.map((concept) => concept.glyph).join(""),
    conceptIds,
    epithet: EPITHETS[seed % EPITHETS.length],
    prophecy: null,
  };
}

/** 取物。返回新状态与一个事件，绝不修改传入的 state。 */
export function pickConcept(state, conceptId, concepts = CONCEPTS) {
  const concept = concepts.find((item) => item.id === conceptId);
  if (!concept) return { state, event: { type: "unknown", conceptId } };
  if (state.phase !== "planting") return { state, event: { type: "closed" } };
  if (state.selectedIds.includes(conceptId)) return { state, event: { type: "duplicate", conceptId } };
  if (state.selectedIds.length >= MAX_PICKS) return { state, event: { type: "full", reason: "花苞只抱得动三缕概念" } };
  return {
    state: { ...state, selectedIds: [...state.selectedIds, conceptId] },
    event: { type: "picked", conceptId },
  };
}

/** 把一缕概念放回空屏幕。 */
export function returnConcept(state, conceptId) {
  if (state.phase !== "planting") return { state, event: { type: "closed" } };
  if (!state.selectedIds.includes(conceptId)) return { state, event: { type: "not-selected", conceptId } };
  return {
    state: { ...state, selectedIds: state.selectedIds.filter((id) => id !== conceptId) },
    event: { type: "returned", conceptId },
  };
}

/** 促使花苞开放：生成宇宙、记入花房簿。 */
export function bloomGarden(state, concepts = CONCEPTS) {
  if (state.phase !== "planting") return { state, event: { type: "closed" } };
  if (state.selectedIds.length !== MAX_PICKS) {
    return {
      state,
      event: { type: "not-ready", missing: MAX_PICKS - state.selectedIds.length },
    };
  }
  const universe = buildUniverse(state.selectedIds, concepts);
  return {
    state: {
      ...state,
      phase: "bloomed",
      universe,
      bloomCount: state.bloomCount + 1,
      history: [...state.history, universe],
    },
    event: { type: "bloomed", universe },
  };
}

/** 睁开全知之眼。未来只坍缩一次，之后就只能接受它是唯一的。 */
export function observeFuture(state, prophecies = PROPHECIES) {
  if (state.phase !== "bloomed" || !state.universe) return { state, event: { type: "inactive" } };
  if (state.universe.prophecy !== null) return { state, event: { type: "already-observed" } };
  const prophecy = prophecies[((state.universe.seed >>> 7) % prophecies.length + prophecies.length) % prophecies.length];
  const universe = { ...state.universe, prophecy };
  return {
    state: {
      ...state,
      universe,
      history: state.history.map((entry) => (entry.id === universe.id ? universe : entry)),
    },
    event: { type: "observed", prophecy },
  };
}

/** 收下这一朵，再要一朵新的花苞。只允许在世界已经盛开后翻页。 */
export function nextBloom(state) {
  if (state.phase !== "bloomed") return state;
  return { ...state, phase: "planting", selectedIds: [], universe: null };
}

/** 可复制的宇宙名片纯文本。 */
export function universeCardText(universe, concepts = CONCEPTS) {
  if (!universe) return "";
  const chosen = concepts.filter((concept) => universe.conceptIds.includes(concept.id));
  const lines = [
    "维度花房 · GLASSBLOOM 宇宙名片",
    `《${universe.title}》 · 星图编号 ${universe.id} · 第 ${universe.serial} 号`,
    universe.epithet,
    `授粉概念：${chosen.map((concept) => `「${concept.name}」`).join(" ")}`,
    "",
    "这个宇宙的三条基本法：",
    ...chosen.map((concept, index) => `${index + 1}. ${concept.lawTitle} —— ${concept.law}`),
    "",
    universe.prophecy
      ? `未来观测：${universe.prophecy}（已坍缩）`
      : "未来观测：仍是一团概率云（尚未观测）",
    "",
    "把手伸进屏幕，取一点不可能。· https://mhnecraot.github.io/glassbloom/",
  ];
  return lines.join("\n");
}
