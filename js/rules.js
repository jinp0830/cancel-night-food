(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.NightFoodRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const ROUND_SECONDS = 30;
  const ROUND_MS = ROUND_SECONDS * 1000;
  const HEALTHY_CHANCE = 1 / 6;
  const SPAWN_START_MS = 900;
  const SPAWN_END_MS = 500;
  const FALL_MIN_MS = 2500;
  const FALL_MAX_MS = 4000;

  const FOODS = {
    milkTea: { id: "milkTea", name: "奶茶", kind: "snack", kcal: 350 },
    friedChicken: { id: "friedChicken", name: "炸鸡", kind: "snack", kcal: 450 },
    chips: { id: "chips", name: "薯片", kind: "snack", kcal: 280 },
    cake: { id: "cake", name: "蛋糕", kind: "snack", kcal: 320 },
    chickenBreast: { id: "chickenBreast", name: "鸡胸", kind: "healthy", kcal: 0 },
    egg: { id: "egg", name: "鸡蛋", kind: "healthy", kcal: 0 },
    water: { id: "water", name: "水", kind: "healthy", kcal: 0 },
  };

  const SNACK_IDS = ["milkTea", "friedChicken", "chips", "cake"];
  const HEALTHY_IDS = ["chickenBreast", "egg", "water"];

  function createRound() {
    return {
      remainingMs: ROUND_MS,
      kcal: 0,
      combo: 0,
      maxCombo: 0,
    };
  }

  function scoreForHit(comboAfterHit, baseKcal) {
    if (comboAfterHit > 0 && comboAfterHit % 5 === 0) {
      return Math.floor(baseKcal * 1.5);
    }
    return baseKcal;
  }

  function tapSnack(round, foodId) {
    const food = FOODS[foodId];
    if (!food || food.kind !== "snack") {
      throw new Error("tapSnack expects a night snack id");
    }
    round.combo += 1;
    if (round.combo > round.maxCombo) {
      round.maxCombo = round.combo;
    }
    const multiplied = round.combo % 5 === 0;
    const gained = scoreForHit(round.combo, food.kcal);
    round.kcal += gained;
    return { gained, multiplied, combo: round.combo, kcal: round.kcal };
  }

  function breakCombo(round) {
    const comboBroken = round.combo > 0;
    round.combo = 0;
    return { gained: 0, multiplied: false, comboBroken, combo: 0, kcal: round.kcal };
  }

  function tapHealthy(round, foodId) {
    const food = FOODS[foodId];
    if (!food || food.kind !== "healthy") {
      throw new Error("tapHealthy expects a healthy food id");
    }
    return breakCombo(round);
  }

  function missSnack(round) {
    return breakCombo(round);
  }

  function missHealthy(round) {
    return { gained: 0, multiplied: false, comboBroken: false, combo: round.combo, kcal: round.kcal };
  }

  function titleForKcal(kcal) {
    if (kcal >= 13000) return "深夜健身房馆长";
    if (kcal >= 10000) return "夜宵守门员";
    if (kcal >= 6000) return "夜宵劝退员";
    return "路过的夜宵";
  }

  function nextTitlePrompt(kcal) {
    if (kcal >= 13000) return "已经是最高称号，再来一局守住它";
    if (kcal >= 10000) return "再来一局，冲「深夜健身房馆长」";
    if (kcal >= 6000) return "再来一局，冲「夜宵守门员」";
    return "再来一局，冲「夜宵劝退员」";
  }

  function visualDiameter(width) {
    if (width <= 360) return 80;
    if (width >= 390) return 92;
    return Math.round(80 + ((width - 360) / 30) * 12);
  }

  function targetSnackCount(elapsedMs) {
    if (elapsedMs < 4000) return 4;
    if (elapsedMs < 18000) return 6;
    return 6;
  }

  function spawnIntervalMs(elapsedMs) {
    const t = Math.max(0, Math.min(1, elapsedMs / ROUND_MS));
    return Math.round(SPAWN_START_MS + (SPAWN_END_MS - SPAWN_START_MS) * t);
  }

  function fallDurationMs(unitRandom) {
    const t = Math.max(0, Math.min(1, unitRandom));
    return Math.round(FALL_MIN_MS + (FALL_MAX_MS - FALL_MIN_MS) * t);
  }

  function pickKind(unitRandom, healthyOnScreen) {
    if (!healthyOnScreen && unitRandom < HEALTHY_CHANCE) {
      return "healthy";
    }
    return "snack";
  }

  function hasVisibleHealthy(items) {
    return (items || []).some(function (item) {
      return item && item.kind === "healthy";
    });
  }

  function pickFoodId(kind, unitRandom) {
    const ids = kind === "healthy" ? HEALTHY_IDS : SNACK_IDS;
    const index = Math.min(ids.length - 1, Math.floor(unitRandom * ids.length));
    return ids[index];
  }

  return {
    ROUND_SECONDS,
    ROUND_MS,
    HEALTHY_CHANCE,
    FOODS,
    SNACK_IDS,
    HEALTHY_IDS,
    createRound,
    scoreForHit,
    tapSnack,
    tapHealthy,
    missSnack,
    missHealthy,
    titleForKcal,
    nextTitlePrompt,
    visualDiameter,
    targetSnackCount,
    spawnIntervalMs,
    fallDurationMs,
    pickKind,
    pickFoodId,
    hasVisibleHealthy,
  };
});
