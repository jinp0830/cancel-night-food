(function (root) {
  const CRUMB_COLORS = {
    milkTea: "#E7C7A1",
    friedChicken: "#D4893A",
    chips: "#E2B34A",
    cake: "#E8C9A0",
    chickenBreast: "#E7D3B0",
    egg: "#F4F0E6",
    water: "#8FBFCF",
  };

  function crumbColor(type) {
    return CRUMB_COLORS[type] || "#E7C7A1";
  }

  function drawFood(ctx, type, size) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const s = size / 72;
    ctx.scale(s, s);
    if (type === "milkTea") drawMilkTea(ctx);
    else if (type === "friedChicken") drawFriedChicken(ctx);
    else if (type === "chips") drawChips(ctx);
    else if (type === "cake") drawCake(ctx);
    else if (type === "chickenBreast") drawChickenBreast(ctx);
    else if (type === "egg") drawEgg(ctx);
    else if (type === "water") drawWater(ctx);
    else drawFallback(ctx);
    ctx.restore();
  }

  function drawMilkTea(ctx) {
    ctx.fillStyle = "#C46A4A";
    ctx.fillRect(10, -34, 7, 28);
    ctx.beginPath();
    ctx.moveTo(13.5, -34);
    ctx.lineTo(22, -38);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#C46A4A";
    ctx.stroke();

    ctx.fillStyle = "#F3E6D4";
    roundRect(ctx, -20, -18, 40, 10, 4);
    ctx.fill();

    ctx.fillStyle = "#E7C7A1";
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(18, -8);
    ctx.lineTo(14, 30);
    ctx.lineTo(-14, 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#C46A4A";
    ctx.fillRect(-16, 6, 32, 7);

    ctx.strokeStyle = "#C9A57A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(18, -8);
    ctx.lineTo(14, 30);
    ctx.lineTo(-14, 30);
    ctx.closePath();
    ctx.stroke();
  }

  function drawFriedChicken(ctx) {
    ctx.save();
    ctx.rotate(-0.55);
    ctx.fillStyle = "#D4893A";
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.bezierCurveTo(14, -26, 20, -10, 16, 4);
    ctx.bezierCurveTo(14, 16, 6, 24, -4, 26);
    ctx.bezierCurveTo(-18, 28, -24, 12, -20, -2);
    ctx.bezierCurveTo(-18, -16, -16, -22, -6, -24);
    ctx.fill();

    ctx.fillStyle = "#C4742C";
    ctx.beginPath();
    ctx.ellipse(-4, 4, 7, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, 12, 5, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#F0E2C8";
    ctx.fillRect(-3, -36, 6, 16);
    ctx.beginPath();
    ctx.arc(-5, -36, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(5, -36, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChips(ctx) {
    drawChipSlice(ctx, -10, 10, -0.35, "#D4A03A");
    drawChipSlice(ctx, 8, 4, 0.28, "#E2B34A");
    drawChipSlice(ctx, -2, -8, -0.08, "#F0C85A");
  }

  function drawChipSlice(ctx, x, y, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-8, -12);
    ctx.lineTo(4, -10);
    ctx.lineTo(16, -13);
    ctx.lineTo(20, -2);
    ctx.lineTo(14, 8);
    ctx.lineTo(2, 12);
    ctx.lineTo(-12, 9);
    ctx.lineTo(-20, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#C4922E";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawCake(ctx) {
    function slicePath(topY, botY, topHalf, botHalf) {
      ctx.beginPath();
      ctx.moveTo(-topHalf, topY);
      ctx.lineTo(topHalf, topY);
      ctx.lineTo(botHalf, botY);
      ctx.lineTo(-botHalf, botY);
      ctx.closePath();
    }

    slicePath(-16, 28, 16, 26);
    ctx.fillStyle = "#E8C9A0";
    ctx.fill();

    ctx.fillStyle = "#D7B184";
    ctx.fillRect(-20, 6, 40, 8);

    ctx.fillStyle = "#F6EFE6";
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(18, 4);
    ctx.lineTo(20, 10);
    ctx.lineTo(-20, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#F3E2C8";
    ctx.beginPath();
    ctx.moveTo(-16, -16);
    ctx.lineTo(16, -16);
    ctx.lineTo(18, 4);
    ctx.lineTo(-18, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#F6EFE6";
    ctx.beginPath();
    ctx.moveTo(-16, -22);
    ctx.lineTo(16, -22);
    ctx.lineTo(16, -14);
    ctx.lineTo(-16, -14);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#D2B48A";
    ctx.lineWidth = 1.5;
    slicePath(-16, 28, 16, 26);
    ctx.stroke();

    ctx.fillStyle = "#C4453C";
    ctx.beginPath();
    ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawChickenBreast(ctx) {
    ctx.fillStyle = "#E7D3B0";
    ctx.beginPath();
    ctx.ellipse(0, 2, 26, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7DCEA0";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = "#CDB892";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-2, 2, 8, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(2, 12, 12, 6);
    ctx.stroke();
  }

  function drawEgg(ctx) {
    ctx.fillStyle = "#F4F0E6";
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7DCEA0";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#EFE6D4";
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#E2B34A";
    ctx.beginPath();
    ctx.arc(0, 6, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWater(ctx) {
    ctx.fillStyle = "#D5E4EA";
    roundRect(ctx, -16, -26, 32, 52, 4);
    ctx.fill();

    ctx.fillStyle = "#8FBFCF";
    ctx.fillRect(-13, -4, 26, 26);

    ctx.strokeStyle = "#6AA3B4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(13, -4);
    ctx.stroke();

    ctx.strokeStyle = "#7DCEA0";
    ctx.lineWidth = 3;
    roundRect(ctx, -16, -26, 32, 52, 4);
    ctx.stroke();
  }

  function drawFallback(ctx) {
    ctx.fillStyle = "#B7A89A";
    ctx.fillRect(-20, -20, 40, 40);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  root.NightFoodArt = { drawFood, crumbColor };
})(typeof globalThis !== "undefined" ? globalThis : this);
