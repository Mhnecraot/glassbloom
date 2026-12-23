import test from "node:test";
import assert from "node:assert/strict";

import { CONCEPTS, EPITHETS, PROPHECIES, MAX_PICKS } from "../src/concepts.js";
import { ICONS } from "../src/icons.js";
import {
  createGarden,
  canBloom,
  buildUniverse,
  pickConcept,
  returnConcept,
  bloomGarden,
  observeFuture,
  nextBloom,
  universeCardText,
} from "../src/core.js";

const IDS = CONCEPTS.map((concept) => concept.id);
const firstThree = ["light", "forest", "goodnight"];

test("the glass shelf holds twelve complete, original concept cards", () => {
  assert.equal(CONCEPTS.length, 12);
  assert.equal(MAX_PICKS, 3);
  assert.equal(new Set(CONCEPTS.map((concept) => concept.id)).size, 12);
  assert.equal(new Set(CONCEPTS.map((concept) => concept.glyph)).size, 12);
  assert.equal(new Set(CONCEPTS.map((concept) => concept.name)).size, 12);
  for (const concept of CONCEPTS) {
    for (const field of ["name", "glyph", "category", "lawTitle", "law", "color", "deep"]) {
      assert.ok(typeof concept[field] === "string" && concept[field].length > 0, `${concept.id}.${field}`);
    }
    assert.match(concept.color, /^#[0-9a-f]{6}$/i);
    assert.match(concept.deep, /^#[0-9a-f]{6}$/i);
    assert.notEqual(concept.color, concept.deep);
    assert.equal(concept.glyph.length, 1);
    assert.ok(concept.name.length <= 8, `${concept.name} should fit a shelf caption`);
    assert.ok(concept.lawTitle.length >= 8 && concept.lawTitle.length <= 14);
    assert.ok(concept.law.length > 30);
    assert.ok(ICONS[concept.icon], `${concept.id} has its own hand-drawn icon`);
    assert.match(ICONS[concept.icon], /^<svg viewBox="0 0 120 120"/);
  }
  assert.equal(Object.keys(ICONS).length, 12);
  assert.ok(EPITHETS.length >= 8 && new Set(EPITHETS).size === EPITHETS.length);
  assert.ok(PROPHECIES.length >= 8 && new Set(PROPHECIES).size === PROPHECIES.length);
  assert.ok(EPITHETS.every((line) => line.endsWith("。")));
  assert.ok(PROPHECIES.every((line) => /[。？！]$/.test(line)));
  // The cast spans cosmic ideas and ordinary tenderness, not only one mood.
  assert.ok(IDS.includes("goodnight"));
  assert.ok(IDS.includes("ember"));
  assert.ok(IDS.includes("mirror"));
});

test("a new garden starts empty, with a closed bud and no history", () => {
  const state = createGarden();
  assert.deepEqual(state, {
    phase: "planting",
    selectedIds: [],
    universe: null,
    bloomCount: 0,
    history: [],
  });
  assert.equal(canBloom(state), false);
});

test("picking a concept returns a new state and never mutates the old one", () => {
  const state = createGarden();
  const snapshot = JSON.stringify(state);
  const { state: next, event } = pickConcept(state, "light");
  assert.equal(JSON.stringify(state), snapshot);
  assert.equal(event.type, "picked");
  assert.equal(event.conceptId, "light");
  assert.deepEqual(state.selectedIds, []);
  assert.deepEqual(next.selectedIds, ["light"]);
  assert.notEqual(next, state);
  assert.equal(canBloom(next), false);
});

test("the bud can only hold three concepts; duplicates, unknown ids, and a fourth are refused", () => {
  let state = createGarden();
  for (const id of firstThree) state = pickConcept(state, id).state;
  assert.deepEqual(state.selectedIds, firstThree);
  assert.equal(canBloom(state), true);

  const before = state;
  const duplicate = pickConcept(state, "light");
  assert.equal(duplicate.event.type, "duplicate");
  assert.equal(duplicate.state, before);
  const full = pickConcept(state, "door");
  assert.equal(full.event.type, "full");
  assert.equal(full.state, before);
  const unknown = pickConcept(state, "nonexistent");
  assert.equal(unknown.event.type, "unknown");
  assert.equal(unknown.state, before);
  assert.deepEqual(state.selectedIds, firstThree);
});

test("a concept can be put back before bloom, keeping the relative order of the rest", () => {
  let state = createGarden();
  for (const id of firstThree) state = pickConcept(state, id).state;
  const snapshot = JSON.stringify(state);
  const { state: next, event } = returnConcept(state, "forest");
  assert.equal(event.type, "returned");
  assert.equal(JSON.stringify(state), snapshot);
  assert.deepEqual(next.selectedIds, ["light", "goodnight"]);
  assert.equal(canBloom(next), false);
  const missing = returnConcept(next, "forest");
  assert.equal(missing.event.type, "not-selected");
  assert.equal(missing.state, next);
  // A returned screen can be extracted again, in any order.
  assert.deepEqual(pickConcept(next, "forest").state.selectedIds, ["light", "goodnight", "forest"]);
});

test("buildUniverse validates its inputs", () => {
  assert.throws(() => buildUniverse(["light", "forest"]));
  assert.throws(() => buildUniverse(["light", "forest", "light"]));
  assert.throws(() => buildUniverse(["light", "forest", "unknown"]));
  assert.throws(() => buildUniverse("not an array"));
});

test("three concepts build a deterministic universe whose title is independent of pick order", () => {
  const a = buildUniverse(["light", "forest", "goodnight"]);
  const b = buildUniverse(["goodnight", "light", "forest"]);
  assert.deepEqual(a, b);
  assert.equal(a.title, "曦森安");
  assert.deepEqual(a.conceptIds, ["light", "forest", "goodnight"]);
  assert.match(a.id, /^GB-[0-9A-F]{6}$/);
  assert.match(a.serial, /^\d{4}$/);
  assert.ok(Number.isInteger(a.seed) && a.seed >= 0);
  assert.equal(a.epithet, EPITHETS[a.seed % EPITHETS.length]);
  assert.equal(a.prophecy, null, "the future stays unobserved until the player looks");
  assert.deepEqual(Object.keys(a).sort(), ["conceptIds", "epithet", "id", "prophecy", "seed", "serial", "title"].sort());
});

test("all 220 combinations make distinct, ordered three-glyph universes", () => {
  const titles = new Set();
  const ids = new Set();
  let count = 0;
  for (let i = 0; i < CONCEPTS.length; i++) {
    for (let j = i + 1; j < CONCEPTS.length; j++) {
      for (let k = j + 1; k < CONCEPTS.length; k++) {
        const selected = [CONCEPTS[i].id, CONCEPTS[k].id, CONCEPTS[j].id];
        const universe = buildUniverse(selected);
        assert.equal(universe.title, CONCEPTS[i].glyph + CONCEPTS[j].glyph + CONCEPTS[k].glyph);
        assert.deepEqual(universe.conceptIds, [CONCEPTS[i].id, CONCEPTS[j].id, CONCEPTS[k].id]);
        assert.match(universe.serial, /^\d{4}$/);
        assert.ok(EPITHETS.includes(universe.epithet));
        titles.add(universe.title);
        ids.add(universe.id);
        count++;
      }
    }
  }
  assert.equal(count, 220);
  assert.equal(titles.size, 220);
  assert.equal(ids.size, 220, "six-hex-digit star map ids should not collide across all blooms");
});

test("blooming requires exactly three concepts and records the bloom in history", () => {
  let state = createGarden();
  const early = bloomGarden(state);
  assert.equal(early.event.type, "not-ready");
  assert.equal(early.event.missing, 3);
  assert.equal(early.state, state);
  state = pickConcept(state, "light").state;
  state = pickConcept(state, "forest").state;
  const two = bloomGarden(state);
  assert.equal(two.event.type, "not-ready");
  assert.equal(two.event.missing, 1);
  assert.equal(two.state, state);

  state = pickConcept(state, "goodnight").state;
  const snapshot = JSON.stringify(state);
  const { state: bloomed, event } = bloomGarden(state);
  assert.equal(JSON.stringify(state), snapshot, "bloomGarden must not mutate the input");
  assert.equal(event.type, "bloomed");
  assert.equal(bloomed.phase, "bloomed");
  assert.equal(bloomed.bloomCount, 1);
  assert.equal(bloomed.history.length, 1);
  assert.deepEqual(bloomed.history[0], bloomed.universe);
  assert.deepEqual(bloomed.universe, event.universe);
  assert.equal(bloomed.universe.title, "曦森安");
  assert.equal(bloomGarden(bloomed).event.type, "closed");
  assert.equal(pickConcept(bloomed, "door").event.type, "closed");
  assert.equal(returnConcept(bloomed, "light").event.type, "closed");
});

test("observing the future is a one-time, deterministic collapse that also updates history", () => {
  let state = createGarden();
  for (const id of firstThree) state = pickConcept(state, id).state;
  const early = observeFuture(state);
  assert.equal(early.event.type, "inactive");
  assert.equal(early.state, state);
  state = bloomGarden(state).state;
  const snapshot = JSON.stringify(state);
  const first = observeFuture(state);
  assert.equal(first.event.type, "observed");
  assert.equal(typeof first.event.prophecy, "string");
  assert.ok(first.event.prophecy.length > 15 && first.event.prophecy.endsWith("。"));
  assert.ok(PROPHECIES.includes(first.event.prophecy));
  assert.equal(first.state.universe.prophecy, first.event.prophecy);
  assert.equal(first.state.history[0].prophecy, first.event.prophecy);
  assert.equal(first.state.phase, "bloomed");
  assert.equal(JSON.stringify(state), snapshot, "observing must not modify the unobserved state");
  const second = observeFuture(first.state);
  assert.equal(second.event.type, "already-observed");
  assert.equal(second.state, first.state);
  // Another universe considers a different probability cloud.
  assert.deepEqual(first.state.universe, observeFuture(state).state.universe);
  assert.equal(observeFuture(nextBloom(first.state)).event.type, "inactive");
});

test("nextBloom opens a fresh bud while the night keeps its history", () => {
  let state = createGarden();
  assert.equal(nextBloom(state), state, "cannot turn the page before a bloom");
  for (const id of firstThree) state = pickConcept(state, id).state;
  state = bloomGarden(state).state;
  const pageTwo = nextBloom(state);
  assert.equal(pageTwo.phase, "planting");
  assert.deepEqual(pageTwo.selectedIds, []);
  assert.equal(pageTwo.universe, null);
  assert.equal(pageTwo.bloomCount, 1);
  assert.equal(pageTwo.history.length, 1);
  assert.equal(pageTwo.history[0].title, "曦森安");
  assert.notEqual(pageTwo, state);

  // A different selection grows a different universe and appends to history.
  let fresh = pageTwo;
  for (const id of ["metal", "door", "river"]) fresh = pickConcept(fresh, id).state;
  state = fresh;
  state = bloomGarden(state).state;
  state = observeFuture(state).state;
  assert.equal(state.bloomCount, 2);
  assert.equal(state.history.length, 2);
  assert.equal(state.universe.title, "醒愿溯");
  assert.equal(state.history[0].prophecy, null);
  assert.equal(state.history[1].prophecy, state.universe.prophecy);
});

test("the shareable universe card carries its name, laws, and observation state", () => {
  let state = createGarden();
  for (const id of firstThree) state = pickConcept(state, id).state;
  state = bloomGarden(state).state;
  let card = universeCardText(state.universe);
  assert.match(card, /维度花房 · GLASSBLOOM 宇宙名片/);
  assert.match(card, /《曦森安》 · 星图编号 GB-[0-9A-F]{6} · 第 \d{4} 号/);
  assert.ok(card.includes(state.universe.epithet));
  assert.ok(card.includes("「无源之光」"));
  for (const concept of CONCEPTS.filter((item) => firstThree.includes(item.id))) {
    assert.ok(card.includes(`「${concept.name}」`), `${concept.name} is named`);
    assert.ok(card.includes(concept.law), `${concept.name} law is included`);
  }
  for (const concept of CONCEPTS.filter((item) => !firstThree.includes(item.id))) {
    assert.ok(!card.includes(concept.law), `${concept.name} should not leak into the card`);
  }
  assert.match(card, /未来观测：仍是一团概率云（尚未观测）/);
  assert.match(card, /mhnecraot\.github\.io\/glassbloom/);
  assert.equal(universeCardText(null), "");

  const observed = observeFuture(state).state;
  card = universeCardText(observed.universe);
  assert.ok(card.includes(observed.universe.prophecy));
  assert.match(card, /（已坍缩）/);
  assert.doesNotMatch(card, /尚未观测/);
});

test("the catalog offers a mix of gentle and dangerous concepts for repeat blooms", () => {
  // "Dangerous" here means story-level dimension or causality toys, not anything real.
  assert.equal(CONCEPTS.find((concept) => concept.id === "ember").lawTitle, "被压成画的太阳仍有余温");
  assert.match(CONCEPTS.find((concept) => concept.id === "dew").law, /没有谁必须回应/);
  assert.match(CONCEPTS.find((concept) => concept.id === "mirror").law, /白光/);
  assert.match(CONCEPTS.find((concept) => concept.id === "river").law, /只倒映发生过的事/);
});
