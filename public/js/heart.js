(() => {
  const canvas = document.getElementById("pinkboard");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const SETTINGS = {
    particles: {
      length: 520,
      duration: 2.1,
      velocity: 95,
      effect: -0.75,
      size: 26
    }
  };

  class Point {
    constructor(x = 0, y = 0) {
      this.x = x;
      this.y = y;
    }
    clone() {
      return new Point(this.x, this.y);
    }
    length(len) {
      if (len === undefined) {
        return Math.sqrt(this.x * this.x + this.y * this.y);
      }
      this.normalize();
      this.x *= len;
      this.y *= len;
      return this;
    }
    normalize() {
      const len = this.length();
      if (len > 0) {
        this.x /= len;
        this.y /= len;
      }
      return this;
    }
  }

  class Particle {
    constructor() {
      this.position = new Point();
      this.velocity = new Point();
      this.acceleration = new Point();
      this.age = 0;
    }
    initialize(x, y, dx, dy) {
      this.position.x = x;
      this.position.y = y;
      this.velocity.x = dx;
      this.velocity.y = dy;
      this.acceleration.x = dx * SETTINGS.particles.effect;
      this.acceleration.y = dy * SETTINGS.particles.effect;
      this.age = 0;
    }
    update(dt) {
      this.position.x += this.velocity.x * dt;
      this.position.y += this.velocity.y * dt;
      this.velocity.x += this.acceleration.x * dt;
      this.velocity.y += this.acceleration.y * dt;
      this.age += dt;
    }
    draw(context, image) {
      const ease = (t) => --t * t * t + 1;
      const size = image.width * ease(this.age / SETTINGS.particles.duration);
      context.globalAlpha = Math.max(0, 1 - this.age / SETTINGS.particles.duration);
      context.drawImage(
        image,
        this.position.x - size / 2,
        this.position.y - size / 2,
        size,
        size
      );
    }
  }

  class ParticlePool {
    constructor(length) {
      this.particles = Array.from({ length }, () => new Particle());
      this.firstActive = 0;
      this.firstFree = 0;
      this.duration = SETTINGS.particles.duration;
    }
    add(x, y, dx, dy) {
      this.particles[this.firstFree].initialize(x, y, dx, dy);
      this.firstFree++;
      if (this.firstFree === this.particles.length) this.firstFree = 0;
      if (this.firstActive === this.firstFree) this.firstActive++;
      if (this.firstActive === this.particles.length) this.firstActive = 0;
    }
    update(dt) {
      let i;
      if (this.firstActive < this.firstFree) {
        for (i = this.firstActive; i < this.firstFree; i++) {
          this.particles[i].update(dt);
        }
      }
      if (this.firstFree < this.firstActive) {
        for (i = this.firstActive; i < this.particles.length; i++) {
          this.particles[i].update(dt);
        }
        for (i = 0; i < this.firstFree; i++) {
          this.particles[i].update(dt);
        }
      }
      while (
        this.particles[this.firstActive].age >= this.duration &&
        this.firstActive !== this.firstFree
      ) {
        this.firstActive++;
        if (this.firstActive === this.particles.length) this.firstActive = 0;
      }
    }
    draw(context, image) {
      let i;
      if (this.firstActive < this.firstFree) {
        for (i = this.firstActive; i < this.firstFree; i++) {
          this.particles[i].draw(context, image);
        }
      }
      if (this.firstFree < this.firstActive) {
        for (i = this.firstActive; i < this.particles.length; i++) {
          this.particles[i].draw(context, image);
        }
        for (i = 0; i < this.firstFree; i++) {
          this.particles[i].draw(context, image);
        }
      }
    }
  }

  function pointOnHeart(t, scale) {
    return new Point(
      160 * Math.pow(Math.sin(t), 3) * scale,
      (130 * Math.cos(t) -
        50 * Math.cos(2 * t) -
        20 * Math.cos(3 * t) -
        10 * Math.cos(4 * t) +
        25) *
        scale
    );
  }

  function createHeartSprite(size) {
    const sprite = document.createElement("canvas");
    const sCtx = sprite.getContext("2d");
    sprite.width = size;
    sprite.height = size;

    const to = (t) => {
      const p = pointOnHeart(t, 1);
      return {
        x: size / 2 + (p.x * size) / 350,
        y: size / 2 - (p.y * size) / 350
      };
    };

    sCtx.beginPath();
    let t = -Math.PI;
    let p = to(t);
    sCtx.moveTo(p.x, p.y);
    while (t < Math.PI) {
      t += 0.01;
      p = to(t);
      sCtx.lineTo(p.x, p.y);
    }
    sCtx.closePath();
    sCtx.fillStyle = "#ea80b0";
    sCtx.fill();

    const img = new Image();
    img.src = sprite.toDataURL();
    return img;
  }

  const pool = new ParticlePool(SETTINGS.particles.length);
  const particleRate = SETTINGS.particles.length / SETTINGS.particles.duration;
  const heartImage = createHeartSprite(SETTINGS.particles.size);

  let running = false;
  let lastTime = 0;
  let elapsed = 0;

  function resize() {
    canvas.width = canvas.clientWidth || window.innerWidth;
    canvas.height = canvas.clientHeight || window.innerHeight;
  }

  function render() {
    if (!running) return;
    requestAnimationFrame(render);

    const newTime = performance.now() / 1000;
    const deltaTime = Math.min(0.05, newTime - (lastTime || newTime));
    lastTime = newTime;
    elapsed += deltaTime;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const baseScale = Math.min(1.18, Math.max(0.55, Math.min(canvas.width, canvas.height) / 520));
    const beat = 1 + 0.055 * Math.sin(elapsed * 3.4);
    const scale = baseScale * beat;

    const amount = particleRate * deltaTime;
    for (let i = 0; i < amount; i++) {
      const pos = pointOnHeart(Math.PI - 2 * Math.PI * Math.random(), scale);
      const dir = pos.clone().length(SETTINGS.particles.velocity * baseScale);
      pool.add(
        canvas.width / 2 + pos.x,
        canvas.height / 2 - pos.y,
        dir.x,
        -dir.y
      );
    }

    pool.update(deltaTime);
    ctx.save();
    pool.draw(ctx, heartImage);
    ctx.restore();
  }

  window.addEventListener("resize", resize);
  resize();

  window.startHeart = () => {
    if (running) return;
    running = true;
    lastTime = performance.now() / 1000;
    canvas.classList.add("visible");
    const namebox = document.querySelector(".namebox");
    if (namebox) {
      setTimeout(() => namebox.classList.add("visible"), 350);
    }
    requestAnimationFrame(render);
  };
})();
