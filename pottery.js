// Two small p5.js pottery sketches for the home page.
// Each draws into its own <div> (#shelf, #trim). Uses p5 in instance mode.

const W = 220, H = 180;
const C = {
  bg: "#fffff8", ink: "#1a1a1a", wheel: "#d9d4c7", wheelEdge: "#bdb6a6",
};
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
function wheel(p, cx, fy, a) {
  p.noStroke();
  p.fill(C.wheelEdge); p.ellipse(cx, fy + 6, 150, 30);
  p.fill(C.wheel); p.ellipse(cx, fy + 2, 150, 28);
  p.fill(C.wheelEdge); p.ellipse(cx + 62 * Math.cos(a), fy + 2 + 11 * Math.sin(a), 5, 3);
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

// Trimming curls: an upside-down pot on the wheel being trimmed.
sketch("trim", (p) => {
  let rot = 0, curls = [];
  p.draw = () => {
    p.background(C.bg);
    rot += 0.07;
    const cx = W / 2, fy = H - 38;
    wheel(p, cx, fy, rot);
    // upside-down pot: a dome with a foot ring on top
    const R = 46, Hd = 52;
    p.noStroke(); p.fill("#b98a6a");
    p.arc(cx, fy, R * 2, Hd * 2, Math.PI, Math.PI * 2, p.CHORD);
    p.stroke("#9a6e50"); p.strokeWeight(1); p.noFill();
    for (let k = 1; k < 5; k++) {
      const yy = fy - (k / 5) * Hd, rr = R * Math.sqrt(1 - (k / 5) ** 2);
      p.arc(cx, yy, rr * 2, rr * 0.3, 0, Math.PI);
    }
    p.noStroke(); p.fill("#a87a5a"); p.rect(cx - 18, fy - Hd - 6, 36, 8, 2);
    // trimming tool touching the right side
    const tx = cx + R * 0.82, ty = fy - Hd * 0.55;
    p.stroke(C.ink); p.strokeWeight(1.6); p.line(tx + 4, ty - 2, tx + 34, ty - 26);
    p.noFill(); p.strokeWeight(1.2); p.arc(tx + 2, ty, 8, 8, -Math.PI * 0.2, Math.PI * 1.1);
    p.noStroke(); p.fill("#d8c9b0"); p.rect(tx + 30, ty - 34, 8, 14, 2);
    // curls
    if (p.frameCount % 5 === 0) curls.push({ x: tx, y: ty, vx: p.random(0.4, 1.6), vy: p.random(-1.6, -0.4), a: 0, s: p.random(3, 6), life: 1 });
    p.noFill(); p.stroke("#b98a6a"); p.strokeWeight(1.6);
    curls.forEach((c) => {
      c.x += c.vx; c.y += c.vy; c.vy += 0.06; c.a += 0.2;
      if (c.y > fy) { c.y = fy; c.vx *= 0.8; c.vy = 0; c.life -= 0.02; }
      p.stroke(185, 138, 106, 255 * c.life);
      p.beginShape();
      for (let k = 0; k < 10; k++) {
        const aa = c.a + k * 0.6, rr = c.s * (k / 10);
        p.vertex(c.x + rr * Math.cos(aa), c.y + rr * Math.sin(aa));
      }
      p.endShape();
    });
    curls = curls.filter((c) => c.life > 0 && c.x < W + 10);
  };
});
