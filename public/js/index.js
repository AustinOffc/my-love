(() => {
  const canvas = document.querySelector(".canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const shapeCanvas = document.createElement("canvas");
  const shapeCtx = shapeCanvas.getContext("2d", { willReadFrequently: true });

  // Pre-rendered glowing warm-white particle dot for smooth 60fps rendering
  const dotSprite = document.createElement("canvas");
  dotSprite.width = 32;
  dotSprite.height = 32;
  const dotCtx = dotSprite.getContext("2d");
  const grad = dotCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, "rgba(255, 252, 244, 1)");
  grad.addColorStop(0.42, "rgba(255, 245, 228, 0.92)");
  grad.addColorStop(0.75, "rgba(255, 230, 210, 0.25)");
  grad.addColorStop(1, "rgba(255, 230, 210, 0)");
  dotCtx.fillStyle = grad;
  dotCtx.fillRect(0, 0, 32, 32);

  class Point {
    constructor(x, y, z, a, h) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.a = a;
      this.h = h;
    }
  }

  class Dot {
    constructor(x, y) {
      this.p = new Point(x, y, 5, 1, 0);
      this.e = 0.085;
      this.s = true;
      this.t = new Point(x, y, 5, 1, 0);
      this.q = [];
    }

    distanceTo(n, details) {
      const dx = this.p.x - n.x;
      const dy = this.p.y - n.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      return details ? [dx, dy, d] : d;
    }

    move(n, avoidStatic) {
      if (!avoidStatic || this.distanceTo(n) > 1) {
        this.q.push(n);
      }
    }

    render() {
      this.update();
      const radius = Math.max(0.8, this.p.z);
      const size = radius * 3.1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, this.p.a));
      ctx.drawImage(dotSprite, this.p.x - size / 2, this.p.y - size / 2, size, size);
      ctx.restore();
    }

    update() {
      if (this.moveTowards(this.t)) {
        const p = this.q.shift();
        if (p) {
          this.t.x = p.x ?? this.p.x;
          this.t.y = p.y ?? this.p.y;
          this.t.z = p.z ?? this.p.z;
          this.t.a = p.a ?? this.p.a;
          this.p.h = p.h ?? 0;
        } else if (this.s) {
          this.p.x -= Math.sin(Math.random() * 3.142) * 0.55;
          this.p.y -= Math.sin(Math.random() * 3.142) * 0.55;
        } else {
          this.move(
            new Point(
              this.p.x + Math.random() * 50 - 25,
              this.p.y + Math.random() * 50 - 25,
              1.6 + Math.random() * 1.4,
              0.25 + Math.random() * 0.4
            )
          );
        }
      }

      const d = this.p.a - this.t.a;
      this.p.a = Math.max(0.08, this.p.a - d * 0.06);
      const dz = this.p.z - this.t.z;
      this.p.z = Math.max(1.2, this.p.z - dz * 0.08);
    }

    moveTowards(n) {
      const [dx, dy, d] = this.distanceTo(n, true);
      if (this.p.h === -1) {
        this.p.x = n.x;
        this.p.y = n.y;
        return true;
      }

      if (d > 1) {
        this.p.x -= (dx / d) * this.e * d;
        this.p.y -= (dy / d) * this.e * d;
      } else {
        if (this.p.h > 0) {
          this.p.h--;
        } else {
          return true;
        }
      }
      return false;
    }
  }

  let dots = [];
  let gap = 12;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gap = canvas.width < 600 ? 9 : 12;
    shapeCanvas.width = Math.floor(canvas.width / gap) * gap;
    shapeCanvas.height = Math.floor(canvas.height / gap) * gap;
    shapeCtx.fillStyle = "red";
    shapeCtx.textBaseline = "middle";
    shapeCtx.textAlign = "center";
  }

  function processShapeCanvas() {
    const { width, height } = shapeCanvas;
    const pixels = shapeCtx.getImageData(0, 0, width, height).data;
    const points = [];
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    for (let y = 0; y < height; y += gap) {
      for (let x = 0; x < width; x += gap) {
        const alpha = pixels[(y * width + x) * 4 + 3];
        if (alpha > 128) {
          points.push(new Point(x, y));
          if (x > maxX) maxX = x;
          if (x < minX) minX = x;
          if (y > maxY) maxY = y;
          if (y < minY) minY = y;
        }
      }
    }

    return {
      dots: points,
      minX: points.length ? minX : 0,
      minY: points.length ? minY : 0,
      w: points.length ? maxX - minX : 0,
      h: points.length ? maxY - minY : 0
    };
  }

  function sampleLetter(text) {
    const baseSize = Math.min(340, Math.floor(shapeCanvas.height * 0.45));
    const fontFamily = "Avenir, 'Helvetica Neue', Helvetica, Arial, sans-serif";
    shapeCtx.clearRect(0, 0, shapeCanvas.width, shapeCanvas.height);

    shapeCtx.font = `bold ${baseSize}px ${fontFamily}`;
    const measured = shapeCtx.measureText(text).width || 1;
    const fittedSize = Math.min(
      baseSize,
      Math.floor(((shapeCanvas.width * 0.78) / measured) * baseSize)
    );

    shapeCtx.font = `bold ${fittedSize}px ${fontFamily}`;
    shapeCtx.fillText(text, shapeCanvas.width / 2, shapeCanvas.height / 2);

    return processShapeCanvas();
  }

  function switchShape(shapeData, fast) {
    const offsetX = (canvas.width - shapeData.w) / 2 - shapeData.minX;
    const offsetY = (canvas.height - shapeData.h) / 2 - shapeData.minY;

    const targetDots = shapeData.dots.slice();
    const dotSize = canvas.width < 600 ? 3.8 : 5.0;

    if (targetDots.length > dots.length) {
      const needed = targetDots.length - dots.length;
      for (let i = 0; i < needed; i++) {
        dots.push(new Dot(canvas.width / 2, canvas.height / 2));
      }
    }

    let i = 0;

    while (targetDots.length > 0) {
      const idx = Math.floor(Math.random() * targetDots.length);
      const target = targetDots[idx];

      dots[i].e = fast ? 0.25 : dots[i].s ? 0.14 : 0.11;

      if (dots[i].s) {
        dots[i].move(
          new Point(
            dots[i].p.x + Math.random() * 60 - 30,
            dots[i].p.y + Math.random() * 60 - 30,
            dotSize + Math.random() * 1.4,
            1
          )
        );
      } else {
        dots[i].move(
          new Point(
            dots[i].p.x + Math.random() * 80 - 40,
            dots[i].p.y + Math.random() * 80 - 40,
            dotSize + Math.random() * 1.4,
            1
          )
        );
      }

      dots[i].s = true;
      dots[i].move(
        new Point(
          target.x + offsetX,
          target.y + offsetY,
          dotSize,
          1,
          fast ? -1 : 0
        )
      );

      targetDots.splice(idx, 1);
      i++;
    }

    for (let j = i; j < dots.length; j++) {
      if (dots[j].s) {
        dots[j].move(
          new Point(
            dots[j].p.x + Math.random() * 160 - 80,
            dots[j].p.y + Math.random() * 160 - 80,
            2.2,
            Math.random() * 0.55 + 0.15
          )
        );
        dots[j].s = false;
        dots[j].e = 0.04;
        dots[j].move(
          new Point(
            Math.random() * canvas.width,
            Math.random() * canvas.height,
            1.8,
            Math.random() * 0.45 + 0.15,
            0
          )
        );
      }
    }
  }

  function scatterAll() {
    for (let i = 0; i < dots.length; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 120 + Math.random() * Math.min(canvas.width, canvas.height) * 0.45;
      dots[i].s = false;
      dots[i].e = 0.055;
      dots[i].q = [];
      dots[i].move(
        new Point(
          canvas.width / 2 + Math.cos(angle) * radius,
          canvas.height / 2 + Math.sin(angle) * radius,
          2.0 + Math.random() * 2.2,
          0.35 + Math.random() * 0.45,
          0
        )
      );
    }
  }

  function releaseToAmbient() {
    // Keep a gentle set of ambient background dots like in the final heart scene
    const maxAmbient = 90;
    if (dots.length > maxAmbient) {
      dots.length = maxAmbient;
    }
    for (let i = 0; i < dots.length; i++) {
      dots[i].s = false;
      dots[i].e = 0.035;
      dots[i].q = [];
      dots[i].move(
        new Point(
          Math.random() * canvas.width,
          Math.random() * canvas.height,
          1.4 + Math.random() * 1.4,
          0.25 + Math.random() * 0.45,
          0
        )
      );
    }
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < dots.length; i++) {
      dots[i].render();
    }
    requestAnimationFrame(loop);
  }

  function runSequence() {
    const timeline = [
      { delay: 1800, action: () => switchShape(sampleLetter("3"), false) },
      { delay: 1100, action: () => switchShape(sampleLetter("2"), false) },
      { delay: 1100, action: () => switchShape(sampleLetter("1"), false) },
      { delay: 1100, action: () => scatterAll() },
      { delay: 1200, action: () => switchShape(sampleLetter("You"), false) },
      { delay: 1500, action: () => switchShape(sampleLetter("Are"), false) },
      { delay: 1500, action: () => switchShape(sampleLetter("My"), false) },
      { delay: 1500, action: () => switchShape(sampleLetter("Love"), false) },
      {
        delay: 1650,
        action: () => {
          scatterAll();
          setTimeout(() => {
            releaseToAmbient();
            if (typeof window.startHeart === "function") {
              window.startHeart();
            }
          }, 550);
        }
      }
    ];

    let accumulated = 0;
    for (const step of timeline) {
      accumulated += step.delay;
      setTimeout(step.action, accumulated);
    }
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(loop);
  runSequence();
})();
