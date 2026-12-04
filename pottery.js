// A small p5.js shelf of pots for the home page, drawn into <div id="shelf">.
// The lamp at the end is the light/dark switch. Uses p5 in instance mode.

const W = 220, H = 100; // just tall enough for the tallest pot and the table legs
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

// Table of pots: hover a pot and it wobbles, click for a new shelf, click the lamp for the lights.
sketch("shelf", (p) => {
  const glazes = ["#a9c4b5", "#9fbcb8", "#b7c9a8", "#8fb0a8", "#c4d2c0"]; // celadon greens and blues
  const shelfY = 73;
  const lampX = 186;
  const lampBase = { base: 6, belly: 10, neck: 4, lip: 5, h: 22 };
  let lampSpecks = []; // faint grit in the terracotta, picked once so it doesn't flicker
  let pots = [];
  const fresh = () => {
    pots = [0, 1, 2, 3].map(() => ({
      base: p.random(5, 9), belly: p.random(9, 15), neck: p.random(4, 8), lip: p.random(5, 10),
      h: p.random(33, 58), glaze: p.random(glazes), wob: 0, hit: false,
      // fine crackle in the glaze: a few short zigzag lines, as (height, side) points
      cracks: Array.from({ length: 7 }, () => {
        let t = p.random(0.1, 0.85), u = p.random(-0.85, 0.4);
        const pts = [[t, u]];
        for (let k = 0; k < 3; k++) { t += p.random(-0.07, 0.07); u += p.random(0.08, 0.2); pts.push([t, Math.min(u, 0.9)]); }
        return pts;
      }),
    }));
    // Keep every shelf looking about as tall as the last: the three standing pots (the first slot is the bowl)
    // still differ from each other, but their heights are shifted so they always average 45.
    const tall = pots.slice(1), avg = tall.reduce((sum, o) => sum + o.h, 0) / tall.length;
    tall.forEach((o) => { o.h = Math.max(33, Math.min(58, o.h + 45 - avg)); });
  };
  const overLamp = () => Math.abs(p.mouseX - lampX) < 16 && p.mouseY > shelfY - 52 && p.mouseY < shelfY && inside(p);
  let lampWob = 0;

  // Two moths. They circle the shade while the lamp is lit and scatter when it goes dark.
  const lampY = shelfY - lampBase.h - 15; // middle of the shade
  const moths = [1, -1].map((dir) => ({ x: 0, y: 0, vx: 0, vy: 0, dir, phase: 0, r: 0, speed: 0, seed: 0 }));
  const placeMoths = () => {
    moths.forEach((m) => {
      m.phase = p.random(p.TWO_PI); m.r = p.random(13, 18); m.speed = p.random(0.05, 0.08); m.seed = p.random(100);
      if (isDark()) { m.x = p.random([-20, W + 20]); m.y = p.random(-20, 20); } // away in the dark
      else { m.x = lampX + Math.cos(m.phase) * m.r; m.y = lampY + Math.sin(m.phase) * m.r * 0.6; }
      m.vx = m.vy = 0;
    });
  };
  const moveMoth = (m, lit) => {
    if (lit) {
      // drift toward a loose, wobbly loop around the shade
      m.phase += m.speed * m.dir;
      const tx = lampX + Math.cos(m.phase) * m.r * 1.2;
      const ty = lampY + Math.sin(m.phase) * m.r * 0.6 + Math.sin(p.frameCount * 0.3 + m.seed) * 3;
      m.vx = (m.vx + (tx - m.x) * 0.03 + p.random(-0.5, 0.5)) * 0.85;
      m.vy = (m.vy + (ty - m.y) * 0.03 + p.random(-0.5, 0.5)) * 0.85;
    } else {
      // once out of sight, wait just outside the frame so they're back soon after the light is
      if (m.x < -15 || m.x > W + 15 || m.y < -15 || m.y > H + 15) { m.vx = m.vy = 0; return; }
      // flutter away from the lamp and up out of the picture
      const dx = m.x - lampX || m.dir, dy = m.y - lampY, d = Math.hypot(dx, dy) || 1;
      m.vx = (m.vx + (dx / d) * 0.2 + p.random(-0.4, 0.4)) * 0.96;
      m.vy = (m.vy + (dy / d) * 0.1 - 0.06 + p.random(-0.4, 0.4)) * 0.96;
    }
    const s = Math.hypot(m.vx, m.vy), max = lit ? 3 : 2.5;
    if (s > max) { m.vx *= max / s; m.vy *= max / s; }
    m.x += m.vx; m.y += m.vy;
  };
  const drawMoth = (m, dark) => {
    if (m.x < -10 || m.x > W + 10 || m.y < -10 || m.y > H + 10) return;
    const flap = 0.3 + 0.7 * Math.abs(Math.sin(p.frameCount * 0.8 + m.seed));
    p.push(); p.translate(m.x, m.y); p.rotate(Math.atan2(m.vy, m.vx) + p.HALF_PI);
    p.fill(dark ? "rgba(200, 188, 170, 0.8)" : "rgba(150, 132, 108, 0.75)");
    p.ellipse(-2.6 * flap, 0.6, 5 * flap, 5.5); p.ellipse(2.6 * flap, 0.6, 5 * flap, 5.5);
    p.fill(dark ? "#d8ccb8" : "#6e5d48"); p.ellipse(0, 0, 1.8, 5);
    p.pop();
  };

  // Fireflies for when the lamp is off: they drift around the lamp and blink.
  let night = isDark() ? 1 : 0; // eases between 0 (lit) and 1 (dark)
  const flies = [0, 1, 2, 3, 4, 5].map(() => ({ seed: p.random(1000), blink: p.random(0.02, 0.05), off: p.random(p.TWO_PI) }));
  const drawFlies = () => {
    if (night < 0.02) return;
    const t = p.frameCount * (still ? 0 : 0.004);
    flies.forEach((f) => {
      // they stay close around the lamp shade (kept inside the picture on the right)
      const x = Math.min(W - 4, lampX + (p.noise(f.seed, t) - 0.5) * 70);
      const y = lampY + (p.noise(f.seed + 50, t) - 0.5) * 55;
      const b = Math.pow(Math.max(0, Math.sin(p.frameCount * (still ? 0 : f.blink) + f.off)), 3);
      p.fill(210, 235, 110, 60 * night * b); p.circle(x, y, 10); // soft halo
      glow(`rgba(220, 240, 120, ${b * night})`, 14 * p.pixelDensity());
      p.fill(235, 250, 150, 255 * night * (0.2 + 0.8 * b));
      p.circle(x, y, 3);
      glow("transparent", 0);
    });
  };

  // A pull cord hanging from the shade. Tug it (click, or drag it down) to switch the light.
  const cordX = 10, cordTop = -lampBase.h - 8, cordLen = 15; // in the lamp's own coordinates
  let pull = 0, pullV = 0, swing = 0, swingV = 0, grabbed = false, overBeadBefore = false;
  const beadPos = () => ({ x: lampX + cordX + Math.sin(swing) * (cordLen + pull), y: shelfY + cordTop + Math.cos(swing) * (cordLen + pull) });
  const overBead = () => { const b = beadPos(); return inside(p) && Math.hypot(p.mouseX - b.x, p.mouseY - b.y) < 7; };
  const tug = () => { pullV = 3.5; swingV += 0.04; lampWob = 0.4; toggleTheme(); };

  p.setup = () => {
    lampSpecks = Array.from({ length: 14 }, () => ({ t: p.random(0.04, 0.96), u: p.random(-0.88, 0.88), s: p.random(0.5, 1.1), light: p.random() < 0.35 }));
    fresh();
    placeMoths();
    setTheme(isDark() ? "dark" : "light"); // label the keyboard button
    const b = document.getElementById("lamp-switch");
    if (b) b.addEventListener("click", toggleTheme);
  };
  p.mousePressed = () => {
    if (!inside(p)) return;
    if (overBead()) grabbed = true;
    else if (overLamp()) tug();
    else fresh();
  };
  p.mouseDragged = () => {
    if (!grabbed) return;
    pull = Math.min(12, Math.max(0, p.mouseY - (shelfY + cordTop + cordLen)));
    swing = Math.max(-0.5, Math.min(0.5, (p.mouseX - (lampX + cordX)) * 0.03));
  };
  p.mouseReleased = () => {
    if (!grabbed) return;
    grabbed = false;
    if (pull < 3) pullV = 3.5; // a plain click still gives it a tug
    lampWob = 0.4; toggleTheme();
  };
  const glow = (color, blur) => {
    p.drawingContext.shadowColor = color;
    p.drawingContext.shadowBlur = blur;
  };
  p.draw = () => {
    p.clear(); // the page colour shows through, so it fades along with the page
    const dark = isDark();
    p.noStroke();
    // The table: red lacquer, a thicker top, an apron and tapered wooden legs to the floor
    const top = dark ? "#7a3d2e" : "#5e2c20", lip = dark ? "#9a5440" : "#7e3f2e", under = dark ? "#5e2e22" : "#47201a";
    p.fill(top); p.rect(10, shelfY, W - 20, 5, 1.5);
    p.fill(lip); p.rect(10, shelfY, W - 20, 1.2, 1.5);
    p.fill(under); p.rect(18, shelfY + 5, W - 36, 4);
    p.quad(21, shelfY + 5, 28, shelfY + 5, 26.5, H, 23, H);
    p.quad(W - 28, shelfY + 5, W - 21, shelfY + 5, W - 23, H, W - 26.5, H);

    pots.forEach((o, i) => {
      const cx = 34 + i * 38;
      // the first one is a celadon bowl sitting on two books
      let foot = shelfY, size = 1;
      if (i === 0) {
        const cream = dark ? "#d9cfba" : "#efe6d2";
        [[38, 7, "#c8bba3", 0], [33, 6, "#4b3a2e", 1.5]].forEach(([w, h, col, dx]) => { // linen and walnut cloth
          artBook(p, cream, cx + dx, foot, w, h, col); foot -= h;
        });
      }
      const tall = i === 0 ? 17 : o.h;
      const over = Math.abs(p.mouseX - cx) < 16 && p.mouseY > foot - tall && p.mouseY < shelfY && inside(p);
      if (over && !o.hit) o.wob = 1;
      o.hit = over;
      o.wob *= 0.95;
      const a = 0.25 * o.wob * Math.sin(p.frameCount * 0.4);
      p.push(); p.translate(cx, foot); p.rotate(a);
      if (i === 0) { // the bowl: a wide, shallow curve on a little foot ring, with crackle and a dark inside rim
        p.fill(o.glaze); p.rect(-5, -2.5, 10, 2.5, 0.5);
        p.arc(0, -17, 30, 30, 0, p.PI);
        p.noFill(); p.stroke(40, 62, 56, 95); p.strokeWeight(0.6);
        p.line(-11, -12, -6, -7); p.line(-6, -7, -1, -9); p.line(4, -14, 8, -9);
        p.noStroke();
        p.fill(255, 255, 255, 60); p.rect(6, -14, 2, 7, 1);
        p.fill(0, 0, 0, 45); p.ellipse(0, -17, 30, 4);
        p.pop();
        return;
      }
      p.fill(o.glaze); potShape(p, o, 0, 0);
      p.noFill(); p.stroke(40, 62, 56, 95); p.strokeWeight(0.6);
      o.cracks.forEach((c) => { p.beginShape(); c.forEach(([t, u]) => p.vertex(u * rad(o, t), -t * o.h)); p.endShape(); });
      p.noStroke();
      p.fill(255, 255, 255, 60); p.rect(o.belly * 0.3, -o.h * 0.75, 2, o.h * 0.5, 1);
      p.fill(0, 0, 0, 45); p.ellipse(0, -o.h, o.lip * 1.6, o.lip * 0.35);
      p.pop();
    });

    // The lamp: a small clay base, a stem and a shade that glows while the lights are on
    lampWob *= 0.92;
    p.push(); p.translate(lampX, shelfY); p.rotate(0.15 * lampWob * Math.sin(p.frameCount * 0.5));
    // terracotta with a little grit: plain clay colour, a soft shadow toward the foot and a few faint flecks
    p.fill("#b8653f"); potShape(p, lampBase, 0, 0);
    const band = (t0, t1) => {
      p.beginShape();
      for (let i = 0; i <= 8; i++) { const t = t0 + ((t1 - t0) * i) / 8; p.vertex(-rad(lampBase, t), -t * lampBase.h); }
      for (let i = 8; i >= 0; i--) { const t = t0 + ((t1 - t0) * i) / 8; p.vertex(rad(lampBase, t), -t * lampBase.h); }
      p.endShape(p.CLOSE);
    };
    for (let k = 0; k < 6; k++) { p.fill(110, 45, 22, 30 * (1 - k / 6)); band(k * 0.08, k * 0.08 + 0.1); }
    lampSpecks.forEach((k) => {
      p.fill(k.light ? "rgba(240, 200, 160, 0.35)" : "rgba(80, 35, 18, 0.3)");
      p.circle(k.u * rad(lampBase, k.t), -k.t * lampBase.h, k.s);
    });
    p.fill(150, 70, 40); p.ellipse(0, -lampBase.h, lampBase.lip * 2, lampBase.lip * 0.5); // rim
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
    // the pull cord, springing back after a tug and swaying a little
    if (!grabbed) {
      pullV = (pullV - pull * 0.25) * 0.75; pull = Math.max(-2, pull + pullV);
      const ob = overBead();
      if (ob && !overBeadBefore) swingV += 0.03; // brushing past it nudges it
      overBeadBefore = ob;
      swingV = (swingV - swing * 0.05) * 0.94; swing += swingV;
    }
    const len = cordLen + pull;
    const bx = cordX + Math.sin(swing) * len, by = cordTop + Math.cos(swing) * len;
    p.stroke(dark ? "#8a8070" : "#8c6f52"); p.strokeWeight(0.8);
    p.line(cordX, cordTop, bx, by);
    p.noStroke(); p.fill(dark ? "#b08a6a" : "#c9825b");
    p.circle(bx, by, 4.5);
    p.pop();

    night += ((dark ? 1 : 0) - night) * 0.05;
    drawFlies();

    moths.forEach((m) => {
      if (still) { // reduced motion: they just rest by the shade while it's lit
        if (dark) return;
        m.x = lampX + m.dir * 16; m.y = lampY - 4 * m.dir; m.vx = 0; m.vy = -1;
      } else moveMoth(m, !dark);
      drawMoth(m, dark);
    });

    p.cursor(grabbed ? "grabbing" : overBead() ? "grab" : inside(p) ? p.HAND : p.ARROW);
  };
});

// A plain cloth book lying flat: the cover, the cream page block set just inside it, and a soft shadow underneath.
function artBook(p, cream, cx, bottom, w, h, col) {
  const x0 = cx - w / 2, top = bottom - h;
  p.fill(0, 0, 0, 30); p.rect(x0 + 1, bottom - 0.5, w - 1, 0.7);
  p.fill(col); p.rect(x0, top, w, h, 1.2, 0.6, 0.6, 1.2);
  p.fill(cream); p.rect(x0 + 2.5, top + 1, w - 3.5, h - 2, 0.3);
  p.fill(0, 0, 0, 22); p.rect(x0 + 2.5, top + h / 2 - 0.2, w - 3.5, 0.4); // one faint page line
}
