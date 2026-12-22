(function (root) {
  let ctx = null;
  let unlocked = false;
  let muted = false;

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
    } catch (err) {
      ctx = null;
    }
  }

  function canPlay() {
    return unlocked && ctx && !muted;
  }

  function tone(freq, duration, type, gainValue, slideTo) {
    if (!canPlay()) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(gainValue || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (err) {
      muted = true;
    }
  }

  function noiseBurst(duration, gainValue) {
    if (!canPlay()) return;
    try {
      const now = ctx.currentTime;
      const length = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buffer;
      gain.gain.setValueAtTime(gainValue || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch (err) {
      muted = true;
    }
  }

  root.NightFoodAudio = {
    unlock: unlock,
    pop: function () {
      noiseBurst(0.09, 0.06);
      tone(420, 0.12, "triangle", 0.07, 180);
    },
    wrong: function () {
      tone(180, 0.16, "sine", 0.06, 110);
    },
    combo: function () {
      tone(520, 0.1, "square", 0.04);
      tone(780, 0.14, "square", 0.035);
    },
    end: function () {
      tone(330, 0.18, "sine", 0.05, 220);
    },
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
