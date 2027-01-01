// All positions are sampled from time relative to midnight, including on late entry.
const TAU = Math.PI * 2;
const { cos, sin, exp, min, max } = Math;
const clamp = x => min(1, max(0, x));
const fract = x => x - Math.floor(x);
const random = i => fract(sin(i * 12.9898 + 8.6) * 43758.5453);
const palette = ['#ffcb57', '#ff415e', '#ff9141', '#fe86ca', '#ffeeba', '#77cdff'];
const stars = Array.from({ length: 165 }, (_, i) => [random(i), random(i + 256), random(i + 562)]);

function sprite(color) {
  const image = document.createElement('canvas');
  image.width = image.height = 64;
  const g = image.getContext('2d');
  const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, '#fff6d9');
  light.addColorStop(.14, color);
  light.addColorStop(.35, color + '68');
  light.addColorStop(1, color + '00');
  g.fillStyle = light;
  g.fillRect(0, 0, 64, 64);
  return image;
}

export function choreography() {
  // Time, x, y, radius (fraction of short edge), palette index, shape.
  const plan = [
    [0, .50, .22, .37, 0], [0, .16, .29, .27, 1], [0, .84, .29, .27, 1],
    [.38, .30, .13, .16, 4], [.48, .7, .13, .16, 4],
    [.88, .07, .47, .26, 0], [.99, .93, .46, .24, 3],
    [1.40, .21, .23, .26, 0, 'mai'], [1.6, .79, .21, .29, 0, 'mai'],
    [2, .51, .08, .27, 1], [2.25, .35, .15, .18, 4], [2.35, .65, .15, .20, 3],
    [3, .12, .18, .34, 1], [3, .88, .18, .34, 1], [3.4, .56, .14, .31, 0, 'mai'],
    [4, .23, .27, .3, 5], [4.1, .74, .24, .24, 0], [4.6, .43, .11, .2, 4]
  ];
  for (let i = 0; i < 6; i++) {
    const x = .03 + i * .085;
    for (const u of [x, 1 - x]) plan.push([5 + .19 * i, u, .42 - i * .065, .18, i % 2]);
  }
  for (let i = 0; i < 14; i++) {
    plan.push([6.6 + i * .27, random(i + 80), .08 + .21 * random(i), .25 + .14 * random(i + 5), i % 3 ? 0 : 4, 'willow']);
  }
  // Alternate sweeping fans, mirrored flowers and long golden willows.
  // Stagger launches across both banks to keep the greeting legible.
  for (let i = 0; i < 200; i++) {
    const at = 10.5 + i * .5;
    const side = i % 2 ? .85 : .15;
    const x = side + .24 * (random(i + 42) - .5);
    const y = .09 + .33 * random(i + 70);
    const color = [0, 1, 3, 4, 5, 2][(Math.floor(i / 8) + i % 3) % 6];
    const shape = i % 8 === 0 ? 'mai' : i % 5 === 0 ? 'willow' : 'round';
    plan.push([at, x, y, .19 + .16 * random(i + 31), color, shape]);
    if (i % 4 === 0) plan.push([at + .12, 1 - x, y, .24, color, shape]);
    if (i % 8 === 2) plan.push([at, .5, .13, .4, i % 16 === 2 ? 0 : 4, 'willow']);
  }
  for (const start of [22, 38, 54, 70, 86, 102, 110, 114]) {
    for (let i = 0; i < 7; i++) {
      const x = .04 + i * .065;
      const y = .35 - i * .043;
      for (const u of [x, 1 - x]) plan.push([start + .2 * i, u, y, .2, i % 2 ? 0 : 1]);
    }
  }
  for (let i = 0; i < 25; i++) {
    const x = .05 + random(i + 90) * .9;
    plan.push([110 + i * .357, x, .08 + random(i) * .24, .28, i % 2 ? 4 : 0, 'willow']);
  }
  for (const x of [.12, .5, .88]) plan.push([118.25, x, .21, .37, 0, 'mai']);
  plan.sort((a, b) => a[0] - b[0]);
  return plan.map(([at, x, y, r, color, shape], index) => {
    const count = Math.round(430 * r);
    const sparks = Array.from({length: count}, (_, i) => {
      const seed = i + index * 233;
      const a = i * 2.4 + .022 * random(seed);
      let length = .64 + random(seed + 17) * .46;
      if (shape === 'mai') length = (.74 + .26 * cos(a * 5 + TAU / 4)) * (.95 + random(seed) * .09);
      if (i % 6 === 0) length *= .52;
      return { x: cos(a) * length, y: sin(a) * length, life: .55 + random(seed + 86) * .5 };
    });
    return { at, x, y, r, color, sparks, willow: shape === 'willow' };
  });
}

