// "Read more" notes on the home page. A click (or a tap on a phone) opens a note;
// it closes with its ×, by clicking the phrase again, clicking elsewhere or pressing Escape.
(function () {
  const notes = document.querySelectorAll(".note");

  // Keep the card inside the text column, so it never runs off the screen.
  function fit(note) {
    const card = note.querySelector(".note-card");
    card.style.left = "0px";
    const col = document.querySelector("main").getBoundingClientRect();
    const r = card.getBoundingClientRect();
    if (r.right > col.right) card.style.left = col.right - r.right + "px";
    const r2 = card.getBoundingClientRect();
    if (r2.left < col.left) card.style.left = parseFloat(card.style.left) + (col.left - r2.left) + "px";
  }

  function close(note) {
    note.classList.remove("open");
    note.querySelector(".note-term").setAttribute("aria-expanded", "false");
  }

  notes.forEach((note) => {
    const term = note.querySelector(".note-term");

    // a small × in the corner of each card
    const x = document.createElement("button");
    x.type = "button";
    x.className = "note-close";
    x.setAttribute("aria-label", "Close note");
    x.innerHTML = "&times;";
    x.addEventListener("click", (e) => {
      e.stopPropagation();
      close(note);
      term.focus();
    });
    note.querySelector(".note-card").prepend(x);
    term.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !note.classList.contains("open");
      notes.forEach(close);
      if (open) {
        note.classList.add("open");
        term.setAttribute("aria-expanded", "true");
        fit(note);
      }
    });
  });

  document.addEventListener("click", (e) => {
    notes.forEach((note) => { if (!note.contains(e.target)) close(note); });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") notes.forEach(close);
  });
})();

// The work paragraph starts folded: "a few things" opens the full list, "less" folds it again.
// Opening, the paragraph grows smoothly and the words come into focus one after another; closing runs it backwards.
(function () {
  const long = document.getElementById("work-list");
  if (!long) return;
  const short = document.querySelector(".fold-short");
  const para = long.closest("p");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Give every word (and every note phrase or link, kept whole) its own place in the stagger.
  let i = 0;
  [...long.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.append(part);
        const w = document.createElement("span");
        w.className = "fw";
        w.style.setProperty("--i", i++);
        w.textContent = part;
        frag.append(w);
      });
      n.replaceWith(frag);
    } else {
      n.classList.add("fw");
      n.style.setProperty("--i", i++);
    }
  });

  let busy = false;
  // Animate the paragraph's height from what it is now to what it becomes after swap().
  function grow(swap, done) {
    const from = para.offsetHeight;
    swap();
    const to = para.offsetHeight;
    para.style.height = from + "px";
    para.style.overflow = "hidden";
    para.offsetHeight; // start from the old height
    para.classList.add("folding");
    para.style.height = to + "px";
    setTimeout(() => {
      para.classList.remove("folding");
      para.style.height = para.style.overflow = "";
      done && done();
    }, 520);
  }

  function open() {
    if (still) { short.hidden = true; long.hidden = false; long.classList.add("in"); return long.querySelector(".fold-less").focus(); }
    busy = true;
    grow(() => { short.hidden = true; long.hidden = false; }, () => { busy = false; });
    requestAnimationFrame(() => long.classList.add("in"));
    long.querySelector(".fold-less").focus({ preventScroll: true });
  }

  function close() {
    if (still) { long.classList.remove("in"); long.hidden = true; short.hidden = false; return short.querySelector(".fold-toggle").focus(); }
    busy = true;
    long.classList.remove("in"); // the words fade out together, quickly
    setTimeout(() => {
      short.classList.add("back");
      grow(() => { long.hidden = true; short.hidden = false; }, () => { busy = false; });
      requestAnimationFrame(() => requestAnimationFrame(() => short.classList.remove("back")));
      short.querySelector(".fold-toggle").focus({ preventScroll: true });
    }, 220);
  }

  document.querySelectorAll(".fold-toggle").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (busy) return;
      long.hidden ? open() : close();
    });
  });
})();
