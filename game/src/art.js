// Brine & Bloom — procedural vector art. Every creature, card icon and backdrop is
// drawn with canvas paths at runtime: no image files, no borrowed art.

export const W = 1280, H = 720;
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
export function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } }
function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function limb(c, x1, y1, x2, y2, x3, y3, w, col) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(x2, y2, x3, y3); c.stroke();
}
// deterministic pseudo-random from a seed, so scenery is stable between frames
export function srand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** The drowned glass conservatory: dome ribs, god-rays, arches, coral floor, bubbles. */
export function drawBackdrop(c, t, variant = 0) {
  const g = c.createLinearGradient(0, 0, 0, H);
  const hues = [[196, 72, 16], [210, 68, 13], [262, 55, 14], [170, 60, 12]];
  const [hh, hs] = hues[variant % hues.length];
  g.addColorStop(0, hsl(hh, hs, 26)); g.addColorStop(0.45, hsl(hh, hs, 15)); g.addColorStop(1, hsl(hh + 12, hs, 7));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // surface light + god rays
  const sun = c.createRadialGradient(640, -140, 40, 640, -140, 760);
  sun.addColorStop(0, 'rgba(190,255,230,0.55)'); sun.addColorStop(1, 'rgba(190,255,230,0)');
  c.fillStyle = sun; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 180 + i * 155 + Math.sin(t * 0.24 + i * 1.7) * 26;
    const rg = c.createLinearGradient(x, 0, x + 130, H);
    rg.addColorStop(0, 'rgba(160,240,215,0.13)'); rg.addColorStop(1, 'rgba(160,240,215,0)');
    c.fillStyle = rg; poly(c, [[x, 0], [x + 62, 0], [x + 210, H], [x + 40, H]], rg);
  }
  c.restore();
  // glass dome ribs
  c.strokeStyle = 'rgba(170,225,220,0.20)'; c.lineWidth = 3;
  for (let i = -4; i <= 4; i++) {
    c.beginPath(); c.ellipse(640, 640, 260 + Math.abs(i) * 150, 700, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  }
  for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(640, 640, 980, 180 + i * 165, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); }
  // distant arches + broken columns (parallax silhouettes)
  const rnd = srand(1234 + variant * 77);
  c.fillStyle = hsl(hh, 55, 10, 0.85);
  for (let i = 0; i < 6; i++) {
    const x = i * 235 - 40, ah = 300 + rnd() * 130;
    c.fillRect(x, H - 210 - ah, 34, ah + 210); c.fillRect(x + 150, H - 210 - ah, 34, ah + 210);
    c.beginPath(); c.arc(x + 92, H - 210 - ah, 92, Math.PI, 0); c.lineWidth = 30; c.strokeStyle = hsl(hh, 55, 10, 0.85); c.stroke();
  }
  // hanging kelp curtains
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, len = 90 + rnd() * 240, sway = Math.sin(t * 0.7 + i) * 12;
    c.strokeStyle = hsl(150 + rnd() * 40, 55, 22 + rnd() * 14, 0.75); c.lineWidth = 5 + rnd() * 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, -6);
    c.bezierCurveTo(x + sway, len * 0.4, x - sway, len * 0.7, x + sway * 1.6, len); c.stroke();
    ellipse(c, x + sway * 1.6, len, 7, 13, hsl(140, 60, 30, 0.8), sway * 0.03);
  }
  // sandy floor with caustic ripples
  const fg = c.createLinearGradient(0, 545, 0, H);
  fg.addColorStop(0, hsl(42, 38, 24)); fg.addColorStop(1, hsl(35, 42, 12));
  c.fillStyle = fg; c.beginPath(); c.moveTo(0, 585);
  for (let x = 0; x <= W; x += 80) c.quadraticCurveTo(x + 40, 568 + Math.sin(x * 0.02 + variant) * 12, x + 80, 585);
  c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.strokeStyle = 'rgba(255,240,190,0.10)'; c.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = (i * 173 + Math.sin(t * 0.8 + i * 2.1) * 22) % W, y = 600 + (i * 37) % 105;
    c.beginPath(); c.ellipse(x, y, 34 + (i % 4) * 13, 5, 0, 0, 7); c.stroke();
  }
  // coral + anemone garden along the floor
  const r2 = srand(555 + variant * 31);
  for (let i = 0; i < 34; i++) {
    const x = r2() * W, y = 592 + r2() * 112, s = 0.5 + r2() * 1.1, hue = [350, 18, 320, 160, 45][i % 5];
    if (i % 3 === 0) { // branching coral
      c.strokeStyle = hsl(hue, 70, 52, 0.9); c.lineCap = 'round';
      for (let b = 0; b < 5; b++) {
        c.lineWidth = (6 - b) * s;
        limb(c, x, y, x + (b - 2) * 9 * s, y - 22 * s, x + (b - 2) * 17 * s + Math.sin(t + b) * 2, y - (38 + (b % 3) * 12) * s, (6 - b) * s, hsl(hue, 72, 48 + b * 5, 0.92));
      }
    } else if (i % 3 === 1) { // anemone
      for (let b = 0; b < 9; b++) {
        const a = -Math.PI / 2 + (b - 4) * 0.32, wob = Math.sin(t * 2.2 + b + i) * 4;
        limb(c, x, y, x + Math.cos(a) * 12 * s, y + Math.sin(a) * 12 * s, x + Math.cos(a) * 24 * s + wob, y + Math.sin(a) * 24 * s, 4 * s, hsl(hue, 80, 62, 0.9));
        circle(c, x + Math.cos(a) * 24 * s + wob, y + Math.sin(a) * 24 * s, 3.4 * s, hsl(hue, 90, 78));
      }
    } else { // sea grass tuft
      for (let b = 0; b < 6; b++) {
        const sway = Math.sin(t * 1.4 + i + b) * 7;
        limb(c, x + (b - 3) * 4, y, x + (b - 3) * 6 + sway * 0.5, y - 26 * s, x + (b - 3) * 8 + sway, y - 48 * s, 3.4 * s, hsl(145, 62, 34 + b * 4, 0.9));
      }
    }
  }
  // drifting plankton motes + rising bubbles
  for (let i = 0; i < 70; i++) {
    const x = (i * 197.3 + t * (6 + i % 5)) % W, y = (i * 89.7 + Math.sin(t + i) * 14 + H) % H;
    circle(c, x, y, 1 + (i % 3) * 0.7, `rgba(210,255,240,${0.10 + (i % 4) * 0.05})`);
  }
  for (let i = 0; i < 16; i++) {
    const x = (i * 263.7) % W + Math.sin(t * 1.6 + i * 2) * 9;
    const y = H - ((t * (26 + i * 3) + i * 137) % (H + 40));
    c.strokeStyle = 'rgba(200,245,255,0.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(x, y, 2.5 + (i % 4) * 1.6, 0, 7); c.stroke();
    circle(c, x - 1.5, y - 1.5, 1.1, 'rgba(255,255,255,0.8)');
  }
  // vignette
  const v = c.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,8,14,0.55)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

