// "Read more" notes on the home page. A click (or a tap on a phone) opens a note;
// it closes when you click it again, click elsewhere or press Escape.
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
