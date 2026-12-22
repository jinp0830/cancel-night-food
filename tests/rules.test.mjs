import { createRequire } from "node:module";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);

function loadRules() {
  return require("../js/rules.js");
}

describe("scoring and combo", () => {
  it("awards the listed kcal for each night snack and raises combo by 1", () => {
    const rules = loadRules();
    const snacks = [
      ["milkTea", 350],
      ["friedChicken", 450],
      ["chips", 280],
      ["cake", 320],
    ];

    for (const [id, kcal] of snacks) {
      const round = rules.createRound();
      const hit = rules.tapSnack(round, id);
      assert.equal(hit.gained, kcal);
      assert.equal(hit.multiplied, false);
      assert.equal(round.kcal, kcal);
      assert.equal(round.combo, 1);
      assert.equal(round.maxCombo, 1);
    }
  });

  it("multiplies the hit that brings combo to 5 by 1.5 and floors the result", () => {
    const rules = loadRules();
    const round = rules.createRound();

    for (let i = 0; i < 4; i += 1) {
      rules.tapSnack(round, "milkTea");
    }
    assert.equal(round.combo, 4);
    assert.equal(round.kcal, 1400);

    const fifth = rules.tapSnack(round, "milkTea");
    assert.equal(fifth.multiplied, true);
    assert.equal(fifth.gained, Math.floor(350 * 1.5));
    assert.equal(fifth.gained, 525);
    assert.equal(round.combo, 5);
    assert.equal(round.kcal, 1925);
    assert.equal(round.maxCombo, 5);
  });

  it("applies the 1.5 multiplier again at combo 10 and 15", () => {
    const rules = loadRules();
    const round = rules.createRound();

    for (let i = 0; i < 9; i += 1) {
      rules.tapSnack(round, "chips");
    }
    const tenth = rules.tapSnack(round, "chips");
    assert.equal(round.combo, 10);
    assert.equal(tenth.multiplied, true);
    assert.equal(tenth.gained, Math.floor(280 * 1.5));

    for (let i = 0; i < 4; i += 1) {
      rules.tapSnack(round, "cake");
    }
    const fifteenth = rules.tapSnack(round, "cake");
    assert.equal(round.combo, 15);
    assert.equal(fifteenth.multiplied, true);
    assert.equal(fifteenth.gained, Math.floor(320 * 1.5));
  });

  it("does not multiply hits whose combo is not a multiple of 5", () => {
    const rules = loadRules();
    const round = rules.createRound();
    for (let i = 0; i < 6; i += 1) {
      const hit = rules.tapSnack(round, "friedChicken");
      if (round.combo === 5) {
        assert.equal(hit.multiplied, true);
      } else {
        assert.equal(hit.multiplied, false);
        assert.equal(hit.gained, 450);
      }
    }
    assert.equal(round.combo, 6);
  });

  it("floors a fractional 1.5x score", () => {
    const rules = loadRules();
    assert.equal(rules.scoreForHit(5, 351), Math.floor(351 * 1.5));
    assert.equal(rules.scoreForHit(5, 351), 526);
    assert.equal(rules.scoreForHit(4, 351), 351);
  });
});

describe("combo breaks", () => {
  it("resets combo to 0 and adds no kcal when a healthy item is tapped", () => {
    const rules = loadRules();
    const round = rules.createRound();
    rules.tapSnack(round, "milkTea");
    rules.tapSnack(round, "cake");
    assert.equal(round.combo, 2);
    const kcalBefore = round.kcal;

    const miss = rules.tapHealthy(round, "chickenBreast");
    assert.equal(miss.gained, 0);
    assert.equal(round.kcal, kcalBefore);
    assert.equal(round.combo, 0);
    assert.equal(round.maxCombo, 2);
    assert.equal(miss.comboBroken, true);
  });

  it("resets combo when a night snack falls off untapped, without deducting score", () => {
    const rules = loadRules();
    const round = rules.createRound();
    rules.tapSnack(round, "friedChicken");
    const kcalBefore = round.kcal;

    const missed = rules.missSnack(round);
    assert.equal(round.combo, 0);
    assert.equal(round.kcal, kcalBefore);
    assert.equal(missed.comboBroken, true);
    assert.equal(round.maxCombo, 1);
  });

  it("does not treat a missed healthy item as a combo break", () => {
    const rules = loadRules();
    const round = rules.createRound();
    rules.tapSnack(round, "milkTea");
    rules.missHealthy(round);
    assert.equal(round.combo, 1);
    assert.equal(round.kcal, 350);
  });

  it("reports no combo break when combo is already 0", () => {
    const rules = loadRules();
    const round = rules.createRound();
    const healthy = rules.tapHealthy(round, "water");
    const missed = rules.missSnack(round);
    assert.equal(healthy.comboBroken, false);
    assert.equal(missed.comboBroken, false);
    assert.equal(round.combo, 0);
  });
});

