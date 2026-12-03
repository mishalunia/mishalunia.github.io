// A small p5.js shelf of pots for the home page, drawn into <div id="shelf">.
// The lamp at the end is the light/dark switch. Uses p5 in instance mode.

const W = 220, H = 100; // just tall enough for the tallest pot and the shelf legs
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

// Light and dark mode. The choice is saved; the <head> of each page applies it.
const isDark = () => document.documentElement.dataset.theme === "dark";
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("theme", t); } catch (e) {}
  const b = document.getElementById("lamp-switch");
  if (b) b.textContent = t === "dark" ? "Switch to light mode" : "Switch to dark mode";
}
const toggleTheme = () => setTheme(isDark() ? "light" : "dark");

// Shelf of pots: hover a pot and it wobbles, click for a new shelf, click the lamp for the lights.
sketch("shelf", (p) => {
  const glazes = ["#9fb8a0", "#5a3422", "#3f5c8a", "#b9b08e", "#9c3b2e", "#e3c9a8", "#2f4a44", "#c9825b"];
  const shelfY = 73;
  const lampX = 186;
  const lampBase = { base: 6, belly: 10, neck: 4, lip: 5, h: 22 };
  let pots = [];
  const fresh = () => {
    pots = [0, 1, 2, 3].map(() => ({
      base: p.random(5, 9), belly: p.random(9, 15), neck: p.random(4, 8), lip: p.random(5, 10),
      h: p.random(26, 52), glaze: p.random(glazes), wob: 0, hit: false,
    }));
  };
  const overLamp = () => Math.abs(p.mouseX - lampX) < 16 && p.mouseY > shelfY - 52 && p.mouseY < shelfY && inside(p);
  let hint = 1; // the little click icon fades out once someone has played with the pots
  let used = false;
  let lampWob = 0;
  p.setup = () => {
    fresh();
    setTheme(isDark() ? "dark" : "light"); // label the keyboard button
    const b = document.getElementById("lamp-switch");
    if (b) b.addEventListener("click", toggleTheme);
  };
  p.mousePressed = () => {
    if (!inside(p)) return;
    used = true;
    if (overLamp()) { toggleTheme(); lampWob = 1; } else fresh();
  };
  const glow = (color, blur) => {
    p.drawingContext.shadowColor = color;
    p.drawingContext.shadowBlur = blur;
  };
  p.draw = () => {
    p.clear(); // the page colour shows through, so it fades along with the page
    const dark = isDark();
    p.noStroke();
    p.fill(dark ? "#7a6650" : "#a98a68"); p.rect(14, shelfY, W - 28, 7, 1);
    p.fill(dark ? "#5f4f3e" : "#8c6f52"); p.rect(14, shelfY + 7, W - 28, 3);
    p.rect(30, shelfY + 10, 4, 12); p.rect(W - 34, shelfY + 10, 4, 12);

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

    // The lamp: a small clay base, a stem and a shade that glows while the lights are on
    lampWob *= 0.92;
    p.push(); p.translate(lampX, shelfY); p.rotate(0.15 * lampWob * Math.sin(p.frameCount * 0.5));
    p.fill("#c9825b"); potShape(p, lampBase, 0, 0);
    p.fill(dark ? "#6a6359" : "#7d6a55"); p.rect(-0.75, -lampBase.h - 8, 1.5, 9);
    const shade = () => p.quad(-7, -lampBase.h - 22, 7, -lampBase.h - 22, 13, -lampBase.h - 8, -13, -lampBase.h - 8);
    if (dark) {
      p.fill("#5c574f"); shade();
    } else {
      // a soft pool of light on the shelf under the shade
      p.fill(255, 205, 100, 70); p.ellipse(0, 0, 46, 8);
      // the shade, drawn a few times with a wide blur so it really glows
      glow("rgba(255, 196, 70, 1)", 30 * p.pixelDensity());
      p.fill("#ffe28a");
      shade(); shade(); shade();
      glow("transparent", 0);
    }
    p.pop();

    if (used) hint = Math.max(0, hint - 0.03);
    if (hint > 0) clickIcon(p, 205, 12, hint);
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