/** The three divers. Drawn facing right, ~190px tall, feet at (x,y). */
export function drawHero(c, heroId, x, y, t, opts = {}) {
  const bob = Math.sin(t * 2.1) * 4, hurt = opts.hurt || 0, lunge = opts.lunge || 0;
  c.save(); c.translate(x + lunge, y + bob);
  ellipse(c, 0, 6 - bob, 58, 12, 'rgba(0,0,0,0.35)');
  const suit = heroId === 'sable' ? '#7a3b2e' : heroId === 'mycel' ? '#4a3566' : '#1f5c50';
  const trim = heroId === 'sable' ? '#ffb35c' : heroId === 'mycel' ? '#c792ff' : '#57d9a3';
  // legs / fins
  limb(c, -8, -62, -20, -30, -30, -2 + Math.sin(t * 3) * 4, 15, suit);
  limb(c, 12, -62, 22, -32, 34, -4 + Math.cos(t * 3) * 4, 15, suit);
  poly(c, [[-30, -6], [-58, 2], [-30, 8]], trim); poly(c, [[34, -8], [62, -2], [34, 6]], trim);
  // torso with belt + tank
  const tg = c.createLinearGradient(-30, -150, 34, -50);
  tg.addColorStop(0, hsl(heroId === 'sable' ? 16 : heroId === 'mycel' ? 268 : 165, 45, 34));
  tg.addColorStop(1, suit);
  rr(c, -30, -148, 62, 92, 24); c.fillStyle = tg; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.14)'; rr(c, -24, -144, 16, 80, 8); c.fill();
  rr(c, -46, -146, 20, 74, 9); c.fillStyle = '#b8c4c9'; c.fill();
  rr(c, -46, -146, 20, 16, 8); c.fillStyle = '#e8b64c'; c.fill();
  c.fillStyle = '#3a2c1c'; c.fillRect(-30, -74, 62, 11);
  circle(c, 2, -68, 7, '#e8b64c');
  // arms: back arm holds lantern / shears / staff by hero
  limb(c, -24, -132, -48, -102, -40, -70 + Math.sin(t * 2.4) * 5, 13, suit);
  limb(c, 26, -132, 54, -112, 66, -84 + Math.cos(t * 2.4) * 5, 13, suit);
  circle(c, 66, -84 + Math.cos(t * 2.4) * 5, 9, '#e8b48c');
  if (heroId === 'wren') { // pruning shears
    c.save(); c.translate(66, -84 + Math.cos(t * 2.4) * 5); c.rotate(-0.5 + Math.sin(t * 2.4) * 0.12);
    poly(c, [[0, 0], [44, -13], [47, -4], [6, 4]], '#d7e6ea'); poly(c, [[0, 2], [42, 14], [45, 5], [6, -2]], '#aebfc6');
    circle(c, 2, 1, 5, '#e8b64c'); c.restore();
    // potted sprout on the back tank
    limb(c, -36, -146, -38, -168, -30, -182, 4, '#57d9a3');
    ellipse(c, -40, -178, 12, 6, '#57d9a3', -0.6); ellipse(c, -20, -184, 12, 6, '#8affd1', 0.5);
  } else if (heroId === 'sable') { // harpoon
    c.save(); c.translate(66, -84 + Math.cos(t * 2.4) * 5); c.rotate(-0.32);
    c.fillStyle = '#8a5a33'; c.fillRect(-14, -3, 74, 6);
    poly(c, [[60, -9], [92, 0], [60, 9], [68, 0]], '#d7e6ea');
    c.strokeStyle = 'rgba(240,220,180,0.8)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-40, 26, -58, 8); c.stroke(); c.restore();
    // captain hat
    poly(c, [[-26, -196], [30, -196], [22, -212], [-16, -212]], '#2c2118');
    c.fillStyle = '#e8b64c'; c.fillRect(-26, -200, 56, 5);
  } else { // spore staff + veil
    c.save(); c.translate(66, -84 + Math.cos(t * 2.4) * 5); c.rotate(0.18);
    c.fillStyle = '#5a4370'; c.fillRect(-3, -86, 6, 118);
    circle(c, 0, -96, 15, 'rgba(199,146,255,0.35)'); circle(c, 0, -96, 9, '#c792ff');
    circle(c, -3, -99, 3, '#fff'); c.restore();
    for (let i = 0; i < 7; i++) { // drifting spores
      const a = t * 0.9 + i * 0.9;
      circle(c, Math.cos(a) * (44 + i * 3), -150 + Math.sin(a * 1.3) * 42, 2.6, 'rgba(199,146,255,0.75)');
    }
  }
  // brass diving helmet with glass porthole
  const hg = c.createRadialGradient(-8, -188, 6, 2, -172, 46);
  hg.addColorStop(0, '#ffe6a3'); hg.addColorStop(0.55, '#c9973f'); hg.addColorStop(1, '#7d5a20');
  circle(c, 2, -172, 37, hg);
  circle(c, 10, -172, 24, '#123a44');
  const gg = c.createRadialGradient(4, -182, 3, 10, -172, 24);
  gg.addColorStop(0, 'rgba(190,255,240,0.85)'); gg.addColorStop(1, 'rgba(30,110,120,0.25)');
  circle(c, 10, -172, 24, gg);
  circle(c, 6, -168, 9, '#e8b48c'); // face
  circle(c, 10, -170, 2.2, '#223'); circle(c, 17, -170, 2.2, '#223');
  c.strokeStyle = '#223'; c.lineWidth = 1.8;
  c.beginPath(); c.arc(12, -162, 5, 0.2, Math.PI - 0.6); c.stroke();
  c.strokeStyle = '#8a6425'; c.lineWidth = 5; c.beginPath(); c.arc(10, -172, 26, 0, 7); c.stroke();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circle(c, 10 + Math.cos(a) * 26, -172 + Math.sin(a) * 26, 3, '#5e431a'); }
  circle(c, -30, -158, 8, '#a87c2e'); // side valve
  if (hurt > 0) { c.globalAlpha = hurt * 0.55; circle(c, 0, -110, 92, '#ff4040'); c.globalAlpha = 1; }
  c.restore();
}

