(function () {
  const rules = window.NightFoodRules;
  const art = window.NightFoodArt;
  const audio = window.NightFoodAudio;

  const els = {
    app: document.getElementById("app"),
    canvas: document.getElementById("stage"),
    start: document.getElementById("screen-start"),
    play: document.getElementById("screen-play"),
    result: document.getElementById("screen-result"),
    pause: document.getElementById("overlay-pause"),
    loading: document.getElementById("loading-hint"),
    time: document.getElementById("time-left"),
    kcal: document.getElementById("kcal-blocked"),
    combo: document.getElementById("combo-label"),
    breakBanner: document.getElementById("combo-break"),
    resultKcal: document.getElementById("result-kcal"),
    resultTitle: document.getElementById("result-title"),
    resultCombo: document.getElementById("result-combo"),
    resultNext: document.getElementById("result-next"),
  };

  const ctx = els.canvas.getContext("2d");
  const testMode = /(?:\?|&)test=1(?:&|$)/.test(location.search);

  const state = {
    phase: "loading",
    round: rules.createRound(),
    items: [],
    decor: [],
    crumbs: [],
    floats: [],
    elapsedMs: 0,
    spawnWaitMs: 0,
    nextItemId: 1,
    lastTs: 0,
    endingMs: 0,
    paused: false,
    breakBannerMs: 0,
    comboPulseMs: 0,
    comboShakeMs: 0,
    raf: 0,
  };

  function visualSize() {
    return rules.visualDiameter(window.innerWidth);
  }

  function hitSize() {
    return Math.max(88, visualSize());
  }

  function snackCount() {
    return state.items.filter(function (item) {
      return item.kind === "snack" && (item.mode === "fall" || item.mode === "squash");
    }).length;
  }

  function spawnLaneBusy() {
    const box = layout();
    const spawnY = box.hudBottom + visualSize() / 2 + 6;
    const gap = hitSize() * 0.55;
    const nearby = state.items.filter(function (item) {
      return item.mode === "fall" && Math.abs(item.y - spawnY) < gap;
    });
    return nearby.length >= 2;
  }

  function layout() {
    const safeTop = readSafeTop();
    const hudBottom = safeTop + 52 + 8 + 20;
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      safeTop: safeTop,
      hudBottom: hudBottom,
      playBottom: window.innerHeight - 72,
      playRight: window.innerWidth - 48,
      playLeft: 8,
    };
  }

  function readSafeTop() {
    const probe = document.getElementById("safe-probe");
    if (!probe) return 0;
    return probe.getBoundingClientRect().height || 0;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    els.canvas.width = Math.round(w * dpr);
    els.canvas.height = Math.round(h * dpr);
    els.canvas.style.width = w + "px";
    els.canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function showPhase(phase) {
    state.phase = phase;
    els.start.hidden = phase !== "start";
    els.play.hidden = phase !== "play" && phase !== "ending";
    els.result.hidden = phase !== "result";
    els.pause.hidden = !(phase === "play" && state.paused);
    els.app.dataset.phase = phase;
  }

  function resetDecor() {
    const size = visualSize() * 0.85;
    const width = window.innerWidth;
    const height = window.innerHeight;
    state.decor = rules.SNACK_IDS.map(function (type, index) {
      return {
        type: type,
        x: index % 2 === 0 ? width * 0.22 : width * 0.78,
        y: height * (0.1 + index * 0.22),
        size: size,
        speed: 26 + index * 5,
      };
    });
  }

  function resetRound() {
    state.round = rules.createRound();
    state.items = [];
    state.crumbs = [];
    state.floats = [];
    state.elapsedMs = 0;
    state.spawnWaitMs = 280;
    state.endingMs = 0;
    state.paused = false;
    state.breakBannerMs = 0;
    updateHud();
  }

  function startRound() {
    resetRound();
    seedOpeningSnacks();
    showPhase("play");
    state.lastTs = 0;
  }

  function updateHud() {
    const seconds = Math.max(0, Math.ceil(state.round.remainingMs / 1000));
    els.time.textContent = String(seconds);
    els.time.classList.toggle("is-urgent", seconds <= 5 && state.phase === "play");
    els.kcal.textContent = "挡下 " + state.round.kcal + " 大卡";
    els.combo.textContent = "连击 ×" + state.round.combo;
  }

  function healthyOnScreen() {
    return rules.hasVisibleHealthy(state.items);
  }

  function overlapScore(x, y, hit) {
    let score = 0;
    const minDist = hit * 0.88;
    state.items.forEach(function (item) {
      if (item.mode !== "fall") return;
      const dx = Math.abs(item.x - x);
      const dy = Math.abs(item.y - y);
      if (dx < minDist && dy < minDist) {
        score += minDist - dx + (minDist - dy);
      }
    });
    return score;
  }

  function chooseSpawnX(y, hit, minX, maxX) {
    let bestX = minX + Math.random() * (maxX - minX);
    let bestScore = Infinity;
    for (let i = 0; i < 12; i += 1) {
      const x = minX + Math.random() * (maxX - minX);
      const score = overlapScore(x, y, hit);
      if (score < bestScore) {
        bestScore = score;
        bestX = x;
      }
      if (score === 0) return x;
    }
    return bestX;
  }

  function seedOpeningSnacks() {
    const box = layout();
    const size = visualSize();
    const span = Math.max(120, box.playBottom - box.hudBottom - size);
    for (let i = 0; i < 4; i += 1) {
      const y = box.hudBottom + size / 2 + 12 + (span * (i + 0.35)) / 4.5;
      spawnItem(rules.SNACK_IDS[i], null, y);
    }
  }

  function spawnItem(forcedType, forcedX, forcedY) {
    const box = layout();
    const size = visualSize();
    const hit = hitSize();
    const kind = forcedType
      ? rules.FOODS[forcedType].kind
      : rules.pickKind(Math.random(), healthyOnScreen());
    const type = forcedType || rules.pickFoodId(kind, Math.random());
    const minX = box.playLeft + hit / 2;
    const maxX = Math.max(minX, box.playRight - hit / 2);
    const y = forcedY != null ? forcedY : box.hudBottom + size / 2 + 6;
    const x = forcedX != null ? forcedX : chooseSpawnX(y, hit, minX, maxX);
    const duration = rules.fallDurationMs(Math.random());
    const endY = box.playBottom + size;
    state.items.push({
      id: state.nextItemId++,
      type: type,
      kind: rules.FOODS[type].kind,
      x: x,
      y: y,
      startY: y,
      endY: endY,
      size: size,
      hit: hit,
      age: 0,
      duration: duration,
      mode: "fall",
      fadeMs: 0,
      squashMs: 0,
    });
  }

  function itemAt(px, py) {
    for (let i = state.items.length - 1; i >= 0; i -= 1) {
      const item = state.items[i];
      if (item.mode !== "fall") continue;
      const half = item.hit / 2;
      if (px >= item.x - half && px <= item.x + half && py >= item.y - half && py <= item.y + half) {
        return item;
      }
    }
    return null;
  }

  function burstItem(item, gained, multiplied) {
    item.mode = "squash";
    item.squashMs = 0;
    item.gained = gained;
    item.multiplied = multiplied;
    state.crumbs = [];
  }

  function spawnCrumbs(item) {
    const count = 12 + Math.floor(Math.random() * 5);
    const color = art.crumbColor(item.type);
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 36 + Math.random() * 28;
      state.crumbs.push({
        x: item.x,
        y: item.y,
        vx: Math.cos(angle) * dist,
        vy: Math.sin(angle) * dist,
        size: 3 + Math.random() * 8,
        color: color,
        age: 0,
        life: 360,
      });
    }
    state.floats.push({
      x: item.x + 18,
      y: item.y - 8,
      text: "+" + item.gained,
      extra: item.multiplied ? "×1.5" : "",
      age: 0,
      life: 400,
    });
  }

  function shakeCombo() {
    state.comboShakeMs = 280;
    els.combo.classList.remove("is-shake");
    void els.combo.offsetWidth;
    els.combo.classList.add("is-shake");
  }

  function pulseCombo() {
    state.comboPulseMs = 180;
    els.combo.classList.remove("is-pulse");
    void els.combo.offsetWidth;
    els.combo.classList.add("is-pulse");
  }

  function showBreakBanner() {
    state.breakBannerMs = 500;
    els.breakBanner.hidden = false;
  }

  function handlePlayTap(px, py) {
    const item = itemAt(px, py);
    if (!item) return;
    if (item.kind === "snack") {
      const hit = rules.tapSnack(state.round, item.type);
      burstItem(item, hit.gained, hit.multiplied);
      if (hit.multiplied) pulseCombo();
      audio.pop();
      if (hit.multiplied) audio.combo();
    } else {
      const hit = rules.tapHealthy(state.round, item.type);
      item.mode = "fade";
      item.fadeMs = 0;
      shakeCombo();
      showBreakBanner();
      audio.wrong();
      void hit;
    }
    updateHud();
  }

  function finishRound() {
    state.phase = "ending";
    state.endingMs = 0;
    state.items.forEach(function (item) {
      if (item.mode === "fall" || item.mode === "squash") {
        item.mode = "fade";
        item.fadeMs = 0;
        item.fadeLife = 200;
      }
    });
    audio.end();
  }

  function showResult() {
    els.resultKcal.textContent = String(state.round.kcal);
    els.resultTitle.textContent = rules.titleForKcal(state.round.kcal);
    els.resultCombo.textContent = "最高连击 ×" + state.round.maxCombo;
    els.resultNext.textContent = rules.nextTitlePrompt(state.round.kcal);
    showPhase("result");
  }

  function onPointer(event) {
    event.preventDefault();
    audio.unlock();
    const point = event.changedTouches ? event.changedTouches[0] : event;
    const px = point.clientX;
    const py = point.clientY;

    if (state.phase === "start") {
      startRound();
      return;
    }
    if (state.phase === "result") {
      startRound();
      return;
    }
    if (state.phase === "play" && state.paused) {
      state.paused = false;
      els.pause.hidden = true;
      state.lastTs = 0;
      return;
    }
    if (state.phase === "play" && !state.paused) {
      handlePlayTap(px, py);
    }
  }

  function onVisibility() {
    if (document.hidden && state.phase === "play" && !state.paused) {
      state.paused = true;
      els.pause.hidden = false;
    }
  }

  function update(dt) {
    if (state.phase === "start") {
      state.decor.forEach(function (item) {
        item.y += (item.speed * dt) / 1000;
        if (item.y - item.size > window.innerHeight) {
          item.y = -item.size * 0.4;
        }
      });
    }

    if (state.phase === "play" && !state.paused) {
      state.elapsedMs += dt;
      state.round.remainingMs = Math.max(0, rules.ROUND_MS - state.elapsedMs);
      state.spawnWaitMs -= dt;
      if (state.round.remainingMs > 0) {
        const snacks = snackCount();
        const target = rules.targetSnackCount(state.elapsedMs);
        if (!spawnLaneBusy() && snacks < 7 && (snacks < target || state.spawnWaitMs <= 0)) {
          spawnItem();
          state.spawnWaitMs = rules.spawnIntervalMs(state.elapsedMs);
        }
      }

      for (let i = state.items.length - 1; i >= 0; i -= 1) {
        const item = state.items[i];
        if (item.mode === "fall") {
          item.age += dt;
          const t = Math.min(1, item.age / item.duration);
          item.y = item.startY + (item.endY - item.startY) * t;
          if (t >= 1) {
            if (item.kind === "snack") {
              const missed = rules.missSnack(state.round);
              if (missed.comboBroken) shakeCombo();
            } else {
              rules.missHealthy(state.round);
            }
            state.items.splice(i, 1);
            updateHud();
          }
        } else if (item.mode === "squash") {
          item.squashMs += dt;
          if (item.squashMs >= 120) {
            spawnCrumbs(item);
            state.items.splice(i, 1);
          }
        } else if (item.mode === "fade") {
          item.fadeMs += dt;
          const life = item.fadeLife || 240;
          if (item.fadeMs >= life) {
            state.items.splice(i, 1);
          }
        }
      }

      if (state.round.remainingMs <= 0) {
        finishRound();
      }
    }

    if (state.phase === "ending") {
      state.endingMs += dt;
      for (let i = state.items.length - 1; i >= 0; i -= 1) {
        const item = state.items[i];
        item.fadeMs += dt;
        if (item.fadeMs >= 200) state.items.splice(i, 1);
      }
      if (state.endingMs >= 200) {
        showResult();
      }
    }

    if (state.phase === "play" || state.phase === "ending" || state.phase === "result") {
      updateFx(dt);
    }

    if (state.breakBannerMs > 0) {
      state.breakBannerMs -= dt;
      if (state.breakBannerMs <= 0) els.breakBanner.hidden = true;
    }
    if (state.comboShakeMs > 0) {
      state.comboShakeMs -= dt;
      if (state.comboShakeMs <= 0) els.combo.classList.remove("is-shake");
    }
    if (state.comboPulseMs > 0) {
      state.comboPulseMs -= dt;
      if (state.comboPulseMs <= 0) els.combo.classList.remove("is-pulse");
    }

    if (state.phase === "play" || state.phase === "ending") {
      updateHud();
    }
  }

  function updateFx(dt) {
    for (let i = state.crumbs.length - 1; i >= 0; i -= 1) {
      const crumb = state.crumbs[i];
      crumb.age += dt;
      const t = crumb.age / crumb.life;
      crumb.x += crumb.vx * (dt / crumb.life);
      crumb.y += crumb.vy * (dt / crumb.life);
      if (t >= 1) state.crumbs.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const floater = state.floats[i];
      floater.age += dt;
      if (floater.age >= floater.life) state.floats.splice(i, 1);
    }
  }

  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    if (state.phase === "start") {
      state.decor.forEach(function (item) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.translate(item.x, item.y);
        art.drawFood(ctx, item.type, item.size);
        ctx.restore();
      });
      return;
    }
    if (state.phase !== "play" && state.phase !== "ending") return;

    state.items.forEach(function (item) {
      ctx.save();
      let wobble = 0;
      let alpha = 1;
      let sx = 1;
      let sy = 1;
      if (item.mode === "squash") {
        const t = Math.min(1, item.squashMs / 90);
        sx = 1 + 0.22 * t;
        sy = 1 - 0.38 * t;
        const wobbleT = Math.min(1, item.squashMs / 120);
        wobble = Math.sin(wobbleT * Math.PI * 2) * 3;
      }
      ctx.translate(item.x + wobble, item.y);
      if (item.mode === "fade") {
        const life = item.fadeLife || 240;
        alpha = Math.max(0, 1 - item.fadeMs / life);
      }
      ctx.globalAlpha = alpha;
      ctx.scale(sx, sy);
      try {
        art.drawFood(ctx, item.type, item.size);
      } catch (err) {
        ctx.fillStyle = "#B7A89A";
        ctx.fillRect(-item.size / 2, -item.size / 2, item.size, item.size);
      }
      if (item.kind === "healthy") {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#7DCEA0";
        ctx.font = '11px "PingFang SC", "Noto Sans SC", "WenQuanYi Micro Hei", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText("别点", 0, item.size / 2 + 2);
      }
      ctx.restore();
    });

    state.crumbs.forEach(function (crumb) {
      const t = crumb.age / crumb.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = crumb.color;
      ctx.beginPath();
      ctx.arc(crumb.x, crumb.y, crumb.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    state.floats.forEach(function (floater) {
      const t = floater.age / floater.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = "#F6F1EA";
      ctx.font = '700 18px "PingFang SC", "Noto Sans SC", "WenQuanYi Micro Hei", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const y = floater.y - 28 * t;
      ctx.fillText(floater.text, floater.x, y);
      if (floater.extra) {
        ctx.fillStyle = "#F2C14E";
        ctx.font = '600 11px "PingFang SC", "Noto Sans SC", "WenQuanYi Micro Hei", sans-serif';
        ctx.fillText(floater.extra, floater.x + 52, y + 2);
      }
      ctx.globalAlpha = 1;
    });
  }

  function frame(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(48, ts - state.lastTs);
    state.lastTs = ts;
    if (!(state.phase === "play" && state.paused)) {
      update(dt);
    }
    draw();
    state.raf = requestAnimationFrame(frame);
  }

  function snapshot() {
    return {
      phase: state.phase,
      paused: state.paused,
      remainingMs: state.round.remainingMs,
      kcal: state.round.kcal,
      combo: state.round.combo,
      maxCombo: state.round.maxCombo,
      items: state.items.map(function (item) {
        return {
          id: item.id,
          type: item.type,
          kind: item.kind,
          x: item.x,
          y: item.y,
          mode: item.mode,
        };
      }),
      crumbs: state.crumbs.length,
      snackCount: snackCount(),
      title: rules.titleForKcal(state.round.kcal),
    };
  }

  function boot() {
    resizeCanvas();
    resetDecor();
    const started = performance.now();
    showPhase("start");
    if (performance.now() - started > 400) {
      els.loading.hidden = false;
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", function () {
    resizeCanvas();
    resetDecor();
  });
  window.addEventListener("orientationchange", resizeCanvas);
  document.addEventListener("visibilitychange", onVisibility);
  els.app.addEventListener("pointerdown", onPointer, { passive: false });
  els.app.addEventListener("touchmove", function (event) {
    event.preventDefault();
  }, { passive: false });

  if (testMode) {
    window.__nightFood = {
      snapshot: snapshot,
      spawn: function (type, x, y) {
        spawnItem(type, x, y);
      },
      tapItem: function (id) {
        const item = state.items.find(function (entry) {
          return entry.id === id;
        });
        if (item) handlePlayTap(item.x, item.y);
      },
      tapEmpty: function () {
        handlePlayTap(-20, -20);
      },
      missItem: function (id) {
        const index = state.items.findIndex(function (entry) {
          return entry.id === id;
        });
        if (index < 0) return;
        const item = state.items[index];
        if (item.kind === "snack") {
          const missed = rules.missSnack(state.round);
          if (missed.comboBroken) shakeCombo();
        } else {
          rules.missHealthy(state.round);
        }
        state.items.splice(index, 1);
        updateHud();
      },
      startRound: startRound,
    };
  }

  boot();
})();
