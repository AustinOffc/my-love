(() => {
  const canvas = document.getElementById("canvas-matrix");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const FONT_SIZE = 15;
  const CHARS = ["I", " ", "L", "O", "V", "E", " ", "Y", "O", "U", " ", "\u2665"];
  const STEP_MS = 48;

  let columns = 0;
  let drops = [];
  let lastTime = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const nextCols = Math.ceil(canvas.width / FONT_SIZE);
    if (nextCols !== columns) {
      const prevDrops = drops;
      columns = nextCols;
      drops = new Array(columns);
      for (let i = 0; i < columns; i++) {
        drops[i] = prevDrops[i] !== undefined ? prevDrops[i] : 1 - Math.floor(Math.random() * 14);
      }
    }
  }

  function drawFrame(now) {
    requestAnimationFrame(drawFrame);
    if (now - lastTime < STEP_MS) return;
    lastTime = now;

    ctx.fillStyle = "rgba(0, 0, 0, 0.06)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = `${FONT_SIZE}px monospace`;
    ctx.textBaseline = "top";

    for (let i = 0; i < columns; i++) {
      const y = drops[i];
      if (y >= 0) {
        const ch = CHARS[Math.floor(Math.random() * CHARS.length)];
        if (ch !== " ") {
          ctx.fillStyle = ch === "\u2665" ? "rgba(255, 110, 168, 0.92)" : "rgba(245, 132, 183, 0.85)";
          ctx.fillText(ch, i * FONT_SIZE, y * FONT_SIZE);
        }
      }

      if (y * FONT_SIZE > canvas.height && Math.random() > 0.965) {
        drops[i] = 0;
      } else {
        drops[i] = y + 1;
      }
    }
  }

  window.addEventListener("resize", resize);
  resize();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  requestAnimationFrame(drawFrame);
})();
