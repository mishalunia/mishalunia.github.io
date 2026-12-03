// A small p5.js shelf of pots for the home page, drawn into <div id="shelf">.
// Uses p5 in instance mode.

const W = 220, H = 180;
const C = { bg: "#fffff8" };
const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function sketch(id, fn) {
  if (!document.getElementById(id)) return;
  new p5((p) => {
    fn(p);
    const userSetup = p.setup;
    p.setup = () => {
      p.createCanvas(W, H).parent(id);
      if (userSetup) userSetup();
      if (still) p.frameRate(4); // keep it nearly still for reduced motion
    };
  });
}
const inside = (p) => p.mouseX >= 0 && p.mouseX <= W && p.mouseY >= 0 && p.mouseY <= H;
const smooth = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
function rad(o, t) {
  if (t < 0.45) return smooth(o.base, o.belly, t / 0.45);
  if (t < 0.82) return smooth(o.belly, o.neck, (t - 0.45) / 0.37);
  return smooth(o.neck, o.lip, (t - 0.82) / 0.18);
}
function potShape(p, o, cx, fy) {
  const n = 24;
  p.beginShape();
  for (let i = 0; i <= n; i++) p.vertex(cx - rad(o, i / n), fy - (i / n) * o.h);
  for (let i = n; i >= 0; i--) p.vertex(cx + rad(o, i / n), fy - (i / n) * o.h);
  p.endShape(p.CLOSE);
}

// Shelf of pots: hover a pot and it wobbles, click for a new shelf.
sketch("shelf", (p) => {
  const glazes = ["#9fb8a0", "#5a3422", "#3f5c8a", "#b9b08e", "#9c3b2e", "#e3c9a8", "#2f4a44", "#c9825b"];
  let pots = [];
  const fresh = () => {
    pots = [0, 1, 2, 3, 4].map(() => ({
      base: p.random(5, 9), belly: p.random(9, 15), neck: p.random(4, 8), lip: p.random(5, 10),
      h: p.random(26, 52), glaze: p.random(glazes), wob: 0, hit: false,
    }));
  };
  let hint = 1; // the little click icon fades out once someone has played with the pots
  let used = false;
  p.setup = fresh;
  p.mousePressed = () => { if (inside(p)) { fresh(); used = true; } };
  p.draw = () => {
    p.background(C.bg);
    const shelfY = 118;
    p.noStroke();
    p.fill("#a98a68"); p.rect(14, shelfY, W - 28, 7, 1);
    p.fill("#8c6f52"); p.rect(14, shelfY + 7, W - 28, 3);
    p.fill("#8c6f52"); p.rect(30, shelfY + 10, 4, 12); p.rect(W - 34, shelfY + 10, 4, 12);
    pots.forEach((o, i) => {
      const cx = 34 + i * 38;
      const over = Math.abs(p.mouseX - cx) < 16 && p.mouseY > shelfY - o.h && p.mouseY < shelfY && inside(p);
      if (over && !o.hit) { o.wob = 1; used = true; }
      o.hit = over;
      o.wob *= 0.95;
      const a = 0.25 * o.wob * Math.sin(p.frameCount * 0.4);
      p.push(); p.translate(cx, shelfY); p.rotate(a);
      p.fill(o.glaze); potShape(p, o, 0, 0);
      p.fill(255, 255, 255, 45); p.rect(o.belly * 0.3, -o.h * 0.75, 2, o.h * 0.5, 1);
      p.fill(0, 0, 0, 60); p.ellipse(0, -o.h, o.lip * 1.6, o.lip * 0.35);
      p.pop();
    });
    if (used) hint = Math.max(0, hint - 0.03);
    if (hint > 0) clickIcon(p, 205, 52, hint);
    p.cursor(inside(p) ? p.HAND : p.ARROW);
  };
});

// A small mouse pointer with "click" ticks, gently pulsing.
function clickIcon(p, x, y, alpha) {
  const pulse = 0.5 + 0.5 * Math.sin(p.frameCount * 0.08);
  p.push(); p.translate(x, y);
  p.stroke(106, 106, 106, 255 * alpha * (0.35 + 0.65 * pulse)); p.strokeWeight(1.2);
  p.line(-3, -3, -7, -7); p.line(1, -4, 1, -9); p.line(-4, 1, -9, 1);
  p.noStroke(); p.fill(106, 106, 106, 230 * alpha);
  p.beginShape();
  [[0, 0], [0, 14], [3.5, 10.5], [6.5, 16.5], [9, 15.3], [6, 9.5], [11, 9.5]].forEach(([a, b]) => p.vertex(a, b));
  p.endShape(p.CLOSE);
  p.pop();
}