/** Enemies by kind. Feet/base at (x,y), scale s (~1 normal, 1.5 elite, 2.1 boss). */
export function drawEnemy(c, kind, hue, x, y, t, s = 1, opts = {}) {
  c.save(); c.translate(x + (opts.lunge || 0), y); c.scale(s, s);
  const bob = Math.sin(t * 2 + x * 0.01) * 4;
  ellipse(c, 0, 6, 62, 12, 'rgba(0,0,0,0.38)');
  const body = hsl(hue, 58, 42), dark = hsl(hue, 55, 26), light = hsl(hue, 75, 62), glow = hsl(hue, 95, 72);
  const eyes = (ex, ey, gap, r = 4.5, col = '#ffe66d') => {
    circle(c, ex - gap, ey, r + 2.4, 'rgba(0,0,0,0.45)');
    circle(c, ex + gap, ey, r + 2.4, 'rgba(0,0,0,0.45)');
    circle(c, ex - gap, ey, r, col); circle(c, ex + gap, ey, r, col);
    circle(c, ex - gap, ey, r * 0.45, '#14100a'); circle(c, ex + gap, ey, r * 0.45, '#14100a');
  };
  c.translate(0, bob * 0.4);
  switch (kind) {
    case 'crab': case 'king': {
      for (let i = 0; i < 4; i++) {
        limb(c, -34, -26, -66, -14 - i * 4, -80, 2 - i * 2, 8, dark);
        limb(c, 34, -26, 66, -14 - i * 4, 80, 2 - i * 2, 8, dark);
      }
      const cg = c.createRadialGradient(-14, -78, 8, 0, -52, 74);
      cg.addColorStop(0, light); cg.addColorStop(1, dark);
      ellipse(c, 0, -50, 62, 40, cg);
      for (let i = 0; i < 7; i++) poly(c, [[-48 + i * 16, -82], [-40 + i * 16, -102 - (i % 2) * 8], [-32 + i * 16, -80]], dark);
      // barnacle clusters
      for (let i = 0; i < 9; i++) { const bx = -44 + (i * 37) % 88, by = -78 + (i * 23) % 40; circle(c, bx, by, 6, '#e8dcc0'); circle(c, bx, by, 2.6, '#8a7a5c'); }
      // great claws
      for (const dir of [-1, 1]) {
        const open = 0.35 + Math.sin(t * 3 + dir) * 0.14;
        limb(c, dir * 44, -48, dir * 74, -62, dir * 84, -84, 15, body);
        c.save(); c.translate(dir * 88, -92); c.rotate(dir * -0.4);
        ellipse(c, 0, -12, 17, 26, light, dir * open); ellipse(c, dir * 8, 8, 14, 21, body, dir * -open);
        c.restore();
      }
      limb(c, -12, -84, -16, -106, -18, -116, 5, dark); limb(c, 12, -84, 16, -106, 18, -116, 5, dark);
      eyes(0, -118, 18, 6);
      if (kind === 'king') { // barnacle crown + sceptre
        poly(c, [[-30, -126], [-30, -152], [-15, -136], [0, -160], [15, -136], [30, -152], [30, -126]], '#e8b64c');
        circle(c, 0, -140, 6, '#ff5c7a');
      }
      break;
    }
    case 'eel': {
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = hsl(hue, 65, 30 + i * 12, 0.9); c.lineWidth = 26 - i * 6;
        c.beginPath(); c.moveTo(-78, -8 + i * 3);
        c.bezierCurveTo(-30, -66 - Math.sin(t * 3) * 10, 26, -14, 52, -86 + Math.cos(t * 3) * 8);
        c.stroke();
      }
      ellipse(c, 62, -94, 27, 19, light, -0.5);
      poly(c, [[82, -106], [108, -94], [80, -80]], body); // jaw
      for (let i = 0; i < 5; i++) poly(c, [[84 + i * 5, -92], [87 + i * 5, -82], [90 + i * 5, -92]], '#fff');
      eyes(58, -102, 10, 4, '#bffcff');
      for (let i = 0; i < 6; i++) circle(c, -50 + i * 20, -44 - Math.sin(i * 1.4 + t * 3) * 16, 3.4, glow);
      break;
    }
    case 'jelly': case 'abbess': {
      const pulse = 1 + Math.sin(t * 2.6) * 0.06;
      c.save(); c.scale(pulse, 2 - pulse > 1.06 ? 1 : 1 / pulse);
      const jg = c.createRadialGradient(-14, -128, 8, 0, -92, 84);
      jg.addColorStop(0, hsl(hue, 90, 82, 0.95)); jg.addColorStop(0.6, hsl(hue, 80, 58, 0.85)); jg.addColorStop(1, hsl(hue, 70, 40, 0.75));
      c.beginPath(); c.arc(0, -88, 56, Math.PI, 0);
      c.quadraticCurveTo(40, -64, 20, -74); c.quadraticCurveTo(0, -60, -20, -74); c.quadraticCurveTo(-40, -64, -56, -88);
      c.fillStyle = jg; c.fill();
      ellipse(c, 0, -104, 26, 20, hsl(hue, 95, 78, 0.8)); // inner glow organ
      eyes(0, -96, 15, 5, '#fff');
      c.restore();
      for (let i = 0; i < 9; i++) {
        const tx = -44 + i * 11, sway = Math.sin(t * 2.4 + i * 1.3) * 13;
        limb(c, tx, -72, tx + sway * 0.5, -38, tx + sway, -4 - (i % 3) * 7, 5, hsl(hue, 80, 60, 0.85));
        circle(c, tx + sway, -4 - (i % 3) * 7, 4, glow);
      }
      if (kind === 'abbess') { // glass mitre + crozier
        poly(c, [[-24, -138], [0, -196], [24, -138]], 'rgba(190,240,255,0.55)');
        c.strokeStyle = '#e8b64c'; c.lineWidth = 4; c.beginPath(); c.moveTo(-24, -138); c.lineTo(0, -196); c.lineTo(24, -138); c.stroke();
        circle(c, 0, -162, 7, '#ffe66d');
        limb(c, 58, -30, 66, -96, 58, -150, 6, '#c9973f');
        c.beginPath(); c.arc(48, -158, 13, -0.4, 4.4); c.strokeStyle = '#e8b64c'; c.lineWidth = 6; c.stroke();
      }
      break;
    }
    case 'golem': case 'knight': {
      limb(c, -26, -58, -34, -28, -36, -2, 22, dark); limb(c, 26, -58, 34, -28, 36, -2, 22, dark);
      const bg = c.createLinearGradient(-52, -168, 52, -50);
      bg.addColorStop(0, hsl(hue, 40, 46)); bg.addColorStop(1, hsl(hue, 45, 24));
      rr(c, -54, -164, 108, 112, 26); c.fillStyle = bg; c.fill();
      // coral growths + cracks
      for (let i = 0; i < 8; i++) {
        const cx = -44 + (i * 29) % 92, cy = -160 + (i * 41) % 96;
        circle(c, cx, cy, 5 + (i % 3) * 3, hsl([350, 45, 160][i % 3], 75, 58, 0.9));
      }
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(-30, -150); c.lineTo(-12, -118); c.lineTo(-26, -88); c.moveTo(34, -140); c.lineTo(18, -104); c.stroke();
      limb(c, -52, -146, -86, -104, -78, -58, 24, body); limb(c, 52, -146, 86, -110, 80, -64 + Math.sin(t * 2) * 6, 24, body);
      circle(c, -78, -52, 19, dark); circle(c, 80, -58 + Math.sin(t * 2) * 6, 19, dark);
      rr(c, -30, -206, 60, 50, 16); c.fillStyle = hsl(hue, 42, 36); c.fill();
      eyes(0, -184, 14, 5.5, glow);
      c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, -16, -168, 32, 7, 3); c.fill();
      if (kind === 'knight') { // barnacle shield + lance
        poly(c, [[-96, -150], [-52, -150], [-52, -84], [-74, -58], [-96, -84]], '#c8b490');
        poly(c, [[-90, -142], [-58, -142], [-58, -88], [-74, -68], [-90, -88]], hsl(hue, 55, 44));
        circle(c, -74, -112, 9, '#e8dcc0');
        limb(c, 80, -70, 104, -120, 122, -176, 7, '#8a5a33');
        poly(c, [[122, -176], [134, -206], [112, -186]], '#d7e6ea');
        poly(c, [[-8, -206], [10, -238], [22, -206]], '#ff5c5c'); // plume
      } else { // kelp hair
        for (let i = 0; i < 6; i++) limb(c, -24 + i * 10, -204, -30 + i * 12, -226, -24 + i * 12 + Math.sin(t * 2 + i) * 6, -240, 5, hsl(145, 60, 36));
      }
      break;
    }
    case 'sailor': case 'wraith': {
      const ghost = kind === 'wraith';
      c.globalAlpha = ghost ? 0.88 : 1;
      // tattered coat / spectral tail
      const cg2 = c.createLinearGradient(0, -170, 0, 0);
      cg2.addColorStop(0, hsl(hue, 45, ghost ? 52 : 34)); cg2.addColorStop(1, hsl(hue, 50, 16, ghost ? 0.35 : 1));
      c.beginPath(); c.moveTo(-34, -150); c.quadraticCurveTo(0, -172, 34, -150);
      c.lineTo(42, -30);
      for (let i = 0; i < 6; i++) c.lineTo(34 - i * 14, -6 - (i % 2) * 20 - Math.sin(t * 3 + i) * 5);
      c.lineTo(-42, -30); c.closePath(); c.fillStyle = cg2; c.fill();
      limb(c, -30, -138, -62, -104, -56, -66 + Math.sin(t * 2.6) * 7, 14, hsl(hue, 45, 30));
      limb(c, 30, -138, 62, -112, 72, -80 + Math.cos(t * 2.6) * 7, 14, hsl(hue, 45, 30));
      if (!ghost) { // cutlass
        c.save(); c.translate(72, -80 + Math.cos(t * 2.6) * 7); c.rotate(-0.7);
        c.fillStyle = '#d7e6ea'; c.fillRect(0, -3, 58, 6); poly(c, [[58, -3], [74, 2], [58, 5]], '#d7e6ea');
        circle(c, -2, 1, 7, '#e8b64c'); c.restore();
      }
      circle(c, 0, -178, 27, ghost ? hsl(hue, 60, 72) : '#c9d6c2');
      eyes(0, -182, 10, 4.6, ghost ? '#0b2a3a' : '#ffe66d');
      c.strokeStyle = 'rgba(10,20,26,0.8)'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, -162, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); // grim mouth
      if (!ghost) { poly(c, [[-34, -196], [34, -196], [24, -214], [-24, -214]], '#24303c'); c.fillStyle = '#e8b64c'; c.fillRect(-34, -199, 68, 4); }
      else for (let i = 0; i < 5; i++) limb(c, -20 + i * 10, -200, -26 + i * 13, -224, -18 + i * 11 + Math.sin(t * 2.4 + i) * 7, -240, 5, hsl(hue, 70, 62, 0.8));
      c.globalAlpha = 1;
      break;
    }
    case 'moth': {
      const flap = Math.sin(t * 9) * 0.5;
      for (const dir of [-1, 1]) {
        c.save(); c.translate(dir * 8, -104); c.rotate(dir * (-0.5 - flap * 0.55));
        ellipse(c, dir * 46, -16, 52, 27, hsl(hue, 65, 52, 0.92), dir * -0.35);
        ellipse(c, dir * 40, 20, 38, 20, hsl(hue, 60, 40, 0.92), dir * 0.3);
        circle(c, dir * 66, -24, 11, hsl(hue + 60, 90, 70)); circle(c, dir * 66, -24, 5, '#241433');
        c.restore();
      }
      ellipse(c, 0, -88, 19, 44, hsl(hue, 45, 30));
      for (let i = 0; i < 4; i++) c.fillStyle = hsl(hue, 70, 55, 0.7), c.fillRect(-17, -112 + i * 20, 34, 7);
      circle(c, 0, -136, 19, hsl(hue, 50, 38));
      eyes(0, -140, 9, 5, '#ffd6ff');
      limb(c, -8, -152, -26, -176, -38, -182, 4, dark); limb(c, 8, -152, 26, -176, 38, -182, 4, dark);
      circle(c, -38, -182, 5, glow); circle(c, 38, -182, 5, glow);
      for (let i = 0; i < 8; i++) circle(c, Math.sin(t * 1.8 + i * 2.4) * 58, -70 - (i * 17 + t * 14) % 90, 2.6, hsl(hue, 90, 78, 0.8));
      break;
    }
    case 'angler': {
      ellipse(c, 0, -72, 58, 52, body);
      ellipse(c, 6, -58, 40, 34, light);
      // huge jaw with needle teeth
      c.beginPath(); c.arc(18, -76, 38, -0.5, 1.15); c.lineTo(18, -76); c.fillStyle = '#5c1f2e'; c.fill();
      for (let i = 0; i < 9; i++) { const a = -0.45 + i * 0.19; poly(c, [[18 + Math.cos(a) * 36, -76 + Math.sin(a) * 36], [18 + Math.cos(a) * 20, -76 + Math.sin(a) * 20], [18 + Math.cos(a + 0.1) * 36, -76 + Math.sin(a + 0.1) * 36]], '#fff6e0'); }
      eyes(-16, -108, 13, 5, '#fff3b0');
      // lure + nun veil
      limb(c, -6, -120, 26, -168, 58, -158 + Math.sin(t * 2.8) * 7, 5, dark);
      const lg = c.createRadialGradient(58, -158 + Math.sin(t * 2.8) * 7, 2, 58, -158 + Math.sin(t * 2.8) * 7, 34);
      lg.addColorStop(0, 'rgba(255,240,170,0.95)'); lg.addColorStop(1, 'rgba(255,220,120,0)');
      circle(c, 58, -158 + Math.sin(t * 2.8) * 7, 34, lg);
      circle(c, 58, -158 + Math.sin(t * 2.8) * 7, 8, '#ffeeb0');
      poly(c, [[-52, -96], [-30, -150], [6, -128], [-16, -88]], hsl(hue, 30, 88, 0.92)); // wimple
      poly(c, [[-46, -40], [-84, -66], [-78, -18]], dark); // fin
      break;
    }
    case 'hydra': {
      ellipse(c, 0, -44, 56, 40, dark);
      for (let i = 0; i < 3; i++) {
        const hx = -44 + i * 44, hy = -138 - (i === 1 ? 30 : 0) + Math.sin(t * 2.4 + i * 2) * 8;
        limb(c, hx * 0.5, -66, hx, -104, hx, hy + 16, 17, body);
        ellipse(c, hx, hy, 24, 17, light, (i - 1) * 0.25);
        poly(c, [[hx + 16, hy - 6], [hx + 40, hy + 2], [hx + 14, hy + 10]], body);
        for (let k = 0; k < 4; k++) poly(c, [[hx + 20 + k * 5, hy + 2], [hx + 22 + k * 5, hy + 10], [hx + 25 + k * 5, hy + 2]], '#fff');
        circle(c, hx + 4, hy - 6, 4.4, '#ffe66d'); circle(c, hx + 4, hy - 6, 2, '#14100a');
        for (let k = 0; k < 4; k++) limb(c, hx - 12 + k * 7, hy - 14, hx - 16 + k * 8, hy - 30, hx - 10 + k * 8 + Math.sin(t * 3 + k) * 4, hy - 40, 3.6, hsl(145, 62, 40));
      }
      for (let i = 0; i < 10; i++) circle(c, -44 + (i * 23) % 90, -66 + (i * 17) % 36, 4, hsl(120, 65, 55, 0.85));
      break;
    }
    case 'hound': {
      ellipse(c, -4, -66, 66, 36, body);
      for (const [lx, ph] of [[-44, 0], [-24, 2], [30, 1], [50, 3]])
        limb(c, lx, -44, lx - 4, -22, lx + Math.sin(t * 4 + ph) * 6, -2, 13, dark);
      poly(c, [[-64, -84], [-104, -118 + Math.sin(t * 5) * 10], [-58, -58]], dark); // tail
      ellipse(c, 62, -96, 32, 24, light, -0.25);
      poly(c, [[84, -108], [122, -90], [82, -76]], body); // snout
      for (let i = 0; i < 6; i++) poly(c, [[88 + i * 6, -88], [91 + i * 6, -76], [94 + i * 6, -88]], '#fff');
      poly(c, [[44, -114], [36, -148], [60, -122]], dark); poly(c, [[66, -118], [66, -152], [84, -120]], dark);
      eyes(66, -104, 11, 5, '#ffdf6b');
      c.strokeStyle = '#e8b64c'; c.lineWidth = 7; c.beginPath(); c.arc(40, -88, 24, -0.6, 1.7); c.stroke(); // collar
      for (let i = 0; i < 6; i++) poly(c, [[-52 + i * 18, -96], [-44 + i * 18, -120 - (i % 2) * 9], [-36 + i * 18, -94]], hsl(hue, 70, 58));
      break;
    }
    case 'curator': {
      // towering robed figure, glass dome head full of specimens, many arms
      const rg = c.createLinearGradient(0, -300, 0, 0);
      rg.addColorStop(0, hsl(hue, 48, 34)); rg.addColorStop(1, hsl(hue, 55, 13));
      c.beginPath(); c.moveTo(-46, -238); c.quadraticCurveTo(0, -262, 46, -238);
      c.lineTo(72, -16);
      for (let i = 0; i < 7; i++) c.lineTo(60 - i * 20, -2 - (i % 2) * 17 - Math.sin(t * 2.6 + i) * 4);
      c.lineTo(-72, -16); c.closePath(); c.fillStyle = rg; c.fill();
      c.strokeStyle = hsl(hue, 80, 66, 0.65); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-46, -238); c.quadraticCurveTo(0, -150, -58, -24); c.moveTo(46, -238); c.quadraticCurveTo(0, -150, 58, -24); c.stroke();
      // specimen jars on the robe
      for (let i = 0; i < 5; i++) {
        const jx = -42 + i * 21, jy = -96 - (i % 2) * 44;
        rr(c, jx - 8, jy - 15, 16, 30, 6); c.fillStyle = 'rgba(170,235,225,0.35)'; c.fill();
        circle(c, jx, jy + Math.sin(t * 2 + i * 2) * 4, 5, hsl([350, 160, 45, 300, 200][i], 85, 66));
      }
      // four arms with catalogue tools
      limb(c, -42, -216, -92, -178, -102, -128 + Math.sin(t * 2.2) * 8, 15, hsl(hue, 45, 28));
      limb(c, 42, -216, 92, -186, 104, -140 + Math.cos(t * 2.2) * 8, 15, hsl(hue, 45, 28));
      limb(c, -44, -176, -88, -140, -84, -96 + Math.cos(t * 2.7) * 7, 13, hsl(hue, 45, 24));
      limb(c, 44, -176, 86, -146, 88, -104 + Math.sin(t * 2.7) * 7, 13, hsl(hue, 45, 24));
      circle(c, -102, -128 + Math.sin(t * 2.2) * 8, 10, '#c9d6c2');
      circle(c, 104, -140 + Math.cos(t * 2.2) * 8, 10, '#c9d6c2');
      // magnifier + quill
      c.strokeStyle = '#e8b64c'; c.lineWidth = 5;
      c.beginPath(); c.arc(-112, -152 + Math.sin(t * 2.2) * 8, 19, 0, 7); c.stroke();
      circle(c, -112, -152 + Math.sin(t * 2.2) * 8, 17, 'rgba(190,245,255,0.28)');
      poly(c, [[104, -140 + Math.cos(t * 2.2) * 8], [142, -196], [128, -132]], '#f2ead8');
      // glass dome head: brain-coral + floating eyes
      circle(c, 0, -282, 47, 'rgba(170,235,225,0.20)');
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + t * 0.35;
        circle(c, Math.cos(a) * 24, -282 + Math.sin(a * 1.4) * 20, 11 - (i % 3) * 2, hsl(330 + i * 8, 70, 58, 0.9));
      }
      eyes(0, -288, 15, 6.5, '#ffe66d');
      c.strokeStyle = '#c9973f'; c.lineWidth = 6; c.beginPath(); c.arc(0, -282, 48, 0, 7); c.stroke();
      rr(c, -34, -240, 68, 13, 5); c.fillStyle = '#8a6425'; c.fill();
      poly(c, [[-20, -330], [-14, -356], [-4, -336], [4, -362], [14, -336], [22, -354], [24, -328]], '#e8b64c');
      break;
    }
    default: ellipse(c, 0, -70, 52, 58, body), eyes(0, -92, 16);
  }
  if (opts.hurt > 0) { c.globalAlpha = opts.hurt * 0.5; circle(c, 0, -90, 96, '#ff4040'); c.globalAlpha = 1; }
  if (opts.block > 0) { // translucent shell ring
    c.strokeStyle = 'rgba(140,220,255,0.75)'; c.lineWidth = 4;
    c.setLineDash([14, 10]); c.lineDashOffset = -t * 30;
    c.beginPath(); c.ellipse(0, -92, 88, 104, 0, 0, 7); c.stroke(); c.setLineDash([]);
  }
  c.restore();
}

