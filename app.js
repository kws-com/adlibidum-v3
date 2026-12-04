(() => {
  'use strict';

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========================================================================
     POMOCNÍK: AUTO-DOJEZD ČÁSTKOVÝCH ANIMACÍ PO PŘEKROČENÍ MEZE
     ======================================================================== */
  function createAutoLatch(durationMs, onTick) {
    let current = 0;
    let target = 0;
    let rafId = null;
    let lastTime = 0;

    function step(now) {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      const delta = dt / durationMs;

      if (target > current) {
        current = Math.min(1, current + delta);
      } else if (target < current) {
        current = Math.max(0, current - delta);
      }

      onTick(current);

      if (Math.abs(target - current) > 0.001) {
        rafId = window.requestAnimationFrame(step);
      } else {
        current = target;
        onTick(current);
        rafId = null;
      }
    }

    return {
      setTarget(next) {
        const clamped = next ? 1 : 0;
        if (clamped === target) return;
        target = clamped;
        if (!rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(step);
        }
      },
      resetImmediate(val = 0) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        current = target = val;
        onTick(current);
      },
      get value() {
        return current;
      },
    };
  }

  /* ========================================================================
     1. OPENING STAGE: HERO -> EXPERIENCE -> IMAGINE
     ======================================================================== */
  const openingStage = document.getElementById('openingStage');
  const morphBoxBg = document.getElementById('morphBoxBg');
  const heroFrame = document.getElementById('heroFrame');
  const heroLayer = document.getElementById('heroLayer');
  const heroTrustBar = document.getElementById('heroTrustBar');
  const expLayer = document.getElementById('experienceLayer');
  const expChunks = [...document.querySelectorAll('.exp-chunk')];
  const expAccent = document.getElementById('expAccent');
  const expDots = [...document.querySelectorAll('.exp-dot')];
  const imagineLayer = document.getElementById('imagineLayer');
  const imagineItems = [...document.querySelectorAll('[data-imagine-item]')];

  const chunkWords = expChunks.map((chunk, idx) => {
    if (idx === 3) {
      const dotsEl = chunk.querySelector('.exp-dots');
      const rawText = chunk.childNodes[0]?.textContent?.trim() || '';
      chunk.textContent = '';
      const spans = rawText.split(/\s+/).map((word) => {
        const span = document.createElement('span');
        span.className = 'exp-word';
        span.textContent = word;
        chunk.appendChild(span);
        return span;
      });
      if (dotsEl) chunk.appendChild(dotsEl);
      return spans;
    }

    const words = chunk.textContent.trim().split(/\s+/);
    chunk.textContent = '';
    return words.map((word) => {
      const span = document.createElement('span');
      span.className = 'exp-word';
      span.textContent = word;
      chunk.appendChild(span);
      return span;
    });
  });

  const CHUNK_RANGES = [
    [0.14, 0.24],
    [0.24, 0.35],
    [0.35, 0.43],
    [0.43, 0.48],
  ];

  function updateOpeningStage() {
    if (!openingStage || !morphBoxBg || prefersReducedMotion()) return 0;
    const rect = openingStage.getBoundingClientRect();
    const scrollable = openingStage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;

    const p = clamp01(-rect.top / scrollable);

    const grow1 = smoothstep(clamp01((p - 0.06) / 0.09));
    const grow2 = smoothstep(clamp01((p - 0.55) / 0.05));
    const exitT = smoothstep(clamp01((p - 0.93) / 0.07));

    const boxScale = 1 + grow1 * 0.10 + grow2 * 0.26 + exitT * 0.18;
    const boxOpacity = 1 - exitT;

    morphBoxBg.style.transform = `scale(${boxScale.toFixed(4)})`;
    morphBoxBg.style.opacity = boxOpacity.toFixed(3);

    const heroOpacity = 1 - smoothstep(clamp01((p - 0.06) / 0.08));
    heroLayer.style.opacity = heroOpacity.toFixed(3);
    heroLayer.style.pointerEvents = heroOpacity > 0.1 ? 'auto' : 'none';
    heroFrame.style.opacity = heroOpacity.toFixed(3);
    if (heroTrustBar) {
      heroTrustBar.style.opacity = heroOpacity.toFixed(3);
    }

    const expIn = smoothstep(clamp01((p - 0.12) / 0.03));
    const expOut = 1 - smoothstep(clamp01((p - 0.56) / 0.035));
    const expOpacity = expIn * expOut;
    expLayer.style.opacity = expOpacity.toFixed(3);

    chunkWords.forEach((words, idx) => {
      const [start, end] = CHUNK_RANGES[idx];
      const localP = clamp01((p - start) / (end - start));
      const total = words.length;

      words.forEach((wordEl, wIdx) => {
        const wStart = wIdx / total;
        const wEnd = (wIdx + 1.35) / total;
        const wp = smoothstep(clamp01((localP - wStart) / (wEnd - wStart)));
        wordEl.style.opacity = wp.toFixed(3);
      });
    });

    const accentGrowT = smoothstep(clamp01((p - 0.48) / 0.07));
    const aboveDropToGray = smoothstep(clamp01((p - 0.48) / 0.018));
    const aboveFadeToZero = smoothstep(clamp01((p - 0.50) / 0.045));
    const fadeOutMultiplier = 1 - aboveFadeToZero;

    const c0Drop1 = smoothstep(clamp01((p - 0.24) / 0.04));
    const c0Drop2 = smoothstep(clamp01((p - 0.35) / 0.05));
    const c0Base = lerp(lerp(1, 0.5, c0Drop1), 0.1, c0Drop2);
    expChunks[0].style.opacity = (c0Base * fadeOutMultiplier).toFixed(3);

    const c1Drop = smoothstep(clamp01((p - 0.35) / 0.04));
    const c1Base = lerp(lerp(1, 0.5, c1Drop), 0.1, aboveDropToGray);
    expChunks[1].style.opacity = (c1Base * fadeOutMultiplier).toFixed(3);

    const c2Base = lerp(1, 0.1, aboveDropToGray);
    expChunks[2].style.opacity = (c2Base * fadeOutMultiplier).toFixed(3);

    if (expAccent) {
      const accentScale = lerp(1, 1.85, accentGrowT);
      expAccent.style.transform = `scale(${accentScale.toFixed(3)})`;
    }

    expDots.forEach((dot, dIdx) => {
      const dotStart = 0.485 + dIdx * 0.018;
      const dotP = smoothstep(clamp01((p - dotStart) / 0.015));
      dot.style.opacity = dotP.toFixed(3);
    });

    const imgIn = smoothstep(clamp01((p - 0.59) / 0.03));
    const imgOut = 1 - smoothstep(clamp01((p - 0.93) / 0.055));
    const imgLayerOpacity = imgIn * imgOut;
    imagineLayer.style.opacity = imgLayerOpacity.toFixed(3);

    if (imgLayerOpacity > 0.005) {
      const bgRect = morphBoxBg.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const top = Math.max(0, bgRect.top);
      const right = Math.max(0, vw - bgRect.right);
      const bottom = Math.max(0, vh - bgRect.bottom);
      const left = Math.max(0, bgRect.left);
      imagineLayer.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;
    }

    const imagineP = clamp01((p - 0.61) / 0.25);
    const floatIdx = imagineP * (imagineItems.length - 1);

    imagineItems.forEach((item, i) => {
      const d = i - floatIdx;
      const yVh = d > 0 ? d * 56 : 0;

      let opacity;
      if (d >= 0) {
        opacity = smoothstep(clamp01(1 - d * 1.1));
      } else {
        opacity = smoothstep(clamp01(1 + d / 0.55));
      }

      item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
      item.style.opacity = opacity.toFixed(3);
    });

    return p;
  }

  /* ========================================================================
     2. JEDNOTNÝ EDITORIAL DECK (Reviews + About)
     ======================================================================== */
  const aboutCredits = document.getElementById('aboutCredits');
  const reviewsVerification = document.getElementById('reviewsVerification');
  const decks = [...document.querySelectorAll('[data-editorial-deck]')].map((section) => {
    const items = [...section.querySelectorAll('[data-deck-item]')];
    const isReviews = section.classList.contains('section-reviews');
    const isAbout = section.classList.contains('section-about');
    const stepVh = isReviews ? 68 : 82;
    const spreadVh = isReviews ? 58 : 72;

    if (!prefersReducedMotion()) {
      section.style.height = `${items.length * stepVh + (isReviews ? 26 : 80)}svh`;
    }
    return { section, items, spreadVh, isReviews, isAbout };
  });

  function updateEditorialDecks(insideCircleOpacity) {
    if (prefersReducedMotion()) return;
    const isMobile = window.innerWidth <= 960;

    decks.forEach(({ section, items, spreadVh, isReviews, isAbout }) => {
      if (isMobile && isReviews) return;
      const count = items.length;
      if (count === 0) return;

      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const rawP = clamp01(-rect.top / scrollable);

      if (isReviews) {
        const floatIdx = lerp(-0.32, count - 0.42, rawP);
        const revealGate = insideCircleOpacity !== null && insideCircleOpacity > 0.30 && rawP <= 0.001 ? 0 : 1;

        if (reviewsVerification) {
          const noteIn = smoothstep(clamp01(rawP / 0.08));
          const noteOut = 1 - smoothstep(clamp01((rawP - 0.86) / 0.14));
          reviewsVerification.style.opacity = (noteIn * noteOut * revealGate).toFixed(3);
        }

        items.forEach((item, i) => {
          const d = i - floatIdx;
          const yVh = d * spreadVh;

          let opacity;
          if (d >= 0) {
            opacity = smoothstep(clamp01(1 - d * 0.85));
          } else {
            opacity = smoothstep(clamp01(1 + d / 0.42));
          }

          if (i === 0 && rawP <= 0.001) {
            opacity *= revealGate;
          }

          item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
          item.style.opacity = opacity.toFixed(3);
          item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
        });
        return;
      }

      if (isAbout) {
        const creditsIn = smoothstep(clamp01(rawP / 0.16));
        if (aboutCredits) {
          const creditsY = lerp(42, 0, creditsIn);
          aboutCredits.style.transform = `translate3d(0, ${creditsY.toFixed(2)}vh, 0)`;
          aboutCredits.style.opacity = smoothstep(clamp01(rawP / 0.08)).toFixed(3);
        }

        const textP = clamp01((rawP - 0.16) / 0.84);
        const floatIdx = lerp(-0.85, count - 1, textP);

        items.forEach((item, i) => {
          const d = i - floatIdx;
          const yVh = d > 0 ? d * spreadVh : 0;

          let opacity;
          if (d >= 0) {
            opacity = smoothstep(clamp01(1 - d * 1.15));
          } else {
            opacity = smoothstep(clamp01(1 + d / 0.5));
          }

          if (rawP <= 0.14) opacity = 0;

          item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
          item.style.opacity = opacity.toFixed(3);
          item.style.pointerEvents = Math.abs(d) < 0.35 && rawP > 0.18 ? 'auto' : 'none';
        });
      }
    });
  }

  /* ========================================================================
     3. INSIDE STAGE — LINEÁRNÍ KRUH + AUTO-DOJEZD ZOOMU A OUTRA
     ======================================================================== */
  const insideSection = document.getElementById('inside');
  const insideCircleBg = document.getElementById('insideCircleBg');
  const insideShowcaseWrap = document.getElementById('insideShowcaseWrap');
  const insideShowcaseStage = document.getElementById('insideShowcaseStage');
  const insideTabsNav = document.getElementById('insideTabs');
  const insideImgs = [...document.querySelectorAll('[data-inside-img]')];
  const insideTabs = [...document.querySelectorAll('[data-inside-tab]')];
  const insideDetailWrap = document.getElementById('insideDetailWrap');
  const insideClosedBox = document.getElementById('insideClosedBox');
  const insideParagraphs = [...document.querySelectorAll('[data-inside-paragraph]')];

  const TOTAL_INSIDE = insideImgs.length;
  const PHASE_LEFT_END = 0.055;
  const PHASE_CENTER_END = 0.09;
  const INTRO_END = 0.13;
  const SHOWCASE_END = 0.40;
  const TRANSITION_END = 0.49;
  const DETAIL_END = 0.80;
  const OUTRO_START = 0.88;

  let activeInsideStep = 0;
  let tabsInteractive = false;
  let circleClickable = false;
  let lastInsideCircleOpacity = 0;
  let lastOpeningP = 0;

  const insideZoomLatch = createAutoLatch(380, () => renderFrame());
  const insideOutroLatch = createAutoLatch(360, () => renderFrame());

  function setInsideStep(index) {
    const safe = Math.max(0, Math.min(TOTAL_INSIDE - 1, index));
    if (safe === activeInsideStep) return;
    activeInsideStep = safe;
    insideImgs.forEach((img, i) => img.classList.toggle('is-active', i === safe));
    insideTabs.forEach((tab, i) => tab.classList.toggle('is-active', i === safe));
  }

  function jumpToInsideShowcase(tabIndex = 0) {
    if (!insideSection) return;
    if (prefersReducedMotion()) {
      setInsideStep(tabIndex);
      insideSection.scrollIntoView({ behavior: 'auto' });
      return;
    }
    const sectionTop = insideSection.getBoundingClientRect().top + window.scrollY;
    const scrollable = insideSection.offsetHeight - window.innerHeight;
    const targetProgress = INTRO_END + ((tabIndex + 0.5) / TOTAL_INSIDE) * (SHOWCASE_END - INTRO_END);
    const targetY = sectionTop + targetProgress * scrollable;

    insideZoomLatch.resetImmediate(1);
    insideOutroLatch.resetImmediate(0);
    setInsideStep(tabIndex);
    window.scrollTo({ top: targetY, behavior: 'instant' });
    renderFrame();
  }

  insideCircleBg?.addEventListener('click', () => {
    if (circleClickable) jumpToInsideShowcase(0);
  });

  function updateInsideShowcase() {
    if (!insideSection || TOTAL_INSIDE === 0 || prefersReducedMotion()) {
      tabsInteractive = true;
      return { isDark: false, circleOpacity: 0 };
    }
    const rect = insideSection.getBoundingClientRect();
    const scrollable = insideSection.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return { isDark: false, circleOpacity: 0 };

    const p = clamp01(-rect.top / scrollable);
    const isMobile = window.innerWidth <= 960;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const circleSize = insideCircleBg?.offsetWidth || 260;
    const radius = circleSize / 2;
    const fullScale = (Math.hypot(vw, vh) / circleSize) * 1.12;

    const rawZoomT = clamp01((p - PHASE_CENTER_END) / (INTRO_END - PHASE_CENTER_END));
    if (p >= PHASE_CENTER_END && rawZoomT >= 0.20) {
      insideZoomLatch.setTarget(1);
    } else if (p < PHASE_CENTER_END - 0.004) {
      insideZoomLatch.setTarget(0);
    }

    const rawOutroT = clamp01((p - OUTRO_START) / 0.08);
    if (p >= OUTRO_START && rawOutroT >= 0.20) {
      insideOutroLatch.setTarget(1);
    } else if (p < OUTRO_START - 0.008) {
      insideOutroLatch.setTarget(0);
    }

    const zoomProgress = Math.max(rawZoomT, smoothstep(insideZoomLatch.value));
    const outroProgress = Math.max(rawOutroT, smoothstep(insideOutroLatch.value));

    let circleX = 0;
    let circleScale = fullScale;
    let circleOpacity = 0;
    let isDarkTheme = false;
    circleClickable = false;

    if (p <= 0.001) {
      circleX = vw / 2 + radius + 20;
      circleScale = 1;
      circleOpacity = 0;
    } else if (p < PHASE_LEFT_END) {
      const t = clamp01(p / PHASE_LEFT_END);
      circleX = lerp(vw / 2 + radius, -vw / 2 + radius, t);
      circleScale = 1;
      circleOpacity = 1;
      circleClickable = true;
    } else if (p < PHASE_CENTER_END && insideZoomLatch.value < 0.01) {
      const t = clamp01((p - PHASE_LEFT_END) / (PHASE_CENTER_END - PHASE_LEFT_END));
      circleX = lerp(-vw / 2 + radius, 0, t);
      circleScale = 1;
      circleOpacity = 1;
      circleClickable = true;
    } else if (p < OUTRO_START && insideOutroLatch.value < 0.01) {
      circleX = 0;
      circleScale = lerp(1, fullScale, zoomProgress);
      circleOpacity = 1;
      circleClickable = zoomProgress < 0.35;
      isDarkTheme = zoomProgress > 0.45;
    } else {
      circleX = 0;
      circleScale = lerp(fullScale, 0.14, outroProgress);
      circleOpacity = 1 - clamp01((outroProgress - 0.35) / 0.65);
      isDarkTheme = outroProgress < 0.35;
    }

    if (insideCircleBg) {
      insideCircleBg.style.transform = `translate3d(${circleX.toFixed(1)}px, 0, 0) scale(${circleScale.toFixed(4)})`;
      insideCircleBg.style.opacity = circleOpacity.toFixed(3);
      insideCircleBg.classList.toggle('is-interactive', circleClickable);
    }

    const showcaseFadeIn = smoothstep(clamp01((zoomProgress - 0.25) / 0.75));
    const showcaseP = clamp01((p - INTRO_END) / (SHOWCASE_END - INTRO_END));
    setInsideStep(Math.min(TOTAL_INSIDE - 1, Math.floor(showcaseP * TOTAL_INSIDE)));

    const transT = smoothstep(clamp01((p - SHOWCASE_END) / (TRANSITION_END - SHOWCASE_END)));
    const shiftX = isMobile ? 0 : lerp(0, -24, transT);
    const stageScale = lerp(0.95, 1.0, showcaseFadeIn) * lerp(1.0, 0.82, transT);
    const stageOpacity = showcaseFadeIn * (1 - smoothstep(clamp01((transT - 0.25) / 0.75)));

    if (insideShowcaseStage) {
      insideShowcaseStage.style.transform = `translate3d(${shiftX.toFixed(2)}vw, 0, 0) scale(${stageScale.toFixed(4)})`;
      insideShowcaseStage.style.opacity = stageOpacity.toFixed(3);
    }

    if (insideTabsNav) {
      const tabsOpacity = showcaseFadeIn * (1 - smoothstep(clamp01(transT / 0.45)));
      insideTabsNav.style.opacity = tabsOpacity.toFixed(3);
      tabsInteractive = tabsOpacity > 0.5;
      insideShowcaseWrap.style.pointerEvents = tabsInteractive ? 'auto' : 'none';
    }

    const detailP = clamp01((p - TRANSITION_END) / (DETAIL_END - TRANSITION_END));

    if (insideDetailWrap && insideClosedBox) {
      const detailIn = smoothstep(clamp01((transT - 0.15) / 0.75));
      const detailOut = 1 - smoothstep(clamp01(outroProgress / 0.55));
      const detailOpacity = detailIn * detailOut;
      const outScale = lerp(1, 1.18, outroProgress);
      const boxZoom = lerp(0.90, 1.0, detailP);

      insideDetailWrap.style.opacity = detailOpacity.toFixed(3);
      insideDetailWrap.style.transform = `scale(${outScale.toFixed(4)})`;
      insideDetailWrap.style.pointerEvents = detailOpacity > 0.5 ? 'auto' : 'none';
      insideClosedBox.style.transform = `scale(${boxZoom.toFixed(4)})`;
    }

    const floatIdx = detailP * (insideParagraphs.length - 1);

    insideParagraphs.forEach((item, i) => {
      const d = i - floatIdx;
      const yVh = d > 0 ? d * 72 : 0;

      let opacity;
      if (d >= 0) {
        opacity = smoothstep(clamp01(1 - d * 1.2));
      } else {
        opacity = smoothstep(clamp01(1 + d / 0.5));
      }

      item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
      item.style.opacity = opacity.toFixed(3);
      item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
    });

    lastInsideCircleOpacity = p >= OUTRO_START ? circleOpacity : 1;
    return { isDark: isDarkTheme, circleOpacity: lastInsideCircleOpacity };
  }

  function handleInsideTabActivate(tab) {
    if (!insideSection || !tabsInteractive) return;
    const idx = Number(tab.dataset.insideTab);
    if (idx === activeInsideStep) return;
    jumpToInsideShowcase(idx);
  }

  insideTabs.forEach((tab) => {
    tab.addEventListener('click', () => handleInsideTabActivate(tab));
    tab.addEventListener('mouseenter', () => handleInsideTabActivate(tab));
    tab.addEventListener('focus', () => handleInsideTabActivate(tab));
  });

  /* ========================================================================
     4. CELOSTRÁNKOVÝ TMAVÝ FOOTER — HERO-STYLE BOX + AUTO-DOJEZD
     ======================================================================== */
  const footerStage = document.getElementById('kontakt');
  const footerMorphBox = document.getElementById('footerMorphBox');
  const footerMorphFrame = document.getElementById('footerMorphFrame');
  const footerMorphLogo = document.getElementById('footerMorphLogo');
  const siteFooter = document.getElementById('siteFooter');
  let isFooterVisibleGlobal = false;

  const footerZoomLatch = createAutoLatch(520, () => renderFrame());

  function updateFooterStage() {
    if (!footerStage || !footerMorphBox || !siteFooter) return false;
    if (window.innerWidth <= 960 || prefersReducedMotion()) {
      isFooterVisibleGlobal = true;
      return false;
    }

    const rect = footerStage.getBoundingClientRect();
    const scrollable = footerStage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return false;

    const p = clamp01(-rect.top / scrollable);

    const enterP = clamp01((window.innerHeight * 0.35 - rect.top) / (window.innerHeight * 0.35));
    const fadeInT = smoothstep(clamp01(Math.max(enterP * 0.35, p / 0.36)));

    const rawZoomT = clamp01((p - 0.42) / 0.38);
    if (rawZoomT >= 0.20) {
      footerZoomLatch.setTarget(1);
    } else if (p < 0.38) {
      footerZoomLatch.setTarget(0);
    }

    const zoomT = Math.max(rawZoomT, smoothstep(footerZoomLatch.value));

    const boxW = footerMorphBox.offsetWidth || 1288;
    const boxH = footerMorphBox.offsetHeight || 760;
    const fullScale = Math.max(window.innerWidth / boxW, window.innerHeight / boxH) * 1.06;

    const baseScale = lerp(0.92, 1.0, fadeInT);
    const scale = lerp(baseScale, fullScale, zoomT);
    const radius = lerp(24, 0, zoomT);

    footerMorphBox.style.opacity = fadeInT.toFixed(3);
    footerMorphBox.style.transform = `scale(${scale.toFixed(4)})`;
    footerMorphBox.style.borderRadius = `${radius.toFixed(1)}px`;

    const decoOpacity = 1 - smoothstep(clamp01(zoomT / 0.55));
    if (footerMorphLogo) footerMorphLogo.style.opacity = decoOpacity.toFixed(3);
    if (footerMorphFrame) footerMorphFrame.style.opacity = decoOpacity.toFixed(3);

    const footerOpacity = smoothstep(clamp01((zoomT - 0.35) / 0.65));
    siteFooter.style.opacity = footerOpacity.toFixed(3);
    siteFooter.classList.toggle('is-interactive', footerOpacity > 0.5);

    isFooterVisibleGlobal = footerOpacity > 0.4;
    return zoomT > 0.45;
  }

  /* ========================================================================
     5. STAR WARS CLOCK WIPE (při reduced-motion prostý skok nahoru)
     ======================================================================== */
  const backToTopBtns = [...document.querySelectorAll('[data-back-to-top]')];
  const clockWipeOverlay = document.getElementById('clockWipeOverlay');
  let wipeRunning = false;

  function triggerClockWipeToTop() {
    if (prefersReducedMotion()) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      return;
    }
    if (wipeRunning || !clockWipeOverlay) return;
    wipeRunning = true;

    clockWipeOverlay.innerHTML = '';
    if (isFooterVisibleGlobal && siteFooter) {
      const clone = siteFooter.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.opacity = '1';
      clone.style.pointerEvents = 'none';
      clockWipeOverlay.appendChild(clone);
    }
    clockWipeOverlay.style.webkitMaskImage = 'conic-gradient(transparent 0deg, #000 0deg)';
    clockWipeOverlay.style.maskImage = 'conic-gradient(transparent 0deg, #000 0deg)';
    clockWipeOverlay.classList.add('is-active');

    window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    insideZoomLatch.resetImmediate(0);
    insideOutroLatch.resetImmediate(0);
    footerZoomLatch.resetImmediate(0);
    setInsideStep(0);
    renderFrame();

    const duration = 680;
    const start = performance.now();

    function stepWipe(now) {
      const t = clamp01((now - start) / duration);
      const eased = smoothstep(t);
      const angle = eased * 360;
      const maskVal = `conic-gradient(transparent ${angle.toFixed(1)}deg, #000 ${(angle + 1.5).toFixed(1)}deg)`;
      clockWipeOverlay.style.webkitMaskImage = maskVal;
      clockWipeOverlay.style.maskImage = maskVal;

      if (t < 1) {
        window.requestAnimationFrame(stepWipe);
      } else {
        clockWipeOverlay.classList.remove('is-active');
        clockWipeOverlay.innerHTML = '';
        wipeRunning = false;
      }
    }

    window.requestAnimationFrame(stepWipe);
  }

  backToTopBtns.forEach((btn) => btn.addEventListener('click', triggerClockWipeToTop));

  /* ========================================================================
     6. STICKY HEADER, 6-SVG NAVIGACE & HASH ROUTING (domena.cz/#sekce)
     ======================================================================== */
  const header = document.getElementById('siteHeader');
  const navItems = [...document.querySelectorAll('.header-nav__item[data-nav-target]')];
  const navTargets = [...document.querySelectorAll('[data-nav-target]')];
  let currentHashSection = '';

  function setActiveNav(id) {
    navItems.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navTarget === id);
    });
  }

  function updateHeader(openingP, isDark) {
    if (!header) return;
    const showHeader = prefersReducedMotion() || openingP > 0.12;
    header.classList.toggle('is-visible', showHeader);
    header.classList.toggle('is-dark', Boolean(isDark));

    const pivot = window.innerHeight * 0.35;
    const sections = ['inside', 'reviews', 'about', 'media', 'faq', 'kontakt'];
    let activeId = null;

    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= pivot) activeId = id;
    }

    let resolvedId = activeId;
    if (!resolvedId) {
      if (openingP >= 0.56) resolvedId = 'imagine';
      else if (openingP > 0.12) resolvedId = 'experience';
      else resolvedId = '';
    }

    const navId =
      resolvedId === 'media' ? 'about' :
      resolvedId === 'kontakt' ? 'faq' :
      resolvedId || 'experience';
    setActiveNav(navId);

    if (resolvedId !== currentHashSection && !wipeRunning) {
      currentHashSection = resolvedId;
      const nextUrl = resolvedId
        ? `#${resolvedId}`
        : window.location.pathname + window.location.search;
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function navigateToSection(target, smooth = true) {
    const behavior = smooth && !prefersReducedMotion() ? 'smooth' : 'instant';

    if ((target === 'experience' || target === 'imagine') && openingStage && !prefersReducedMotion()) {
      const top = openingStage.getBoundingClientRect().top + window.scrollY;
      const scrollable = openingStage.offsetHeight - window.innerHeight;
      const ratio = target === 'experience' ? 0.18 : 0.62;
      window.scrollTo({ top: top + scrollable * ratio, behavior });
      return true;
    }

    if (target === 'inside' && insideSection) {
      jumpToInsideShowcase(0);
      return true;
    }

    if (target === 'kontakt' && footerStage && !prefersReducedMotion()) {
      const top = footerStage.getBoundingClientRect().top + window.scrollY;
      const scrollable = footerStage.offsetHeight - window.innerHeight;
      footerZoomLatch.resetImmediate(1);
      window.scrollTo({ top: top + scrollable, behavior });
      renderFrame();
      return true;
    }

    const el = document.getElementById(target === 'experience' ? 'experienceLayer' : target === 'imagine' ? 'imagineLayer' : target);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top, behavior });
      return true;
    }

    return false;
  }

  navTargets.forEach((el) => {
    el.addEventListener('click', (e) => {
      const target = el.dataset.navTarget;
      if (!target) return;
      e.preventDefault();
      window.history.pushState(null, '', `#${target}`);
      currentHashSection = target;
      navigateToSection(target, true);
    });
  });

  function handleInitialOrChangedHash(smooth) {
    const hash = window.location.hash.replace(/^#/, '').trim();
    if (!hash) return;
    currentHashSection = hash;
    navigateToSection(hash, smooth);
  }

  window.addEventListener('hashchange', () => handleInitialOrChangedHash(true));
  if (window.location.hash) {
    window.requestAnimationFrame(() => handleInitialOrChangedHash(false));
  }

  document.querySelectorAll('[data-noop-link]').forEach((link) => {
    link.addEventListener('click', (e) => e.preventDefault());
  });

  /* ========================================================================
     7. HLAVNÍ RENDER & SCROLL LOOP
     ======================================================================== */
  function renderFrame() {
    lastOpeningP = updateOpeningStage();
    const insideState = updateInsideShowcase();
    const isFooterDark = updateFooterStage();
    updateHeader(lastOpeningP, insideState.isDark || isFooterDark);
    updateEditorialDecks(insideState.circleOpacity);
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      renderFrame();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  renderFrame();

  /* ========================================================================
     8. JEDNODUCHÝ COOKIE BANNER
     ======================================================================== */
  const COOKIE_STORAGE_KEY = 'adlibidum_cookie_consent_v1';
  const cookieBanner = document.getElementById('cookieBanner');
  const cookieAcceptBtn = document.getElementById('cookieAcceptBtn');
  const cookieRejectBtn = document.getElementById('cookieRejectBtn');
  const cookieSettingsBtn = document.getElementById('cookieSettingsBtn');

  function getSavedCookieConsent() {
    try {
      return window.localStorage.getItem(COOKIE_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function saveCookieConsent(choice) {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, choice);
    } catch {
      // Ignorovat v anonymním režimu bez úložiště
    }
    if (cookieBanner) cookieBanner.hidden = true;
    window.dispatchEvent(new CustomEvent('adlibidum:cookie-consent', { detail: { consent: choice } }));
  }

  if (cookieBanner && !getSavedCookieConsent()) {
    cookieBanner.hidden = false;
  }

  cookieAcceptBtn?.addEventListener('click', () => saveCookieConsent('all'));
  cookieRejectBtn?.addEventListener('click', () => saveCookieConsent('necessary'));
  cookieSettingsBtn?.addEventListener('click', () => {
    if (cookieBanner) cookieBanner.hidden = false;
  });

  /* ========================================================================
     9. LAZY-LOAD ASMR, NATIVNÍ FAQ AKORDEON, NEWSLETTER, OBJEDNÁVKOVÝ MODAL
     ======================================================================== */
  const asmrBtn = document.getElementById('asmrToggle');
  if (asmrBtn) {
    let audio = null;

    asmrBtn.addEventListener('click', () => {
      if (!audio) {
        audio = new Audio('./assets/adlibidum-asmr.mp3');
        audio.loop = true;
      }
      if (audio.paused) {
        audio.play().then(() => {
          asmrBtn.classList.add('is-playing');
          asmrBtn.setAttribute('aria-pressed', 'true');
          asmrBtn.setAttribute('aria-label', 'Zastavit ASMR');
        }).catch(() => {});
      } else {
        audio.pause();
        asmrBtn.classList.remove('is-playing');
        asmrBtn.setAttribute('aria-pressed', 'false');
        asmrBtn.setAttribute('aria-label', 'Přehrát ASMR');
      }
    });
  }

  // Nativní <details> akordeon — když se jeden otevře, ostatní se zavřou
  const faqItems = [...document.querySelectorAll('.faq-item')];
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterEmail = document.getElementById('newsletterEmail');
  const newsletterStatus = document.getElementById('newsletterStatus');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!newsletterEmail.checkValidity()) {
      newsletterStatus.textContent = 'Zadejte prosím platný e-mail.';
      return;
    }
    newsletterStatus.textContent = 'Děkujeme, e-mail jsme přihlásili k odběru.';
    newsletterEmail.value = '';
  });

  const UNIT_PRICE = 1290;
  const orderModal = document.getElementById('orderModal');
  const orderModalClose = document.getElementById('orderModalClose');
  const orderForm = document.getElementById('orderForm');
  const orderSuccess = document.getElementById('orderSuccess');
  const orderError = document.getElementById('orderError');
  const qtyInput = document.getElementById('qtyInput');
  const shippingSelect = document.getElementById('shippingOption');
  const pickupPlaceholder = document.getElementById('pickupPlaceholder');
  const summaryShipping = document.getElementById('summaryShipping');
  const summaryTotal = document.getElementById('summaryTotal');
  const successAmount = document.getElementById('successAmount');
  let lastFocusedTrigger = null;

  function updateOrderTotals() {
    const qty = Math.max(1, Math.min(99, parseInt(qtyInput.value, 10) || 1));
    qtyInput.value = qty;
    const opt = shippingSelect.value;
    const ship = opt === 'PERSONAL_BRNO' ? 0 : opt.endsWith('_SK') ? 179 : 119;
    const total = qty * UNIT_PRICE + ship;
    summaryShipping.textContent = ship === 0 ? 'Zdarma' : `${ship} Kč`;
    summaryTotal.textContent = `${total.toLocaleString('cs-CZ')} Kč`;
    successAmount.textContent = `${total.toLocaleString('cs-CZ')} Kč`;
    pickupPlaceholder.hidden = !opt.startsWith('POINT_');
  }

  function openOrderModal(triggerEl) {
    lastFocusedTrigger = triggerEl || document.activeElement;
    orderForm.hidden = false;
    orderSuccess.hidden = true;
    orderError.textContent = '';
    updateOrderTotals();
    orderModal.hidden = false;
    orderModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    orderModalClose?.focus();
  }

  function closeOrderModal() {
    orderModal.hidden = true;
    orderModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll('[data-open-order]').forEach((b) =>
    b.addEventListener('click', () => openOrderModal(b))
  );
  orderModalClose?.addEventListener('click', closeOrderModal);
  document.getElementById('orderSuccessClose')?.addEventListener('click', closeOrderModal);
  orderModal?.addEventListener('click', (e) => { if (e.target === orderModal) closeOrderModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !orderModal.hidden) closeOrderModal(); });

  document.getElementById('qtyMinus')?.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
    updateOrderTotals();
  });
  document.getElementById('qtyPlus')?.addEventListener('click', () => {
    qtyInput.value = Math.min(99, (parseInt(qtyInput.value, 10) || 1) + 1);
    updateOrderTotals();
  });
  qtyInput?.addEventListener('change', updateOrderTotals);
  shippingSelect?.addEventListener('change', updateOrderTotals);

  orderForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!orderForm.checkValidity()) {
      orderError.textContent = 'Vyplňte prosím všechna povinná pole a potvrďte souhlas.';
      orderForm.reportValidity();
      return;
    }
    orderForm.hidden = true;
    orderSuccess.hidden = false;
  });

  // Rotující eyebrow nad cenovkou v INSIDE
  const priceAnchors = [...document.querySelectorAll('#priceAnchorWrap .price-anchor')];
  if (priceAnchors.length > 1) {
    let anchorIdx = 0;
    window.setInterval(() => {
      priceAnchors[anchorIdx].classList.remove('is-active');
      anchorIdx = (anchorIdx + 1) % priceAnchors.length;
      priceAnchors[anchorIdx].classList.add('is-active');
    }, 3500);
  }
})();