export function createSky(canvas, clock) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { draw() {} };
  const small = navigator.hardwareConcurrency <= 4;
  const glows = palette.map(sprite);
  const plan = choreography();
  let width, height, unit, cx, cy, lastTime, lastReduced;
  let stride = small ? 2 : 1, slowFrames = 0;
  function glow(x, y, radius, color, alpha) {
    ctx.globalAlpha = clamp(alpha);
    ctx.drawImage(glows[color], x - radius, y - radius, radius * 2, radius * 2);
  }
  function line(x, y, X, Y) {
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
  }
  function stroke(color, thickness, alpha) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.globalAlpha = clamp(alpha);
    ctx.stroke();
  }
  function arc(radius, from, length, thickness, opacity) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, from, from + length);
    stroke('#ffcf72', thickness, opacity);
  }
  function dust(t, story) {
    for (let i = 0; i < stars.length; i++) {
      const [u,v,k] = stars[i];
      if (story && i % 3) continue;
      const x = width * (u + .021 * sin(.32 * t + i));
      const y = height * (story ? 1 - fract(v + t * (.014 + k * .025)) : .69 * v);
      const brightness = .58 + .42 * sin(i + t * 1.6);
      glow(x, y, (story ? 2.5 : 1) + k * unit * .007, story ? 0 : 4, brightness * (story ? .85 : .65));
    }
  }
  function petals(t) {
    // Individual cupped petals turn edge-on as they spiral down in the foreground.
    for (let i = 0; i < 22; i++) {
      const [u, v, k] = stars[i + 50];
      const phase = t * (.45 + k * .4) + i * 9;
      const x = width * (u + .09 * sin(phase * .58));
      const y = height * fract(v + t * (.026 + k * .034));
      const size = unit * (.006 + .012 * k);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(phase);
      ctx.scale(size, size * (.25 + .74 * Math.abs(sin(phase * 1.6))));
      ctx.globalAlpha = .32 + k * .45;
      ctx.fillStyle = i % 3 ? '#ffb632' : '#ff816c';
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.bezierCurveTo(-.42, -1.08, 1.3, -.8, .87, .04);
      ctx.bezierCurveTo(.99, .66, -.3, .87, -1, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  function rocket(x, y, progress, spread) {
    const p = 1 - (1 - clamp(progress)) ** 2;
    const dx = (x - cx) * spread;
    const dy = y - height * .84;
    const headX = x - dx * (1 - p), headY = y - dy * (1 - p);
    for (let j = 0; j < 35; j++) {
      const f = j / 35;
      const k = min(f * .28, p);
      glow(headX - dx * k + sin(7 * j + p * 2) * f * 3, headY - dy * k,
        max(1.5, unit * .007) * (1 - .55 * f), j % 4 ? 0 : 4, 1 - f);
    }
    glow(headX, headY, unit * .022, 4, .95);
  }
  function countdown(t, reduced) {
    const remaining = Math.ceil(-t);
    const last = remaining <= 10;
    const radius = min(width * (last ? .396 : .435), height * .327);
    const beat = reduced ? 0 : fract(t);
    const origin = -TAU / 4;
    arc(radius, 0, TAU, 1, .4);
    arc(radius * .94, 0, TAU, .8, .22);
    const ticks = last ? remaining * 6 : min(60, remaining);
    ctx.beginPath();
    for (let i = 0; i < ticks; i++) {
      const a = origin + i * TAU / 60;
      const l = radius * (i % 5 === 0 ? 1.075 : 1.032);
      line(cx + cos(a) * radius, cy + sin(a) * radius, cx + cos(a) * l, cy + sin(a) * l);
    }
    stroke('#ffe6a0', max(1, unit * .0023), .86);
    const start = origin + ticks * TAU / 60;
    glow(cx + radius * cos(start), cy + radius * sin(start), unit * .026, 0, .98);
    if (reduced || !last) return;
    const quiet = t > -.35;
    if (!quiet) {
      arc(radius * (1 + beat * .32), 0, TAU, 1.6, (1 - beat) * .65);
      if (remaining === 9) glow(beat * width, height * .82, unit * .29, 0, .5);
      if (remaining === 8) {
        for (let i = 0; i < 82; i++) {
          const theta = (beat + i / 82) * TAU;
          glow(cx + sin(2 * theta) * radius * .5, cy + cos(theta) * radius * .78, unit * .008, 0, .73);
        }
      }
      if (remaining === 4) {
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
          const f = 1 - beat ** .5;
          glow(cx + dx * (radius * .79 + f * (cx - radius * .79)),
            cy + dy * (radius * .79 + f * (cy - radius * .79)), unit * .035, 4, 1);
        }
      }
      const streams = remaining < 7 ? remaining : 2;
      for (let i = 0; i < streams; i++) {
        const a = i * TAU / streams + t * .84;
        arc(radius * 1.1, a, TAU / streams * .42, 1.5, .68);
        glow(cx + radius * 1.1 * cos(a), cy + radius * 1.1 * sin(a), unit * .019, 0, 1);
      }
      for (let i = 0; i < 148; i++) {
        const a = i * 2.4 + beat * .06;
        const l = radius * (.8 + random(i) * .35 + beat ** .6 * .55);
        glow(cx + cos(a) * l, cy + sin(a) * l, unit * .006, i % 2, (1 - beat) * .9);
      }
    }
  }

  function burst(b, t, still) {
    const age = t - b.at;
    const x = b.x * width, y = b.y * height;
    if (age < 0) {
      if (!still && age > -.74 && b.at >= 2) rocket(x, y, 1 + age / .74, .22);
      return;
    }
    const life = b.willow ? 3.8 : 2.15;
    if (age >= life) return;
    const radius = b.r * unit;
    const flash = exp(-age * 5);
    glow(x, y, radius * 1.6, b.color, flash * .65);
    glow(x, y, radius * .39, 4, flash);
    const p = 1 - exp(-age * 2.75);
    const gravity = (b.willow ? .066 : .042) * unit;
    const dy = gravity * age * age;
    const tailAge = max(0, age - (b.willow ? .49 : .23));
    const tail = 1 - exp(-tailAge * 2.75);
    const tailY = gravity * tailAge * tailAge;
    const fade = 1 - age / life;
    ctx.beginPath();
    for (let i = 0; i < b.sparks.length; i += stride) {
      const spark = b.sparks[i];
      const f = spark.life - age / life;
      if (f <= 0) continue;
      const dx = spark.x * radius, sy = spark.y * radius;
      const px = x + dx * p, py = y + sy * p + dy;
      if (py > height * .82) continue;
      line(px, py, x + dx * tail, y + sy * tail + tailY);
      const brightness = clamp(f * 2.7) * (.72 + .28 * sin(i + age * 22));
      glow(px, py, max(2.8, unit * .008 * spark.life), i % 5 ? b.color : 4, brightness);
    }
    stroke(palette[b.color], max(.8, unit * .0016), fade * .79);
    // Echo the same shell in short horizontal ripples below the quay.
    ctx.beginPath();
    for (let i = 0; i < 19; i++) {
      const px = x + radius * .48 * sin(i * 8 + 3 * age);
      const py = height * (.907 + .0049 * i);
      line(px, py, px + radius * .19 * random(i), py);
    }
    stroke(palette[b.color], 1.5, fade * .65);
    glow(x, .88 * height, radius * .98, b.color, flash * .46);
  }
  function draw(ms, still) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w; height = h; unit = min(w, h); cx = w * .5; cy = h * .42;
      const ratio = min(devicePixelRatio || 1, small ? 1.15 : 1.75, Math.sqrt(2900000 / (w * h)));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
    } else if (still && lastReduced && ms >= clock.greetingMs && lastTime >= clock.greetingMs) return;
    if (ms >= clock.greetingMs && ms < clock.endMs) {
      slowFrames = ms - lastTime > 40 ? slowFrames + 1 : max(0, slowFrames - 1);
    } else slowFrames = 0;
    if (slowFrames > 12) {
      stride = min(3, stride + 1);
      slowFrames = 0;
    }
    lastTime = ms;
    lastReduced = still;
    const t = ms / 1000;
    ctx.clearRect(0, 0, w, h);
    dust(still ? 0 : t < 0 ? min(t, -.35) : t, t < -300);
    if (t < -7 && !still) petals(min(t, -11));
    if (t >= -120 && t < -60 && !still) {
      const r = min(width * .435, height * .327);
      const progress = (120 + t) / 60;
      for (let i = 0; i < 60; i++) {
        const a = i * TAU / 60;
        const distance = r * (1 + (1 - progress) * (.32 + random(i) * .48));
        glow(cx + cos(a) * distance, cy + sin(a) * distance, 4, 0, progress);
      }
    }
    if (t >= -60 && t < 0) countdown(t, still);
    if (ms >= clock.greetingMs) {
      const time = still ? 1.98 : (ms - clock.greetingMs) / 1000;
      for (const event of plan) {
        if (event.at > time + .74) break;
        if (event.at > time - 3.8) burst(event, time, still);
      }
      if (time < 1.3) arc(unit * (.07 + time * .7), 0, TAU, 3, 1 - time / 1.3);
      if (time > 9 && time < 21) {
        for (const [x,y,k] of stars) {
          glow(width * x, height * fract(y + time * .15), 2 + k * 4, 0, clamp((21 - time) / 4) * (.6 + .4 * sin(time * 6 + x * 62)));
        }
      }
    }
  }
  return { draw };
}
