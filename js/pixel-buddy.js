(() => {
  const SCALE = 3;
  const COLS = 24;
  const ROWS = 38;

  const PALETTE = {
    H: "#6e3700", h: "#874400", S: "#edd2be", s: "#cfa78e", E: "#181518",
    W: "#f7f5ef", B: "#151517", G: "#6d7655", M: "#c8cdd4", L: "#918562",
    l: "#2f2c24", P: "#d8c79e", R: "#c85a48", N: "#262329"
  };

  const SPRITE_BASE = [
    "......HHHHHHHH......",
    "....HHHHHHHHHHHH....",
    "...HHhHHHHHHHHhHH...",
    "..HHhHHHHHHHHHHhHH..",
    "..HHHSSSSSSSSSSHHH..",
    ".HHhSSSSSSSSSSSShHH.",
    ".HHSSSEESSSSEESSSHH.",
    ".HHSSSSSSSSSSSSSSHH.",
    "..HHSSSSsSSsSSSSHH..",
    "..HhSSSSSSSSSSSShH..",
    ".....hSSSSSSSSh.....",
    ".......sSSSSs.......",
    "........SSSS........",
    ".......BWWWWB.......",
    ".....BBBBBBBBBB.....",
    "....BBBBGGGGGBBB....",
    "...SSBBBGGGGGBBBSS..",
    "...SSBBBGGGGGBBBSS..",
    "...SSBBBBBBBBBBBSS..",
    "...SSBBBBBBBBBBBSS..",
    "...SMBBBBBBBBBBBSS..",
    ".....LLLLMMLLLL.....",
    ".....LLlLLLLlLL.....",
    ".....LLLLLLlLLL.....",
    ".....LlLLLLLLLL.....",
    ".....LLLL..LLLL.....",
    ".....LLlL..LLlL.....",
    ".....LLLL..LLLL.....",
    ".....LlLL..LLlL.....",
    "....BBBBB..BBBBB....",
    "....BBBBB..BBBBB....",
    "...BBBBBB..BBBBBB..."
  ];

  // The floor sits on top of the taskbar
  const taskbar = document.querySelector(".taskbar");
  const floorY = () => window.innerHeight - (taskbar ? taskbar.offsetHeight : 0) - ROWS * SCALE;

  const wrap = document.createElement("div");
  wrap.id = "pixel-buddy-wrap";
  wrap.setAttribute("aria-hidden", "true");

  const canvas = document.createElement("canvas");
  canvas.id = "pixel-buddy-canvas";
  canvas.width = COLS * SCALE;
  canvas.height = ROWS * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  wrap.appendChild(canvas);

  const toggleBtn = document.createElement("button");
  toggleBtn.id = "pixel-buddy-toggle";
  toggleBtn.type = "button";

  const bubble = document.createElement("div");
  bubble.id = "pixel-buddy-bubble";
  bubble.setAttribute("aria-hidden", "true");

  // Separate canvas for the explosion, so it can be bigger than the character
  const BOOM = 64;
  const boom = document.createElement("canvas");
  boom.id = "pixel-buddy-boom";
  boom.width = BOOM * SCALE;
  boom.height = BOOM * SCALE;
  const bctx = boom.getContext("2d");
  bctx.imageSmoothingEnabled = false;

  document.body.appendChild(wrap);
  document.body.appendChild(toggleBtn);
  document.body.appendChild(bubble);
  document.body.appendChild(boom);

  let savedHidden = false;
  try { savedHidden = localStorage.getItem("pixelBuddy") === "off"; } catch (e) {}

  const state = {
    x: 56, y: floorY(), vx: 0, facing: 1,
    mode: "idle", contextBias: null, tick: 0,
    blinkTimer: 0, isBlinking: false, modeTimer: 140,
    dragging: false, dragOffsetX: 0, dragOffsetY: 0,
    perchEl: null, hidden: savedHidden,
    falling: false, vy: 0, exploding: false,
    bubbleTimer: 400, bubbleLeft: 0
  };

  const LINES = ["Tražim posao!", "\u266B\u266A", "Zaposli me!", "Pogledaj moj CV!", "Klikni na projekte!", "Javi se, ne grizem."];
  function say(text, frames) {
    if (state.hidden) return;
    bubble.textContent = text;
    bubble.classList.remove("is-on");
    void bubble.offsetWidth;
    bubble.classList.add("is-on");
    state.bubbleLeft = frames || 200;
  }
  function hush() {
    bubble.classList.remove("is-on");
    state.bubbleLeft = 0;
  }

  // Pixel explosion: fireball, smoke and bits of the character flying off
  function explode(done) {
    state.exploding = true;
    hush();
    const cx = state.x + (COLS * SCALE) / 2;
    const cy = state.y + (ROWS * SCALE) * 0.55;
    boom.style.transform = `translate3d(${Math.round(cx - (BOOM * SCALE) / 2)}px, ${Math.round(cy - (BOOM * SCALE) / 2)}px, 0)`;
    boom.style.display = "block";
    wrap.classList.add("is-hidden");
    const colors = [PALETTE.H, PALETTE.S, PALETTE.B, PALETTE.L, PALETTE.l, PALETTE.G, PALETTE.M];
    const bits = Array.from({ length: 34 }, () => {
      const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 1.6;
      return { x: BOOM / 2, y: BOOM / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.9, c: colors[(Math.random() * colors.length) | 0] };
    });
    let f = 0, finished = false;
    const FRAMES = 48;
    const finish = () => {
      if (finished) return;
      finished = true;
      bctx.clearRect(0, 0, boom.width, boom.height);
      boom.style.display = "none";
      state.exploding = false;
      done();
    };
    setTimeout(finish, 1600); // in case animation frames are paused (background tab)
    const px = (x, y, c) => { bctx.fillStyle = c; bctx.fillRect(Math.round(x) * SCALE, Math.round(y) * SCALE, SCALE, SCALE); };
    (function step() {
      bctx.clearRect(0, 0, boom.width, boom.height);
      const r = Math.min(4 + f * 0.9, 22);
      const fade = f > 26 ? (f - 26) / (FRAMES - 26) : 0;
      if (f < 3) {
        bctx.fillStyle = "#ffffff";
        bctx.fillRect(0, 0, boom.width, boom.height);
      }
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const d = Math.sqrt(x * x + y * y) + Math.random() * 2.2;
          if (d > r || Math.random() < fade) continue;
          const k = d / r;
          let c = k < 0.35 ? "#fff6a0" : k < 0.6 ? "#ffc23a" : k < 0.82 ? "#ff7a1a" : "#d8341c";
          if (f > 16 && k > 0.55) c = Math.random() < 0.5 ? "#5a5052" : "#3b3538";
          if (f > 30) c = Math.random() < 0.6 ? "#6b6264" : "#48403f";
          px(BOOM / 2 + x, BOOM / 2 + y, c);
        }
      }
      bits.forEach((b) => {
        b.x += b.vx; b.y += b.vy; b.vy += 0.06;
        if (f < FRAMES - 4) px(b.x, b.y, b.c);
      });
      f++;
      if (finished) return;
      if (f < FRAMES) requestAnimationFrame(step); else finish();
    })();
  }

  function applyHidden() {
    wrap.classList.toggle("is-hidden", state.hidden);
    toggleBtn.textContent = state.hidden ? "prikaži me" : "sakrij me";
  }
  applyHidden();

  toggleBtn.addEventListener("click", () => {
    if (state.exploding) return;
    const hide = !state.hidden;
    try { localStorage.setItem("pixelBuddy", hide ? "off" : "on"); } catch (e) {}
    if (hide) {
      state.dragging = false;
      explode(() => { state.hidden = true; applyHidden(); });
      toggleBtn.textContent = "prikaži me";
    } else {
      // Respawn by dropping in from the top of the screen
      state.hidden = false;
      state.perchEl = null;
      state.falling = true;
      state.vy = 0;
      state.y = -ROWS * SCALE;
      state.mode = "idle";
      state.modeTimer = 90;
      applyHidden();
    }
  });

  // React to what the visitor hovers
  function detectPortfolioContext(target) {
    if (!target || !target.closest) return;
    const hit = target.closest("[data-category], [data-section]");
    if (!hit) return;
    const raw = (hit.dataset.category || hit.dataset.section || "").toLowerCase();
    if (raw.includes("music")) state.contextBias = "music";
    else if (raw.includes("graphic") || raw.includes("design")) state.contextBias = "design";
    else if (raw.includes("social")) state.contextBias = "social";
    else if (raw.includes("contact")) state.contextBias = "sit";
  }
  document.addEventListener("mouseover", (e) => {
    const before = state.contextBias;
    detectPortfolioContext(e.target);
    // React soon instead of waiting for the current action to finish
    if (state.contextBias && state.contextBias !== before && !state.dragging && state.mode !== state.contextBias) {
      state.modeTimer = Math.min(state.modeTimer, 25);
    }
  });

  // Drag and drop
  wrap.addEventListener("pointerdown", (e) => {
    state.dragging = true;
    state.perchEl = null;
    state.dragOffsetX = e.clientX - state.x;
    state.dragOffsetY = e.clientY - state.y;
    state.falling = false;
    wrap.classList.add("is-dragging");
    say("Spusti me!", 90);
    wrap.setPointerCapture(e.pointerId);
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const maxX = window.innerWidth - COLS * SCALE;
    state.x = Math.max(0, Math.min(maxX, e.clientX - state.dragOffsetX));
    state.y = Math.max(0, Math.min(floorY(), e.clientY - state.dragOffsetY));
  });

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    wrap.classList.remove("is-dragging");
    snapToSurface();
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // Perch on the top edge of a card, the polaroid or the business card
  function snapToSurface() {
    const floor = floorY();
    const footX = state.x + (COLS * SCALE) / 2;
    const footY = state.y + ROWS * SCALE;
    const cards = document.querySelectorAll(".card, .bizcard, .polaroid, .pile");
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (
        rect.width > 90 &&
        rect.top > 80 &&
        rect.top < floor - 24 &&
        footX >= rect.left + 12 &&
        footX <= rect.right - 12 &&
        Math.abs(footY - rect.top) < 42
      ) {
        state.perchEl = card;
        state.y = rect.top - ROWS * SCALE;
        state.mode = "sit";
        state.modeTimer = 220;
        return;
      }
    }
    state.perchEl = null;
    state.y = floor;
  }

  function pickNextBehavior() {
    if (state.perchEl) {
      const actions = ["sit", "design", "music", "social"];
      state.mode = state.contextBias || actions[Math.floor(Math.random() * actions.length)];
      state.modeTimer = 180 + Math.floor(Math.random() * 160);
      return;
    }
    if (state.contextBias && Math.random() < 0.65) {
      state.mode = state.contextBias;
      state.contextBias = null;
      state.vx = 0;
      state.modeTimer = 200 + Math.floor(Math.random() * 140);
      return;
    }
    const roll = Math.random();
    state.vx = 0;
    if (roll < 0.45) {
      state.mode = "walk";
      state.facing = Math.random() < 0.5 ? 1 : -1;
      state.vx = state.facing * 1.15;
      state.modeTimer = 110 + Math.floor(Math.random() * 150);
    } else if (roll < 0.62) {
      state.mode = "sit";
      state.modeTimer = 200 + Math.floor(Math.random() * 160);
    } else if (roll < 0.76) {
      state.mode = "design";
      state.modeTimer = 190;
    } else if (roll < 0.9) {
      state.mode = "music";
      state.modeTimer = 190;
    } else {
      state.mode = "social";
      state.modeTimer = 190;
    }
  }

  function drawPixel(x, y, code) {
    const color = PALETTE[code];
    if (!color) return;
    const drawX = state.facing === 1 ? x : COLS - 1 - x;
    ctx.fillStyle = color;
    ctx.fillRect(drawX * SCALE, y * SCALE, SCALE, SCALE);
  }

  function renderFrame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const t = state.tick;
    const walkPhase = Math.floor(t / 10) % 4;
    const beatPhase = Math.floor(t / 14) % 2;
    const isSitting = state.mode === "sit";
    const offsetX = 2;
    const bobY =
      state.mode === "walk" && (walkPhase === 1 || walkPhase === 3) ? -1
      : state.mode === "music" && beatPhase === 1 ? 1
      : 0;
    const offsetY = (isSitting ? 10 : 6) + bobY;

    for (let r = 0; r < SPRITE_BASE.length; r++) {
      if (isSitting && r > 23) continue;
      const row = SPRITE_BASE[r];
      for (let c = 0; c < row.length; c++) {
        let px = row[c];
        if (r === 6 && px === "E" && state.isBlinking) px = "S";
        if (state.mode === "walk" && r >= 26) {
          const isLeftLeg = c < 10;
          if (walkPhase === 1 && isLeftLeg && r === 31) continue;
          if (walkPhase === 3 && !isLeftLeg && r === 31) continue;
        }
        if ((state.mode === "design" || state.mode === "social") && r >= 16 && r <= 20 && c >= 17) continue;
        drawPixel(c + offsetX, r + offsetY, px);
      }
    }

    if (isSitting) {
      const seatY = 24 + offsetY;
      const legRows = [
        ".....LLLLLLLLLLL....",
        ".....LlLLLLLLlLL....",
        "............BBBBBB..",
        "............BBBBBB.."
      ];
      for (let r = 0; r < legRows.length; r++) {
        for (let c = 0; c < legRows[r].length; c++) drawPixel(c + offsetX, seatY + r, legRows[r][c]);
      }
    }

    if (state.mode === "music") {
      for (let hx = 6; hx <= 17; hx++) drawPixel(hx, offsetY - 1, "M");
      for (let hy = 0; hy <= 6; hy++) {
        drawPixel(5, offsetY + hy, "M");
        drawPixel(18, offsetY + hy, "M");
      }
      drawPixel(4, offsetY + 5, "B");
      drawPixel(4, offsetY + 6, "B");
      drawPixel(19, offsetY + 5, "B");
      drawPixel(19, offsetY + 6, "B");
      const noteFloat = Math.floor(t / 12) % 3;
      drawPixel(19, 3 - noteFloat, "N");
      drawPixel(20, 2 - noteFloat, "N");
      drawPixel(20, 3 - noteFloat, "N");
      drawPixel(20, 4 - noteFloat, "N");
      drawPixel(19, 5 - noteFloat, "N");
    }

    if (state.mode === "design") {
      const stroke = Math.floor(t / 8) % 2;
      for (let py = 16; py <= 20; py++) {
        for (let px = 18; px <= 21; px++) drawPixel(px, offsetY + py, "W");
      }
      drawPixel(19 + stroke, offsetY + 17, "N");
      drawPixel(20, offsetY + 18, "N");
      drawPixel(17, offsetY + 16, "S");
      drawPixel(18, offsetY + 15 - stroke, "P");
      drawPixel(19, offsetY + 14 - stroke, "P");
      drawPixel(20, offsetY + 13 - stroke, "R");
    }

    if (state.mode === "social") {
      drawPixel(18, offsetY + 16, "S");
      drawPixel(19, offsetY + 15, "S");
      for (let sy = 11; sy <= 15; sy++) {
        drawPixel(20, offsetY + sy, "B");
        drawPixel(21, offsetY + sy, sy === 11 ? "R" : "W");
      }
    }
  }

  function update() {
    state.tick++;
    state.blinkTimer++;
    if (!state.isBlinking && state.blinkTimer > 190 + Math.random() * 90) {
      state.isBlinking = true;
      state.blinkTimer = 0;
    } else if (state.isBlinking && state.blinkTimer > 9) {
      state.isBlinking = false;
      state.blinkTimer = 0;
    }

    if (state.falling && !state.dragging) {
      state.vy += 0.7;
      state.y += state.vy;
      if (state.y >= floorY()) {
        state.y = floorY();
        state.falling = false;
        say("Opet ja!", 120);
      }
    } else if (!state.dragging) {
      const floor = floorY();
      if (state.perchEl) {
        const rect = state.perchEl.getBoundingClientRect();
        if (rect.top < 40 || rect.top > floor || rect.width === 0) {
          state.perchEl = null;
          state.y = floor;
        } else {
          state.y = rect.top - ROWS * SCALE;
        }
      } else {
        state.y = floor;
      }

      if (state.mode === "walk") {
        state.x += state.vx;
        const maxX = window.innerWidth - COLS * SCALE - 16;
        if (state.x <= 12) {
          state.x = 12; state.facing = 1; state.vx = 1.15;
        } else if (state.x >= maxX) {
          state.x = maxX; state.facing = -1; state.vx = -1.15;
        }
      }

      state.modeTimer--;
      if (state.modeTimer <= 0) pickNextBehavior();
    }

    wrap.style.transform = `translate3d(${Math.round(state.x)}px, ${Math.round(state.y)}px, 0)`;
    wrap.style.bottom = "auto";
    wrap.style.left = "0";
    wrap.style.top = "0";

    // Speech bubble every now and then
    if (!state.hidden && !state.exploding) {
      if (state.bubbleLeft > 0) {
        state.bubbleLeft--;
        if (state.bubbleLeft === 0) hush();
      } else if (--state.bubbleTimer <= 0) {
        say(state.mode === "music" ? "\u266B\u266A" : LINES[(Math.random() * LINES.length) | 0]);
        state.bubbleTimer = 700 + Math.floor(Math.random() * 600);
      }
      const bx = Math.min(window.innerWidth - bubble.offsetWidth - 6, Math.max(6, state.x + (COLS * SCALE) / 2 - 14));
      bubble.style.transform = `translate3d(${Math.round(bx)}px, ${Math.round(state.y - bubble.offsetHeight + 4)}px, 0)`;
    }

    renderFrame();
    requestAnimationFrame(update);
  }

  window.addEventListener("resize", () => {
    if (!state.perchEl) state.y = floorY();
    state.x = Math.min(state.x, window.innerWidth - COLS * SCALE);
  });

  requestAnimationFrame(update);
})();
