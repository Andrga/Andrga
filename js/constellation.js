/*
 * Interactive constellation background for the whole page.
 * Stars drift, link up when close and get pushed away by the cursor;
 * stars near the cursor connect to it. Clicking an empty part of the
 * background sets off a small burst and creates a new star there.
 * Vanilla JS, no dependencies.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("bgCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 0, H = 0, DPR = 1;
  var stars = [];       // ambient stars (count depends on screen size)
  var userStars = [];   // stars created by clicking
  var all = [];         // stars + userStars, rebuilt when either changes
  var sparks = [];      // burst particles
  var rings = [];       // burst shockwaves
  var mouse = { x: -9999, y: -9999, active: false };
  var running = true;
  var last = 0;

  var LINK = 120;        // max distance between linked stars
  var MOUSE_LINK = 190;  // max distance for cursor links
  var REPEL = 130;       // cursor push radius
  var MAX_USER_STARS = 80;

  // clicks on these never create a star (content, controls, menus, dialogs)
  var NO_BURST = "a, button, input, textarea, select, label, video, img, form, " +
    ".navbar, .modal, .projects-thumb, .services-thumb, .profile-thumb, .about-thumb, " +
    ".contact-info, .game-row, .section-title-wrap, h1, h2, h3, h4, h5, h6, p, li";

  function rebuild() {
    all = stars.concat(userStars);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    var target = Math.round(Math.min(130, (W * H) / 11000));
    if (reduceMotion) target = Math.round(target * 0.6);
    while (stars.length < target) stars.push(makeStar());
    if (stars.length > target) stars.length = target;
    rebuild();
    if (reduceMotion) draw();
  }

  function makeStar() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() < 0.12 ? 2 : 1,
      tw: Math.random() * Math.PI * 2
    };
  }

  function update(dt) {
    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      if (mouse.active) {
        var dx = s.x - mouse.x, dy = s.y - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < REPEL * REPEL && d2 > 0.01) {
          var d = Math.sqrt(d2);
          var f = (1 - d / REPEL) * 0.5;
          s.vx += (dx / d) * f;
          s.vy += (dy / d) * f;
        }
      }
      s.vx = s.vx * 0.965 + (Math.random() - 0.5) * 0.015;
      s.vy = s.vy * 0.965 + (Math.random() - 0.5) * 0.015;
      s.x += s.vx * dt * 60;
      s.y += s.vy * dt * 60;
      s.tw += dt * 2;
      if (s.x < -10) s.x = W + 10; else if (s.x > W + 10) s.x = -10;
      if (s.y < -10) s.y = H + 10; else if (s.y > H + 10) s.y = -10;
      if (s.pop > 0) s.pop = Math.max(0, s.pop - dt * 1.2);
    }

    for (var k = sparks.length - 1; k >= 0; k--) {
      var p = sparks[k];
      p.life -= dt;
      if (p.life <= 0) { sparks.splice(k, 1); continue; }
      p.vx *= 0.92; p.vy = p.vy * 0.92 + 30 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (var q = rings.length - 1; q >= 0; q--) {
      rings[q].t += dt;
      if (rings[q].t >= 0.55) rings.splice(q, 1);
    }
  }

  // ---------------------------------------------------- click: burst + star
  function burst(x, y) {
    if (!reduceMotion) {
      for (var i = 0; i < 22; i++) {
        var a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 200;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.45, max: 0.9 });
      }
      rings.push({ x: x, y: y, t: 0 });
    }
    var ang = Math.random() * Math.PI * 2;
    userStars.push({
      x: x, y: y,
      vx: Math.cos(ang) * 0.3, vy: Math.sin(ang) * 0.3,
      r: 2, tw: Math.PI / 2, pop: 1
    });
    if (userStars.length > MAX_USER_STARS) userStars.shift();
    rebuild();
    if (reduceMotion) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;

    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      for (var j = i + 1; j < all.length; j++) {
        var b = all[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          ctx.strokeStyle = "rgba(244,238,238," + (1 - Math.sqrt(d2) / LINK) * 0.28 + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse.active) {
        var mx = a.x - mouse.x, my = a.y - mouse.y, md = mx * mx + my * my;
        if (md < MOUSE_LINK * MOUSE_LINK) {
          ctx.strokeStyle = "rgba(255,255,255," + (1 - Math.sqrt(md) / MOUSE_LINK) * 0.45 + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }

    for (var k = 0; k < all.length; k++) {
      var s = all[k];
      var alpha = 0.45 + Math.sin(s.tw) * 0.25;
      if (s.pop > 0) {
        // new star: bright flare that settles into a normal star
        var size = 2 + s.pop * 10;
        ctx.fillStyle = "rgba(255,255,255," + (0.25 * s.pop) + ")";
        ctx.beginPath(); ctx.arc(s.x, s.y, 4 + s.pop * 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255," + Math.min(1, alpha + s.pop) + ")";
        ctx.fillRect(Math.round(s.x - size), Math.round(s.y), Math.round(size * 2 + 1), 1);
        ctx.fillRect(Math.round(s.x), Math.round(s.y - size), 1, Math.round(size * 2 + 1));
      }
      ctx.fillStyle = "rgba(255,255,255," + alpha + ")";
      // square "pixel" stars, the bigger ones get a small cross
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.r, s.r);
      if (s.r > 1) {
        ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y) + 0.5, 6, 1);
        ctx.fillRect(Math.round(s.x) + 0.5, Math.round(s.y) - 2, 1, 6);
      }
    }

    for (var m = 0; m < rings.length; m++) {
      var rg = rings[m], t = rg.t / 0.55;
      ctx.strokeStyle = "rgba(255,255,255," + (1 - t) * 0.6 + ")";
      ctx.lineWidth = 2 * (1 - t) + 0.5;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, 6 + t * 54, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.lineWidth = 1;
    for (var n = 0; n < sparks.length; n++) {
      var sp = sparks[n];
      ctx.fillStyle = "rgba(255,240,215," + Math.max(0, sp.life / sp.max) + ")";
      ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 1, 2, 2);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    update(dt);
    draw();
  }

  window.addEventListener("mousemove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
  }, { passive: true });
  document.addEventListener("mouseleave", function () { mouse.active = false; });
  window.addEventListener("touchmove", function (e) {
    mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; mouse.active = true;
  }, { passive: true });
  window.addEventListener("touchend", function () { mouse.active = false; }, { passive: true });

  document.addEventListener("click", function (e) {
    if (e.button !== 0 || e.defaultPrevented) return;
    if (e.target.closest && e.target.closest(NO_BURST)) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && String(sel).length) return; // user was selecting text
    burst(e.clientX, e.clientY);
  });

  document.addEventListener("visibilitychange", function () { running = !document.hidden; });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  resize();
  if (reduceMotion) {
    draw(); // static sky, no animation
  } else {
    requestAnimationFrame(frame);
  }
})();