describe("titles", () => {
  it("maps kcal bands to the four result titles", () => {
    const rules = loadRules();
    assert.equal(rules.titleForKcal(0), "路过的夜宵");
    assert.equal(rules.titleForKcal(5999), "路过的夜宵");
    assert.equal(rules.titleForKcal(6000), "夜宵劝退员");
    assert.equal(rules.titleForKcal(9999), "夜宵劝退员");
    assert.equal(rules.titleForKcal(10000), "夜宵守门员");
    assert.equal(rules.titleForKcal(12999), "夜宵守门员");
    assert.equal(rules.titleForKcal(13000), "深夜健身房馆长");
    assert.equal(rules.titleForKcal(15990), "深夜健身房馆长");
  });

  it("prompts the next title until the top title is reached", () => {
    const rules = loadRules();
    assert.equal(rules.nextTitlePrompt(0), "再来一局，冲「夜宵劝退员」");
    assert.equal(rules.nextTitlePrompt(5999), "再来一局，冲「夜宵劝退员」");
    assert.equal(rules.nextTitlePrompt(6000), "再来一局，冲「夜宵守门员」");
    assert.equal(rules.nextTitlePrompt(10000), "再来一局，冲「深夜健身房馆长」");
    assert.equal(rules.nextTitlePrompt(13000), "已经是最高称号，再来一局守住它");
  });
});

describe("round helpers", () => {
  it("starts a round at 30 seconds with empty score and combo", () => {
    const rules = loadRules();
    const round = rules.createRound();
    assert.equal(rules.ROUND_SECONDS, 30);
    assert.equal(round.remainingMs, 30000);
    assert.equal(round.kcal, 0);
    assert.equal(round.combo, 0);
    assert.equal(round.maxCombo, 0);
  });

  it("paces spawns from about 0.9s at the start to about 0.5s near the end", () => {
    const rules = loadRules();
    assert.equal(rules.spawnIntervalMs(0), 900);
    assert.equal(rules.spawnIntervalMs(30000), 500);
    const mid = rules.spawnIntervalMs(15000);
    assert.ok(mid < 900 && mid > 500);
  });

  it("keeps fall duration between 2.5s and 4s", () => {
    const rules = loadRules();
    assert.equal(rules.fallDurationMs(0), 2500);
    assert.equal(rules.fallDurationMs(1), 4000);
    const mid = rules.fallDurationMs(0.5);
    assert.ok(mid >= 2500 && mid <= 4000);
  });

  it("spawns healthy food about one sixth of the time and never two at once", () => {
    const rules = loadRules();
    assert.equal(rules.pickKind(0.1, false), "healthy");
    assert.equal(rules.pickKind(0.2, false), "snack");
    assert.equal(rules.pickKind(0.1, true), "snack");
    assert.equal(rules.HEALTHY_CHANCE, 1 / 6);
  });

  it("counts a fading healthy item as still on screen", () => {
    const rules = loadRules();
    const fading = [{ kind: "healthy", type: "water", mode: "fade" }];
    const falling = [{ kind: "healthy", type: "egg", mode: "fall" }];
    const snacksOnly = [{ kind: "snack", type: "cake", mode: "fall" }];

    assert.equal(rules.hasVisibleHealthy(fading), true);
    assert.equal(rules.hasVisibleHealthy(falling), true);
    assert.equal(rules.hasVisibleHealthy(snacksOnly), false);
    assert.equal(rules.hasVisibleHealthy([]), false);
    assert.equal(rules.pickKind(0.1, rules.hasVisibleHealthy(fading)), "snack");
  });

  it("uses larger visual sizes and keeps at least four snacks early, then five to seven", () => {
    const rules = loadRules();
    assert.equal(rules.visualDiameter(390), 92);
    assert.equal(rules.visualDiameter(360), 80);
    assert.equal(rules.targetSnackCount(0), 4);
    const mid = rules.targetSnackCount(15000);
    const late = rules.targetSnackCount(28000);
    assert.ok(mid >= 5 && mid <= 7);
    assert.ok(late >= 5 && late <= 7);
  });
});