/** Small pictogram icons for cards, relics, nodes and intents. Drawn centred at (x,y), radius r. */
export function drawIcon(c, icon, x, y, r, hue = 200, ink = null) {
  c.save(); c.translate(x, y); c.scale(r / 20, r / 20);
  const col = ink || hsl(hue, 82, 68), dark = hsl(hue, 55, 30);
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round';
  const P = pts => poly(c, pts, col);
  switch (icon) {
    case 'sword': case 'knife': P([[-6, 8], [8, -14], [15, -17], [13, -6], [0, 12]]); c.strokeStyle = dark; c.beginPath(); c.moveTo(-3, 6); c.lineTo(9, -11); c.stroke(); c.strokeStyle = col; c.beginPath(); c.moveTo(-13, 3); c.lineTo(-1, 15); c.moveTo(-9, 9); c.lineTo(-15, 16); c.stroke(); break;
    case 'shear': c.beginPath(); c.arc(-9, 10, 5, 0, 7); c.arc(9, 10, 5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-7, 6); c.lineTo(11, -15); c.moveTo(7, 6); c.lineTo(-11, -15); c.stroke(); break;
    case 'harpoon': c.beginPath(); c.moveTo(-13, 13); c.lineTo(8, -8); c.stroke(); P([[4, -16], [16, -16], [10, -2]]); break;
    case 'anchor': c.beginPath(); c.arc(0, -11, 5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 14); c.moveTo(-11, 4); c.quadraticCurveTo(-11, 15, 0, 15); c.quadraticCurveTo(11, 15, 11, 4); c.moveTo(-11, 4); c.lineTo(-15, -2); c.moveTo(11, 4); c.lineTo(15, -2); c.moveTo(-8, -1); c.lineTo(8, -1); c.stroke(); break;
    case 'leaf': case 'kelp': c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(-16, 2, -6, -16); c.quadraticCurveTo(14, -12, 12, 4); c.quadraticCurveTo(8, 14, 0, 16); c.fill(); c.strokeStyle = dark; c.beginPath(); c.moveTo(0, 15); c.quadraticCurveTo(2, 0, 8, -12); c.stroke(); break;
    case 'sprout': c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -2); c.stroke(); ellipse(c, -8, -8, 9, 5, col, -0.6); ellipse(c, 8, -12, 9, 5, col, 0.6); break;
    case 'seed': ellipse(c, 0, 2, 9, 13, col, 0.3); c.strokeStyle = dark; c.beginPath(); c.moveTo(-3, -8); c.quadraticCurveTo(3, 2, -2, 12); c.stroke(); break;
    case 'wave': c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-16, -8 + i * 9); c.quadraticCurveTo(-8, -16 + i * 9, 0, -8 + i * 9); c.quadraticCurveTo(8, 0 + i * 9, 16, -8 + i * 9); } c.stroke(); break;
    case 'spiral': c.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr2 = 1.6 * a; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; a === 0 ? c.moveTo(px, py) : c.lineTo(px, py); } c.stroke(); break;
    case 'bubble': c.beginPath(); c.arc(-5, 4, 10, 0, 7); c.arc(9, -7, 7, 0, 7); c.stroke(); circle(c, -9, 0, 2.4, '#fff'); break;
    case 'spore': circle(c, 0, 0, 7, col); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; circle(c, Math.cos(a) * 14, Math.sin(a) * 14, 3.2, col); } break;
    case 'flower': for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ellipse(c, Math.cos(a) * 10, Math.sin(a) * 10, 8, 5.5, col, a); } circle(c, 0, 0, 5.5, '#ffe66d'); break;
    case 'coral': c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -4); c.moveTo(0, 4); c.quadraticCurveTo(-12, 0, -13, -13); c.moveTo(0, -2); c.quadraticCurveTo(11, -6, 12, -16); c.moveTo(0, -4); c.lineTo(-2, -17); c.stroke(); break;
    case 'shell': c.beginPath(); c.arc(0, 6, 15, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = dark; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 6); c.lineTo(i * 7, -8 + Math.abs(i) * 3); c.stroke(); } break;
    case 'lantern': rr(c, -9, -12, 18, 26, 5); c.stroke(); circle(c, 0, 1, 6, '#ffe66d'); c.beginPath(); c.moveTo(-6, -12); c.quadraticCurveTo(0, -20, 6, -12); c.moveTo(-9, 14); c.lineTo(9, 14); c.stroke(); break;
    case 'bottle': case 'flask': rr(c, -4, -16, 8, 8, 2); c.fill(); c.beginPath(); c.moveTo(-4, -8); c.lineTo(-11, 4); c.quadraticCurveTo(-12, 15, 0, 15); c.quadraticCurveTo(12, 15, 11, 4); c.lineTo(4, -8); c.closePath(); c.stroke(); ellipse(c, 0, 8, 8, 5, col); break;
    case 'cannon': c.save(); c.rotate(-0.4); rr(c, -16, -6, 30, 12, 5); c.fill(); c.restore(); circle(c, -8, 11, 6, dark); circle(c, 7, 11, 6, dark); break;
    case 'plank': c.save(); c.rotate(-0.35); rr(c, -16, -7, 32, 14, 3); c.fill(); c.strokeStyle = dark; c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.restore(); break;
    case 'net': c.beginPath(); c.arc(0, 0, 15, 0, 7); c.stroke(); c.lineWidth = 1.8; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 7, -14); c.lineTo(i * 7, 14); c.moveTo(-14, i * 7); c.lineTo(14, i * 7); c.stroke(); } break;
    case 'thorn': P([[0, -17], [6, 8], [16, 14], [2, 12], [-4, 17], [-7, 4], [-16, 10], [-6, -2]]); break;
    case 'watch': circle(c, 0, 2, 13, null); c.beginPath(); c.arc(0, 2, 13, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -7); c.moveTo(0, 2); c.lineTo(7, 5); c.moveTo(-4, -16); c.lineTo(4, -16); c.stroke(); break;
    case 'hook': c.beginPath(); c.arc(2, 4, 11, Math.PI * 0.4, Math.PI * 1.9); c.stroke(); P([[12, -12], [17, -2], [6, -6]]); break;
    case 'sun': circle(c, 0, 0, 8, '#ffe66d'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); c.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); c.stroke(); } break;
    case 'jet': for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-15, -8 + i * 8); c.quadraticCurveTo(2, -13 + i * 8, 15, -6 + i * 8); c.stroke(); } break;
    case 'roots': c.beginPath(); c.moveTo(0, -16); c.lineTo(0, -2); c.moveTo(0, -2); c.quadraticCurveTo(-13, 4, -14, 15); c.moveTo(0, -2); c.quadraticCurveTo(0, 8, -3, 16); c.moveTo(0, -2); c.quadraticCurveTo(12, 3, 14, 14); c.stroke(); break;
    case 'salt': P([[-12, 14], [-6, -6], [0, -16], [7, -4], [13, 14]]); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(0, -16); c.lineTo(-2, 14); c.stroke(); break;
    case 'bolt': P([[3, -17], [-9, 3], [-1, 3], [-4, 17], [10, -4], [2, -4]]); break;
    case 'dome': c.beginPath(); c.arc(0, 8, 16, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(-16, 8); c.lineTo(16, 8); c.moveTo(0, -8); c.lineTo(0, 8); c.moveTo(-11, -3); c.quadraticCurveTo(0, 3, 11, -3); c.stroke(); break;
    case 'mirror': ellipse(c, 0, -3, 11, 14, col); c.beginPath(); c.moveTo(0, 11); c.lineTo(0, 17); c.stroke(); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-5, -11); c.lineTo(3, 3); c.stroke(); break;
    case 'wind': for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-16, -9 + i * 9); c.lineTo(6, -9 + i * 9); c.quadraticCurveTo(16, -9 + i * 9, 13, -3 + i * 9); c.stroke(); } break;
    case 'armor': P([[0, -16], [13, -10], [13, 4], [0, 17], [-13, 4], [-13, -10]]); c.strokeStyle = dark; c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 17); c.stroke(); break;
    case 'echo': for (let i = 1; i <= 3; i++) { c.beginPath(); c.arc(-8, 0, i * 7, -1.1, 1.1); c.stroke(); } circle(c, -10, 0, 4, col); break;
    case 'whale': ellipse(c, -2, 2, 16, 9, col, -0.15); P([[12, -2], [19, -12], [17, 2], [19, 12]]); circle(c, -10, 0, 2.2, '#0b2233'); break;
    case 'heart': c.beginPath(); c.moveTo(0, 15); c.bezierCurveTo(-19, 2, -13, -14, -5, -14); c.bezierCurveTo(-1, -14, 0, -9, 0, -7); c.bezierCurveTo(0, -9, 1, -14, 5, -14); c.bezierCurveTo(13, -14, 19, 2, 0, 15); c.fill(); break;
    case 'storm': ellipse(c, -5, -7, 11, 8, col); ellipse(c, 6, -9, 10, 8, col); P([[1, -2], [-6, 9], [0, 9], [-3, 17], [8, 4], [2, 4]]); break;
    case 'scythe': c.beginPath(); c.moveTo(-8, 16); c.quadraticCurveTo(2, -4, 4, -16); c.stroke(); c.beginPath(); c.moveTo(4, -16); c.quadraticCurveTo(18, -14, 16, 0); c.quadraticCurveTo(10, -8, 2, -8); c.fill(); break;
    case 'crown': P([[-15, 12], [-15, -8], [-6, 2], [0, -14], [7, 2], [15, -8], [15, 12]]); circle(c, 0, 5, 3.4, '#ff5c7a'); break;
    case 'pearl': circle(c, 0, 0, 12, '#f4ecff'); circle(c, -4, -5, 4, '#fff'); c.strokeStyle = hsl(hue, 70, 70); c.beginPath(); c.arc(0, 0, 12, 0, 7); c.stroke(); break;
    case 'capsule': c.save(); c.rotate(0.7); rr(c, -16, -7, 32, 14, 7); c.stroke(); c.beginPath(); c.moveTo(0, -7); c.lineTo(0, 7); c.stroke(); c.fillRect(0, -7, 16, 14); c.restore(); break;
    case 'silt': for (let i = 0; i < 14; i++) circle(c, -13 + (i * 37) % 27, -12 + (i * 23) % 25, 2.6, col); break;
    case 'bell': c.beginPath(); c.moveTo(-11, 10); c.quadraticCurveTo(-11, -12, 0, -13); c.quadraticCurveTo(11, -12, 11, 10); c.lineTo(14, 13); c.lineTo(-14, 13); c.closePath(); c.fill(); circle(c, 0, 16, 3.6, dark); break;
    case 'compass': c.beginPath(); c.arc(0, 0, 15, 0, 7); c.stroke(); P([[0, -13], [4, 0], [0, 13], [-4, 0]]); circle(c, 0, 0, 2.6, '#fff'); break;
    case 'fin': P([[-14, 12], [2, -15], [8, 4], [15, 12], [2, 8]]); break;
    case 'key': c.beginPath(); c.arc(-8, 0, 7, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-2, 0); c.lineTo(15, 0); c.moveTo(10, 0); c.lineTo(10, 7); c.moveTo(15, 0); c.lineTo(15, 9); c.stroke(); break;
    case 'book': rr(c, -12, -15, 24, 30, 3); c.stroke(); c.beginPath(); c.moveTo(-12, -8); c.lineTo(12, -8); c.moveTo(-6, 0); c.lineTo(7, 0); c.moveTo(-6, 6); c.lineTo(7, 6); c.stroke(); break;
    case 'graft': c.beginPath(); c.moveTo(-4, 16); c.quadraticCurveTo(-2, 0, 6, -14); c.stroke(); ellipse(c, 9, -12, 8, 4.6, col, 0.6); circle(c, -7, 6, 5, col); break;
    case 'veil': c.beginPath(); c.arc(0, -4, 14, Math.PI, 0); c.quadraticCurveTo(10, 10, 4, 16); c.quadraticCurveTo(0, 8, -5, 16); c.quadraticCurveTo(-11, 9, -14, -4); c.fill(); break;
    case 'skull': circle(c, 0, -4, 13, '#f0e8d8'); rr(c, -8, 5, 16, 10, 3); c.fillStyle = '#f0e8d8'; c.fill(); circle(c, -5.5, -5, 3.6, '#221a12'); circle(c, 5.5, -5, 3.6, '#221a12'); poly(c, [[0, 1], [-2.6, 6], [2.6, 6]], '#221a12'); break;
    case 'question': c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); break;
    case 'campfire': P([[0, -17], [8, -4], [5, 6], [0, 10], [-6, 5], [-8, -5]]); c.strokeStyle = '#8a5a33'; c.beginPath(); c.moveTo(-13, 14); c.lineTo(11, 8); c.moveTo(-11, 8); c.lineTo(13, 14); c.stroke(); break;
    case 'coin': circle(c, 0, 0, 14, '#f2c14e'); c.strokeStyle = '#a87c2e'; c.beginPath(); c.arc(0, 0, 10.5, 0, 7); c.stroke(); c.fillStyle = '#a87c2e'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('◉', 0, 1); break;
    case 'chest': rr(c, -16, -6, 32, 20, 3); c.fill(); c.beginPath(); c.arc(0, -6, 16, Math.PI, 0); c.fill(); c.fillStyle = '#5e431a'; c.fillRect(-3, -8, 6, 12); circle(c, 0, -2, 2.6, '#ffe66d'); break;
    case 'shield': P([[0, -16], [13, -11], [13, 3], [0, 16], [-13, 3], [-13, -11]]); break;
    case 'buff': c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -12); c.moveTo(-9, -4); c.lineTo(0, -14); c.lineTo(9, -4); c.stroke(); break;
    case 'debuff': c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 12); c.moveTo(-9, 4); c.lineTo(0, 14); c.lineTo(9, 4); c.stroke(); break;
    case 'heal': c.fillRect(-4, -14, 8, 28); c.fillRect(-14, -4, 28, 8); break;
    case 'summon': circle(c, 0, -7, 6, col); c.beginPath(); c.arc(0, 15, 11, Math.PI, 0); c.fill(); break;
    default: circle(c, 0, 0, 9, col);
  }
  c.restore();
}
