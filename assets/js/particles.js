// Background particles that drift slowly and flow away from the cursor (or a finger).
// Fills the window at any size, follows light/dark mode, picks up the "Hi," highlight
// colour on a few particles, pauses in background tabs, and holds still for visitors
// who prefer reduced motion. Turn it off with `particles: false` in _config.yml.
(function () {
  var canvas = document.getElementById("bg-particles");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  var CFG = {
    areaPerParticle: 11000, // px² of window per particle (lower = denser)
    minCount: 35,
    maxCount: 170,
    linkDistance: 110,      // px; particles closer than this get a faint line
    repelRadius: 140,       // px around the cursor that particles flee
    repelStrength: 1.1,
    friction: 0.94,         // how quickly a pushed particle settles back to drifting
    accentShare: 0.06,      // fraction of particles drawn in the highlight colour
    tintShare: 0.4          // fraction drawn in a star colour from the palette below
  };
  // muted stellar colours: blue, blue-white, violet, cyan, amber, orange, red
  var PALETTE = ["110,150,255", "150,180,240", "160,130,240", "110,190,210", "235,185,90", "240,140,80", "225,95,85"];
  var LAMBDA = 1.1;   // real Λ ≈ 1.1×10⁻⁵² m⁻², matches the default push
  var RHO_C = 8.5;    // real critical density ≈ 8.5×10⁻²⁷ kg/m³

  var W = 0, H = 0, dpr = 1;
  var particles = [];
  var pointer = { x: -1e4, y: -1e4, active: false };
  var colors = { dot: "16,16,16", accent: "255,0,0" };
  var running = false, frame = 0;
  var userCount = null; // set by the slider; overrides the automatic count

  function rgbOf(cssColor) {
    var probe = document.createElement("span");
    probe.style.color = cssColor;
    probe.style.display = "none";
    document.body.appendChild(probe);
    var c = getComputedStyle(probe).color;
    probe.remove();
    var m = c.match(/\d+(\.\d+)?/g);
    return m ? m.slice(0, 3).join(",") : "128,128,128";
  }

  function readColors() {
    var cs = getComputedStyle(root);
    colors.dot = rgbOf(cs.getPropertyValue("--text").trim() || "#101010");
    colors.accent = rgbOf(cs.getPropertyValue("--highlight").trim() || "red");
  }

  function makeParticle(x, y) {
    var angle = Math.random() * Math.PI * 2;
    var speed = 0.08 + Math.random() * 0.22;
    var star = Math.random() < 0.08; // a few bright stars with a glow and spikes
    var t = Math.random();
    var tint = t < CFG.accentShare ? "accent" : t < CFG.accentShare + CFG.tintShare ? PALETTE[Math.floor(Math.random() * PALETTE.length)] : null;
    return {
      x: x, y: y,
      vx: 0, vy: 0,
      bx: Math.cos(angle) * speed, // base drift velocity
      by: Math.sin(angle) * speed,
      r: star ? 1.3 + Math.random() * 1.0 : 0.6 + Math.random() * 1.5,
      a: star ? 0.35 + Math.random() * 0.2 : 0.12 + Math.random() * 0.25,
      tint: tint,
      star: star,
      tw: Math.random() * Math.PI * 2,   // twinkle phase
      ts: 0.015 + Math.random() * 0.04  // twinkle speed
    };
  }

  function resize() {
    var oldW = W || window.innerWidth, oldH = H || window.innerHeight;
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // keep the same spread when the window changes shape
    var sx = W / oldW, sy = H / oldH;
    particles.forEach(function (p) { p.x *= sx; p.y *= sy; });

    var target = userCount !== null ? userCount : Math.round((W * H) / CFG.areaPerParticle);
    if (userCount === null) target = Math.max(CFG.minCount, Math.min(CFG.maxCount, target));
    while (particles.length < target) particles.push(makeParticle(Math.random() * W, Math.random() * H));
    if (particles.length > target) particles.length = target;

    if (!running) draw();
  }

  // Occasional shooting stars
  var meteors = [];
  function stepMeteors() {
    if (meteors.length < 2 && Math.random() < 0.004) {
      var dir = Math.random() < 0.5 ? 1 : -1;
      meteors.push({
        x: Math.random() * W, y: Math.random() * H * 0.6,
        vx: dir * (6 + Math.random() * 4), vy: 2 + Math.random() * 2.5,
        life: 0, max: 40 + Math.random() * 30
      });
    }
    for (var i = meteors.length - 1; i >= 0; i--) {
      var m = meteors[i];
      m.x += m.vx; m.y += m.vy; m.life++;
      if (m.life > m.max) meteors.splice(i, 1);
    }
  }
  function drawMeteors() {
    ctx.lineWidth = 1.4;
    meteors.forEach(function (m) {
      var fade = Math.sin(Math.PI * m.life / m.max);
      var tx = m.x - m.vx * 9, ty = m.y - m.vy * 9;
      var g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, "rgba(" + colors.dot + "," + (0.6 * fade).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + colors.dot + ",0)");
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    });
    ctx.lineWidth = 1;
  }

  function step() {
    stepMeteors();
    var R = CFG.repelRadius, R2 = R * R;
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (pointer.active) {
        var dx = p.x - pointer.x, dy = p.y - pointer.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          var d = Math.sqrt(d2);
          var force = (1 - d / R) * CFG.repelStrength;
          p.vx += (dx / d) * force;
          p.vy += (dy / d) * force;
        }
      }
      p.vx = p.vx * CFG.friction + p.bx * (1 - CFG.friction);
      p.vy = p.vy * CFG.friction + p.by * (1 - CFG.friction);
      p.x += p.vx;
      p.y += p.vy;
      // wrap around the edges
      if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var L = CFG.linkDistance, L2 = L * L;
    ctx.lineWidth = 1;
    for (var i = 0; i < particles.length; i++) {
      var a = particles[i];
      for (var j = i + 1; j < particles.length; j++) {
        var b = particles[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < L2) {
          var alpha = (1 - Math.sqrt(d2) / L) * 0.06; // faint constellation lines
          ctx.strokeStyle = "rgba(" + colors.dot + "," + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    for (var k = 0; k < particles.length; k++) {
      var p = particles[k];
      var rgb = p.tint === "accent" ? colors.accent : p.tint || colors.dot;
      var twinkle = 0.6 + 0.4 * Math.sin(frame * p.ts + p.tw);
      var al = (p.tint ? Math.min(1, p.a + 0.1) : p.a) * twinkle;
      var r = p.tint ? p.r + 0.2 : p.r;
      if (p.star) {
        ctx.fillStyle = "rgba(" + rgb + "," + (al * 0.12).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(" + rgb + "," + (al * 0.45).toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(p.x - r * 4, p.y); ctx.lineTo(p.x + r * 4, p.y);
        ctx.moveTo(p.x, p.y - r * 4); ctx.lineTo(p.x, p.y + r * 4);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(" + rgb + "," + al.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    if (!running) return;
    step();
    draw();
    drawMeteors();
    if (++frame % 30 === 0) readColors(); // picks up the "Hi," colour shuffle
    requestAnimationFrame(loop);
  }

  function start() {
    if (running || document.hidden || (reduceMotion && reduceMotion.matches)) { draw(); return; }
    running = true;
    requestAnimationFrame(loop);
  }

  function stop() { running = false; }

  var resizeQueued = false;
  window.addEventListener("resize", function () {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(function () { resizeQueued = false; resize(); });
  });

  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });
  window.addEventListener("pointerdown", function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });
  document.addEventListener("pointerleave", function () { pointer.active = false; });
  window.addEventListener("blur", function () { pointer.active = false; });
  window.addEventListener("pointerup", function (e) { if (e.pointerType === "touch") pointer.active = false; });

  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

  var scheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  if (scheme && scheme.addEventListener) scheme.addEventListener("change", function () { readColors(); draw(); });
  if (reduceMotion && reduceMotion.addEventListener) reduceMotion.addEventListener("change", function () { reduceMotion.matches ? stop() : start(); });

  // ---- Slider panel -----------------------------------------------------------
  function setCount(n) {
    userCount = n;
    while (particles.length < n) particles.push(makeParticle(Math.random() * W, Math.random() * H));
    if (particles.length > n) particles.length = n;
    if (!running) draw();
  }

  function store(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }
  function recall(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  readColors();
  resize();

  var panel = document.getElementById("particle-controls");
  if (panel) {
    var toggle = panel.querySelector(".pc-toggle");
    var force = document.getElementById("pc-force");
    var count = document.getElementById("pc-count");
    var forceOut = document.getElementById("pc-force-out");
    var countOut = document.getElementById("pc-count-out");

    var savedF = parseFloat(recall("particles-force"));
    var savedC = parseInt(recall("particles-count"), 10);
    force.value = isNaN(savedF) ? CFG.repelStrength : savedF;
    count.value = isNaN(savedC) ? particles.length : savedC;

    var autoCount = function () {
      return Math.max(CFG.minCount, Math.min(CFG.maxCount, Math.round((W * H) / CFG.areaPerParticle)));
    };
    var omega = function (n) {
      return (RHO_C * n / autoCount()).toFixed(1) + "\u00d710\u207b\u00b2\u2077 kg/m\u00b3";
    };
    var showForce = function () {
      CFG.repelStrength = parseFloat(force.value) * (1.1 / LAMBDA);
      var v = parseFloat(force.value);
      forceOut.textContent = (v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(1) + "\u00d710\u207b\u2075\u00b2 m\u207b\u00b2";
    };
    var showCount = function () {
      setCount(parseInt(count.value, 10));
      countOut.textContent = omega(parseInt(count.value, 10));
    };
    showForce();
    if (!isNaN(savedC)) showCount(); else countOut.textContent = omega(particles.length);

    force.addEventListener("input", function () { showForce(); store("particles-force", force.value); });
    count.addEventListener("input", function () { showCount(); store("particles-count", count.value); });
    toggle.addEventListener("click", function () {
      var open = panel.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    panel.querySelector(".pc-reset").addEventListener("click", function () {
      userCount = null;
      force.value = 1.1;
      showForce();
      resize();
      count.value = particles.length;
      countOut.textContent = omega(particles.length);
      store("particles-force", ""); store("particles-count", "");
    });
  }

  start();
})();
