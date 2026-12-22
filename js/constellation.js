/*
 * Interactive constellation background for the whole page.
 * Stars drift, link up when close and get pushed away by the cursor;
 * stars near the cursor connect to it. Vanilla JS, no dependencies.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("bgCanvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 0, H = 0, DPR = 1;
  var stars = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var running = true;
  var last = 0;

  var LINK = 120;        // max distance between linked stars
  var MOUSE_LINK = 190;  // max distance for cursor links
  var REPEL = 130;       // cursor push radius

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
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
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
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;

    for (var i = 0; i < stars.length; i++) {
      var a = stars[i];
      for (var j = i + 1; j < stars.length; j++) {
        var b = stars[j];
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

    for (var k = 0; k < stars.length; k++) {
      var s = stars[k];
      var alpha = 0.45 + Math.sin(s.tw) * 0.25;
      ctx.fillStyle = "rgba(255,255,255," + alpha + ")";
      // square "pixel" stars, the bigger ones get a small cross
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.r, s.r);
      if (s.r > 1) {
        ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y) + 0.5, 6, 1);
        ctx.fillRect(Math.round(s.x) + 0.5, Math.round(s.y) - 2, 1, 6);
      }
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
