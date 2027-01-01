/**
 * Dharatatva v69 — Calibrated Mor-Pankh (Peacock Feather Quill) & Brass Dawat Typing Engine
 * - Respects data-no-quill="true" & OTP inputs so compact login mobile fields stay 100% unobstructed
 * - Measures exact sub-pixel text width via unpadded inline span & places nib at +9px right offset (zero letter overlap!)
 * - Sleeker 42x42 Mor-Pankh nib + soft idle fade-out after resting so it never lingers over typed text
 */
(function () {
  "use strict";

  var SUPPORTED_TYPES = { text: 1, tel: 1, email: 1, search: 1, url: 1 };
  var activeEl = null;
  var quillEl = null;
  var dawatEl = null;
  var mirrorEl = null;
  var mirrorTextEl = null;
  var idleTimer = null;
  var fadeTimer = null;
  var rafId = null;
  var strokeFlip = false;
  var resting = false;
  var reducedMotion = false;
  var lastSparkTs = 0;

  try {
    reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}

  function isEligibleInput(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.getAttribute && el.getAttribute("data-no-quill") === "true") return false;
    if (el.classList && el.classList.contains("dt-otp-digit")) return false;
    var tag = (el.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      var tp = (el.getAttribute("type") || "text").toLowerCase();
      return Boolean(SUPPORTED_TYPES[tp]);
    }
    return false;
  }

  function buildMorPankhSvg() {
    // Nib tip anchored cleanly at bottom-left (2, 54) in viewBox 0 0 56 56, rendered at sleek 42x42
    return (
      '<svg class="dt-quill-svg" viewBox="0 0 56 56" width="42" height="42" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="dtQShaft" x1="0%" y1="100%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#3A220F"/>' +
            '<stop offset="28%" stop-color="#8B5A2B"/>' +
            '<stop offset="68%" stop-color="#D2A760"/>' +
            '<stop offset="100%" stop-color="#4A8A62"/>' +
          '</linearGradient>' +
          '<linearGradient id="dtQPlume" x1="15%" y1="85%" x2="90%" y2="10%">' +
            '<stop offset="0%" stop-color="#1E6B52"/>' +
            '<stop offset="45%" stop-color="#19826B"/>' +
            '<stop offset="80%" stop-color="#1C6880"/>' +
            '<stop offset="100%" stop-color="#2D9672"/>' +
          '</linearGradient>' +
          '<radialGradient id="dtQEyeGold" cx="50%" cy="50%" r="52%">' +
            '<stop offset="0%" stop-color="#F6D574"/>' +
            '<stop offset="65%" stop-color="#C98A2C"/>' +
            '<stop offset="100%" stop-color="#1E7B64"/>' +
          '</radialGradient>' +
          '<radialGradient id="dtQEyeBlue" cx="45%" cy="45%" r="55%">' +
            '<stop offset="0%" stop-color="#35B6C8"/>' +
            '<stop offset="55%" stop-color="#163F7A"/>' +
            '<stop offset="100%" stop-color="#0B1D42"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<path d="M13 42 C16 26 26 11 47 4 C53 2 54 6 51 12 C45 26 32 37 16 43 Z" fill="url(#dtQPlume)" opacity="0.95"/>' +
        '<path d="M18 35 L22 25 M23 30 L28 19 M29 25 L35 14 M36 21 L44 13 M24 36 L34 32 M31 31 L41 25" stroke="#8CE0BA" stroke-width="0.7" stroke-linecap="round" opacity="0.46"/>' +
        '<ellipse cx="41.5" cy="13.5" rx="7.2" ry="5.0" transform="rotate(-38 41.5 13.5)" fill="url(#dtQEyeGold)"/>' +
        '<ellipse cx="41.8" cy="13.2" rx="4.6" ry="3.2" transform="rotate(-38 41.8 13.2)" fill="url(#dtQEyeBlue)"/>' +
        '<ellipse cx="41.2" cy="13.8" rx="2.1" ry="1.5" transform="rotate(-38 41.2 13.8)" fill="#0A1228"/>' +
        '<circle cx="43.0" cy="11.8" r="0.95" fill="#FFF8DC" opacity="0.88"/>' +
        '<path d="M3.5 52.5 Q22 33 48 6.5" stroke="url(#dtQShaft)" stroke-width="2.1" stroke-linecap="round" fill="none"/>' +
        '<path d="M1.8 54.2 L7.2 46.6 L10.2 49.4 Z" fill="#C49244" stroke="#3D2410" stroke-width="0.7" stroke-linejoin="round"/>' +
        '<path d="M1.8 54.2 L5.8 50.2" stroke="#1E1007" stroke-width="1.1" stroke-linecap="round"/>' +
        '<circle cx="2.0" cy="54.0" r="1.15" fill="#2A1408"/>' +
      '</svg>'
    );
  }

  function buildDawatSvg() {
    return (
      '<svg class="dt-dawat-svg" viewBox="0 0 28 28" width="19" height="19" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="dtDBrass" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#F2D48E"/>' +
            '<stop offset="50%" stop-color="#BA8638"/>' +
            '<stop offset="100%" stop-color="#6B4414"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<ellipse cx="14" cy="9" rx="5.5" ry="2.2" fill="#231209" stroke="#F0D088" stroke-width="1"/>' +
        '<path d="M9.5 9.5 L7.5 14.5 C6.2 17.8 6.8 22.8 14 23.2 C21.2 22.8 21.8 17.8 20.5 14.5 L18.5 9.5 Z" fill="url(#dtDBrass)" stroke="#4A2B0A" stroke-width="1"/>' +
        '<ellipse cx="14" cy="14.2" rx="6.2" ry="1.4" fill="none" stroke="#F8E2A6" stroke-width="0.8" opacity="0.65"/>' +
        '<ellipse cx="11.5" cy="17.6" rx="1.6" ry="2.6" fill="#FFF3CF" opacity="0.28"/>' +
      '</svg>'
    );
  }

  function ensureElements() {
    if (!quillEl) {
      quillEl = document.createElement("div");
      quillEl.id = "dtQuillFloat";
      quillEl.className = "dt-quill-float";
      quillEl.setAttribute("aria-hidden", "true");
      quillEl.innerHTML = buildMorPankhSvg();
      document.body.appendChild(quillEl);
    }
    if (!dawatEl) {
      dawatEl = document.createElement("div");
      dawatEl.id = "dtDawatFloat";
      dawatEl.className = "dt-dawat-float";
      dawatEl.setAttribute("aria-hidden", "true");
      dawatEl.innerHTML = buildDawatSvg();
      document.body.appendChild(dawatEl);
    }
    if (!mirrorEl) {
      mirrorEl = document.createElement("div");
      mirrorEl.className = "dt-quill-mirror";
      mirrorEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(mirrorEl);
    }
    if (!mirrorTextEl) {
      mirrorTextEl = document.createElement("span");
      mirrorTextEl.className = "dt-quill-mirror";
      mirrorTextEl.setAttribute("aria-hidden", "true");
      mirrorTextEl.style.padding = "0";
      mirrorTextEl.style.whiteSpace = "pre";
      document.body.appendChild(mirrorTextEl);
    }
  }

  function measureCaretCoords(el) {
    var rect = el.getBoundingClientRect();
    if (!rect || rect.width < 16 || rect.height < 12) return null;

    var cs = window.getComputedStyle(el);
    var isTextarea = el.tagName === "TEXTAREA";
    var val = el.value || "";
    var sel = 0;
    try {
      sel = typeof el.selectionStart === "number" ? el.selectionStart : val.length;
    } catch (e) {
      sel = val.length;
    }

    var textBefore = val.slice(0, sel);
    var padL = parseFloat(cs.paddingLeft) || 0;
    var padR = parseFloat(cs.paddingRight) || 0;
    var bdrL = parseFloat(cs.borderLeftWidth) || 0;
    var bdrT = parseFloat(cs.borderTopWidth) || 0;
    var fontSize = parseFloat(cs.fontSize) || 14;

    var cx, cy;
    if (isTextarea) {
      mirrorEl.style.boxSizing = "border-box";
      mirrorEl.style.fontFamily = cs.fontFamily;
      mirrorEl.style.fontSize = cs.fontSize;
      mirrorEl.style.fontWeight = cs.fontWeight;
      mirrorEl.style.fontStyle = cs.fontStyle;
      mirrorEl.style.letterSpacing = cs.letterSpacing;
      mirrorEl.style.wordSpacing = cs.wordSpacing;
      mirrorEl.style.textTransform = cs.textTransform;
      mirrorEl.style.lineHeight = cs.lineHeight;
      mirrorEl.style.paddingLeft = cs.paddingLeft;
      mirrorEl.style.paddingRight = cs.paddingRight;
      mirrorEl.style.paddingTop = cs.paddingTop;
      mirrorEl.style.paddingBottom = cs.paddingBottom;
      mirrorEl.style.borderLeftWidth = "0px";
      mirrorEl.style.borderRightWidth = "0px";
      mirrorEl.style.borderTopWidth = "0px";
      mirrorEl.style.borderBottomWidth = "0px";
      mirrorEl.style.width = el.clientWidth + "px";
      mirrorEl.style.whiteSpace = "pre-wrap";
      mirrorEl.style.wordWrap = "break-word";
      mirrorEl.style.overflowWrap = "break-word";
      mirrorEl.style.overflow = "visible";
      mirrorEl.textContent = textBefore;
      var marker = document.createElement("span");
      marker.textContent = "\u200b";
      mirrorEl.appendChild(marker);

      var mRect = mirrorEl.getBoundingClientRect();
      var kRect = marker.getBoundingClientRect();
      var relX = kRect.left - mRect.left;
      var relY = kRect.top - mRect.top;
      var lineH = parseFloat(cs.lineHeight);
      if (!isFinite(lineH) || lineH < fontSize) lineH = fontSize * 1.42;

      cx = rect.left + bdrL + relX - el.scrollLeft + 10;
      cy = rect.top + bdrT + relY - el.scrollTop + Math.min(lineH * 0.78, fontSize * 0.92);
    } else {
      mirrorTextEl.style.fontFamily = cs.fontFamily;
      mirrorTextEl.style.fontSize = cs.fontSize;
      mirrorTextEl.style.fontWeight = cs.fontWeight;
      mirrorTextEl.style.fontStyle = cs.fontStyle;
      mirrorTextEl.style.letterSpacing = cs.letterSpacing;
      mirrorTextEl.style.textTransform = cs.textTransform;
      mirrorTextEl.textContent = textBefore;
      var textW = mirrorTextEl.getBoundingClientRect().width;

      var align = cs.textAlign || "left";
      var baseOffset = padL;
      if (align === "center") {
        baseOffset = Math.max(padL, (el.clientWidth - textW) * 0.5);
      }
      // Exact +9px right offset so nib NEVER touches or covers the typed characters!
      cx = rect.left + bdrL + baseOffset + Math.max(0, textW) - el.scrollLeft + 9;
      cy = rect.top + rect.height * 0.5 + fontSize * 0.24;
    }

    var minX = rect.left + padL + 8;
    var maxX = rect.right - Math.max(padR, 22);
    var minY = rect.top + 8;
    var maxY = rect.bottom - 3;
    cx = Math.max(minX, Math.min(maxX, cx));
    cy = Math.max(minY, Math.min(maxY, cy));

    return {
      x: cx,
      y: cy,
      dawatX: rect.right - 10,
      dawatY: rect.top + rect.height * 0.5
    };
  }

  function spawnInkDrop(x, y) {
    if (reducedMotion) return;
    var now = performance.now();
    if (now - lastSparkTs < 65) return;
    lastSparkTs = now;

    var dot = document.createElement("span");
    dot.className = "dt-ink-drop";
    dot.style.left = (x - 4).toFixed(1) + "px";
    dot.style.top = y.toFixed(1) + "px";
    document.body.appendChild(dot);
    setTimeout(function () {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
    }, 360);
  }

  function positionQuill(triggerStroke) {
    if (!activeEl || !document.body.contains(activeEl)) {
      hideQuill();
      return;
    }
    var pos = measureCaretCoords(activeEl);
    if (!pos) {
      hideQuill();
      return;
    }

    dawatEl.style.transform = "translate3d(" + pos.dawatX.toFixed(1) + "px," + pos.dawatY.toFixed(1) + "px,0)";
    dawatEl.classList.add("is-visible");

    var qx = resting ? (pos.dawatX - 1) : pos.x;
    var qy = resting ? (pos.dawatY - 3) : pos.y;
    quillEl.style.transform = "translate3d(" + qx.toFixed(1) + "px," + qy.toFixed(1) + "px,0)";
    quillEl.classList.add("is-visible");
    quillEl.classList.toggle("is-resting", resting);

    if (triggerStroke) {
      strokeFlip = !strokeFlip;
      quillEl.classList.remove("is-stroke-a", "is-stroke-b");
      void quillEl.offsetWidth;
      quillEl.classList.add(strokeFlip ? "is-stroke-a" : "is-stroke-b");
      spawnInkDrop(pos.x, pos.y);
      if (window.DT_SFX && typeof window.DT_SFX.play === "function") {
        window.DT_SFX.play("quillScratch");
      }
    }
  }

  function schedulePosition(triggerStroke) {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function () {
      rafId = null;
      positionQuill(triggerStroke);
    });
  }

  function resetIdleTimers() {
    clearTimeout(idleTimer);
    clearTimeout(fadeTimer);
    resting = false;
    idleTimer = setTimeout(function () {
      if (!activeEl) return;
      resting = true;
      schedulePosition(false);
    }, 900);
  }

  function hideQuill() {
    clearTimeout(idleTimer);
    clearTimeout(fadeTimer);
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    activeEl = null;
    resting = false;
    if (quillEl) quillEl.classList.remove("is-visible", "is-resting", "is-stroke-a", "is-stroke-b");
    if (dawatEl) dawatEl.classList.remove("is-visible");
  }

  function init() {
    ensureElements();

    document.addEventListener("focusin", function (ev) {
      var target = ev.target;
      if (!isEligibleInput(target)) {
        hideQuill();
        return;
      }
      activeEl = target;
      resting = true;
      schedulePosition(false);
      clearTimeout(idleTimer);
      clearTimeout(fadeTimer);
      // v71: Keep Mor-Pankh resting visibly in the Brass Dawat while input stays focused
    }, true);

    document.addEventListener("focusout", function (ev) {
      if (ev.target === activeEl) {
        setTimeout(function () {
          if (!document.activeElement || !isEligibleInput(document.activeElement)) {
            hideQuill();
          }
        }, 60);
      }
    }, true);

    document.addEventListener("input", function (ev) {
      if (ev.target !== activeEl) return;
      resetIdleTimers();
      schedulePosition(true);
    }, true);

    document.addEventListener("keyup", function (ev) {
      if (ev.target !== activeEl) return;
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight" || ev.key === "Home" || ev.key === "End") {
        resetIdleTimers();
        schedulePosition(false);
      }
    }, true);

    document.addEventListener("scroll", function () {
      if (activeEl && quillEl && quillEl.classList.contains("is-visible")) schedulePosition(false);
    }, true);

    window.addEventListener("resize", function () {
      if (activeEl && quillEl && quillEl.classList.contains("is-visible")) schedulePosition(false);
    }, { passive: true });
    if (window.visualViewport) {
      var lastVvH = window.visualViewport.height || window.innerHeight;
      window.visualViewport.addEventListener("resize", function () {
        var curH = window.visualViewport.height || window.innerHeight;
        // Mobile keyboard dismissed (viewport expanded significantly while an input was focused)
        if (activeEl && (curH - lastVvH) > 110) {
          var elToBlur = activeEl;
          lastVvH = curH;
          hideQuill();
          if (document.activeElement === elToBlur) {
            try { elToBlur.blur(); } catch (e) {}
          }
          return;
        }
        lastVvH = curH;
        if (activeEl && quillEl && quillEl.classList.contains("is-visible")) schedulePosition(false);
      }, { passive: true });
    }
  }

  window.DT_QUILL = {
    hide: hideQuill,
    refresh: function () { if (activeEl) schedulePosition(false); },
    rest: function () {
      clearTimeout(idleTimer);
      clearTimeout(fadeTimer);
      if (!activeEl) { hideQuill(); return; }
      resting = true;
      schedulePosition(false);
      fadeTimer = setTimeout(function () {
        if (activeEl && document.activeElement !== activeEl) hideQuill();
      }, 950);
    },
    track: function (el, triggerStroke) {
      if (!el || !isEligibleInput(el)) return;
      ensureElements();
      activeEl = el;
      if (triggerStroke) {
        resetIdleTimers();
      } else {
        resting = false;
      }
      schedulePosition(Boolean(triggerStroke));
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
