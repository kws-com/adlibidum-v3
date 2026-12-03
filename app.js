(() => {
  'use strict';

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  /* ========================================================================
     1. OPENING STAGE: HERO -> EXPERIENCE (2x accent + ...) -> IMAGINE (cropped)
        "Vášeň" dojede na 100 % opacity, chvíli podrží a zmizí; až pak najíždí INSIDE.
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
    if (!openingStage || !morphBoxBg) return 0;
    const rect = openingStage.getBoundingClientRect();
    const scrollable = openingStage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;

    const p = clamp01(-rect.top / scrollable);

    // 3-fázový morph bílého obdélníku (Vášeň drží na 100 % mezi 0.85 a 0.92, pak fade out)
    const grow1 = smoothstep(clamp01((p - 0.06) / 0.09));
    const grow2 = smoothstep(clamp01((p - 0.54) / 0.06));
    const exitT = smoothstep(clamp01((p - 0.92) / 0.08));

    const boxScale = 1 + grow1 * 0.10 + grow2 * 0.26 + exitT * 0.18;
    const boxOpacity = 1 - exitT;

    morphBoxBg.style.transform = `scale(${boxScale.toFixed(4)})`;
    morphBoxBg.style.opacity = boxOpacity.toFixed(3);

    // Fáze 1: Hero + Trust Bar
    const heroOpacity = 1 - smoothstep(clamp01((p - 0.06) / 0.08));
    heroLayer.style.opacity = heroOpacity.toFixed(3);
    heroLayer.style.pointerEvents = heroOpacity > 0.1 ? 'auto' : 'none';
    heroFrame.style.opacity = heroOpacity.toFixed(3);
    if (heroTrustBar) {
      heroTrustBar.style.opacity = heroOpacity.toFixed(3);
    }

    // Fáze 2: Experience
    const expIn = smoothstep(clamp01((p - 0.12) / 0.03));
    const expOut = 1 - smoothstep(clamp01((p - 0.55) / 0.04));
    const expOpacity = expIn * expOut;
    expLayer.style.opacity = expOpacity.toFixed(3);
    expLayer.setAttribute('aria-hidden', String(expOpacity < 0.1));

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

    const c0Drop1 = smoothstep(clamp01((p - 0.24) / 0.04));
    const c0Drop2 = smoothstep(clamp01((p - 0.35) / 0.05));
    expChunks[0].style.opacity = lerp(lerp(1, 0.5, c0Drop1), 0.1, c0Drop2).toFixed(3);

    const c1Drop = smoothstep(clamp01((p - 0.35) / 0.04));
    expChunks[1].style.opacity = lerp(1, 0.5, c1Drop).toFixed(3);

    const accentGrowT = smoothstep(clamp01((p - 0.48) / 0.07));
    expChunks[2].style.opacity = lerp(1, 0.15, accentGrowT).toFixed(3);
    if (expAccent) {
      const accentScale = lerp(1, 1.85, accentGrowT);
      expAccent.style.transform = `scale(${accentScale.toFixed(3)})`;
    }

    expDots.forEach((dot, dIdx) => {
      const dotStart = 0.48 + dIdx * 0.018;
      const dotP = smoothstep(clamp01((p - dotStart) / 0.015));
      dot.style.opacity = dotP.toFixed(3);
    });

    // Fáze 3: Imagine (Vášeň dosáhne 100 % v p = 0.85, drží do 0.92, pak odejde)
    const imgIn = smoothstep(clamp01((p - 0.58) / 0.03));
    const imgOut = 1 - smoothstep(clamp01((p - 0.92) / 0.06));
    const imgLayerOpacity = imgIn * imgOut;
    imagineLayer.style.opacity = imgLayerOpacity.toFixed(3);
    imagineLayer.setAttribute('aria-hidden', String(imgLayerOpacity < 0.1));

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

    const imagineP = clamp01((p - 0.60) / 0.25); // 0.60 -> 0.85: Scény -> Předehra -> Vášeň (100 %)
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
     2. JEDNOTNÝ EDITORIAL DECK
        - Reviews: i poslední review vyjede až na vrch do ztracena před menubarem
        - About: credits přijedou zespoda jako ve filmu, zastaví se, a vpravo
          najíždí texty z 0 % opacity s velkým odstupem mezi sebou
     ======================================================================== */
  const aboutCredits = document.getElementById('aboutCredits');
  const decks = [...document.querySelectorAll('[data-editorial-deck]')].map((section) => {
    const items = [...section.querySelectorAll('[data-deck-item]')];
    const isReviews = section.classList.contains('section-reviews');
    const isAbout = section.classList.contains('section-about');
    const stepVh = isReviews ? 92 : 95;
    const spreadVh = isReviews ? 60 : 72; // Víc místa mezi pravými texty

    section.style.height = `${items.length * stepVh + (isReviews ? 95 : 85)}svh`;
    return { section, items, spreadVh, isReviews, isAbout };
  });

  function updateEditorialDecks() {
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
        // floatIdx jede až na `count`, takže i poslední review vyjede nahoru a zmizí před menubarem
        const floatIdx = rawP * count;
        items.forEach((item, i) => {
          const d = i - floatIdx;
          const yVh = d * spreadVh;

          let opacity;
          if (d >= 0) {
            opacity = smoothstep(clamp01(1 - d * 1.1));
          } else {
            opacity = smoothstep(clamp01(1 + d / 0.42));
          }

          item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
          item.style.opacity = opacity.toFixed(3);
          item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
        });
        return;
      }

      if (isAbout) {
        // 0.00 -> 0.16: credits vyjedou zespoda jako filmové titulky a zastaví se na své pozici
        const creditsIn = smoothstep(clamp01(rawP / 0.16));
        if (aboutCredits) {
          const creditsY = lerp(42, 0, creditsIn);
          aboutCredits.style.transform = `translate3d(0, ${creditsY.toFixed(2)}vh, 0)`;
          aboutCredits.style.opacity = smoothstep(clamp01(rawP / 0.10)).toFixed(3);
        }

        // 0.16 -> 1.00: najíždějí pravé texty z 0 % opacity s velkým rozestupem
        const textP = clamp01((rawP - 0.16) / 0.84);
        const floatIdx = textP * (count - 1);

        items.forEach((item, i) => {
          const d = i - floatIdx;
          const yVh = d > 0 ? d * spreadVh : 0;

          let opacity;
          if (d >= 0) {
            opacity = smoothstep(clamp01(1 - d * 1.2));
          } else {
            opacity = smoothstep(clamp01(1 + d / 0.5));
          }

          // Skryté, dokud credits nedojedou nahoru
          opacity *= smoothstep(clamp01((rawP - 0.10) / 0.08));

          item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
          item.style.opacity = opacity.toFixed(3);
          item.style.pointerEvents = Math.abs(d) < 0.35 && rawP > 0.14 ? 'auto' : 'none';
        });
      }
    });
  }

  /* ========================================================================
     3. INSIDE STAGE — JAMES BOND KOLEČKO (1 ZUB SCROLLU = 1 SKOK + MOTION BLUR)
        + HOVER/KLIK NA KOLEČKO + HOVER/KLIK NA TABY + RYCHLÝ ODCHOD DO REVIEWS
     ======================================================================== */
  const insideSection = document.getElementById('inside');
  const insideCircleBg = document.getElementById('insideCircleBg');
  const bondBlurNode = document.getElementById('bondBlurNode');
  const insideShowcaseWrap = document.getElementById('insideShowcaseWrap');
  const insideShowcaseStage = document.getElementById('insideShowcaseStage');
  const insideTabsNav = document.getElementById('insideTabs');
  const insideImgs = [...document.querySelectorAll('[data-inside-img]')];
  const insideTabs = [...document.querySelectorAll('[data-inside-tab]')];
  const insideDetailWrap = document.getElementById('insideDetailWrap');
  const insideClosedBox = document.getElementById('insideClosedBox');
  const insideParagraphs = [...document.querySelectorAll('[data-inside-paragraph]')];

  const TOTAL_INSIDE = insideImgs.length;
  // 4 kroky Bond kolečka uvnitř 0.00–0.16:
  // step 1 (p ~ 0.03): poloha 1 (vpravo)
  // step 2 (p ~ 0.07): poloha 2 (vlevo, +33 %)
  // step 3 (p ~ 0.11): poloha 3 (střed, +33 %)
  // step 4 (p >= 0.15): fullscreen tmavě-modrá + showcase
  const STEP_ANCHORS = [0.00, 0.035, 0.075, 0.115, 0.165];
  const INTRO_END = 0.16;
  const SHOWCASE_END = 0.42;
  const TRANSITION_END = 0.50;
  const DETAIL_END = 0.80;
  const OUTRO_START = 0.88; // Rychlé odscrollování (0.88 -> 0.98) rovnou do Reviews

  let activeInsideStep = 0;
  let currentBondStep = 0;
  let isInsideDarkGlobal = false;
  let tabsInteractive = false;

  // Fyzikální spring pro Bond kolečko + směrový motion blur
  const circleSpring = {
    x: -900, y: -150, s: 1, o: 0,
    vx: 0, vy: 0, vs: 0,
    tx: -900, ty: -150, ts: 1, to: 0,
    running: false,
  };

  function getFullCircleScale() {
    return (Math.hypot(window.innerWidth, window.innerHeight) / 160) * 1.15;
  }

  function getBondTargetForStep(step) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (step <= 0) return { x: -vw * 0.65, y: -vh * 0.18, s: 1.0, o: 0 };
    if (step === 1) return { x: vw * 0.34, y: -vh * 0.04, s: 1.0, o: 1 };
    if (step === 2) return { x: -vw * 0.32, y: -vh * 0.16, s: 1.33, o: 1 };
    if (step === 3) return { x: 0, y: 0, s: 1.77, o: 1 };
    return { x: 0, y: 0, s: getFullCircleScale(), o: 1 };
  }

  function startCircleSpring() {
    if (circleSpring.running || !insideCircleBg) return;
    circleSpring.running = true;
    let lastTime = performance.now();

    function tick(now) {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      // Rychlý spring s rychlým cut-off
      const stiffness = 290;
      const damping = 26;

      const ax = (circleSpring.tx - circleSpring.x) * stiffness - circleSpring.vx * damping;
      const ay = (circleSpring.ty - circleSpring.y) * stiffness - circleSpring.vy * damping;
      const as = (circleSpring.ts - circleSpring.s) * stiffness - circleSpring.vs * damping;

      circleSpring.vx += ax * dt;
      circleSpring.vy += ay * dt;
      circleSpring.vs += as * dt;

      circleSpring.x += circleSpring.vx * dt;
      circleSpring.y += circleSpring.vy * dt;
      circleSpring.s += circleSpring.vs * dt;
      circleSpring.o = lerp(circleSpring.o, circleSpring.to, Math.min(1, dt * 18));

      // Směrový motion blur podle okamžité rychlosti (vypíná se při klidu nebo fullscreenu)
      const speedX = Math.abs(circleSpring.vx);
      const speedY = Math.abs(circleSpring.vy);
      if (bondBlurNode && currentBondStep < 4 && (speedX > 40 || speedY > 40)) {
        const bx = Math.min(26, speedX * 0.0085);
        const by = Math.min(18, speedY * 0.0085);
        bondBlurNode.setAttribute('stdDeviation', `${bx.toFixed(2)} ${by.toFixed(2)}`);
        insideCircleBg.style.filter = 'url(#bondMotionBlur)';
      } else {
        if (bondBlurNode) bondBlurNode.setAttribute('stdDeviation', '0 0');
        insideCircleBg.style.filter = 'none';
      }

      insideCircleBg.style.transform = `translate3d(${circleSpring.x.toFixed(1)}px, ${circleSpring.y.toFixed(1)}px, 0) scale(${Math.max(0, circleSpring.s).toFixed(4)})`;
      insideCircleBg.style.opacity = circleSpring.o.toFixed(3);

      const settled =
        Math.abs(circleSpring.tx - circleSpring.x) < 0.6 &&
        Math.abs(circleSpring.ty - circleSpring.y) < 0.6 &&
        Math.abs(circleSpring.ts - circleSpring.s) < 0.004 &&
        Math.abs(circleSpring.vx) < 2 &&
        Math.abs(circleSpring.vy) < 2 &&
        Math.abs(circleSpring.vs) < 0.02 &&
        Math.abs(circleSpring.to - circleSpring.o) < 0.01;

      if (settled) {
        circleSpring.x = circleSpring.tx;
        circleSpring.y = circleSpring.ty;
        circleSpring.s = circleSpring.ts;
        circleSpring.o = circleSpring.to;
        circleSpring.vx = 0;
        circleSpring.vy = 0;
        circleSpring.vs = 0;
        insideCircleBg.style.filter = 'none';
        insideCircleBg.style.transform = `translate3d(${circleSpring.x.toFixed(1)}px, ${circleSpring.y.toFixed(1)}px, 0) scale(${Math.max(0, circleSpring.s).toFixed(4)})`;
        insideCircleBg.style.opacity = circleSpring.o.toFixed(3);
        circleSpring.running = false;
      } else {
        window.requestAnimationFrame(tick);
      }
    }

    window.requestAnimationFrame(tick);
  }

  function setInsideStep(index) {
    const safe = Math.max(0, Math.min(TOTAL_INSIDE - 1, index));
    if (safe === activeInsideStep) return;
    activeInsideStep = safe;
    insideImgs.forEach((img, i) => img.classList.toggle('is-active', i === safe));
    insideTabs.forEach((tab, i) => tab.classList.toggle('is-active', i === safe));
  }

  function jumpToInsideShowcase(tabIndex = 0) {
    if (!insideSection) return;
    const sectionTop = insideSection.getBoundingClientRect().top + window.scrollY;
    const scrollable = insideSection.offsetHeight - window.innerHeight;
    const targetProgress = INTRO_END + ((tabIndex + 0.5) / TOTAL_INSIDE) * (SHOWCASE_END - INTRO_END);
    const targetY = sectionTop + targetProgress * scrollable;

    currentBondStep = 4;
    setInsideStep(tabIndex);
    window.scrollTo({ top: targetY, behavior: 'instant' });
    onScroll();
  }

  // Klik na kolečko během kroků 1–3 rovnou ukáže INSIDE s krabicí a "Scénář pro ni a pro něj"
  insideCircleBg?.addEventListener('click', () => {
    if (currentBondStep >= 1 && currentBondStep <= 3) {
      jumpToInsideShowcase(0);
    }
  });

  // 1 zub scrollu na myši = 1 skok Bond kolečka (poloha 1 -> 2 -> střed -> fullscreen)
  let wheelLockUntil = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      if (window.innerWidth <= 960 || !insideSection || Math.abs(e.deltaY) < 4) return;
      const rect = insideSection.getBoundingClientRect();
      const scrollable = insideSection.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      // Jsme uvnitř intro zóny sekce INSIDE?
      const p = -rect.top / scrollable;
      const inIntroZone = rect.top <= 4 && p >= -0.005 && p < INTRO_END;
      const dir = e.deltaY > 0 ? 1 : -1;

      // Při scrollu dolů na samém začátku nebo uvnitř intro (kroky 0..3 -> +1),
      // při scrollu nahoru v intro (kroky 3..1 -> -1)
      if (inIntroZone && ((dir > 0 && currentBondStep < 4) || (dir < 0 && currentBondStep > 0))) {
        e.preventDefault();
        const now = performance.now();
        if (now < wheelLockUntil) return;
        wheelLockUntil = now + 260;

        const nextStep = Math.max(0, Math.min(4, currentBondStep + dir));
        currentBondStep = nextStep;

        const sectionTop = insideSection.getBoundingClientRect().top + window.scrollY;
        const targetY = sectionTop + STEP_ANCHORS[nextStep] * scrollable;
        window.scrollTo({ top: targetY, behavior: 'instant' });
        onScroll();
      }
    },
    { passive: false }
  );

  function updateInsideShowcase() {
    if (!insideSection || TOTAL_INSIDE === 0) return false;
    const rect = insideSection.getBoundingClientRect();
    const scrollable = insideSection.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return false;

    const p = clamp01(-rect.top / scrollable);
    const isMobile = window.innerWidth <= 960;
    const fullScale = getFullCircleScale();

    let isDarkTheme = false;

    if (p < INTRO_END) {
      // Mapování scrollu na diskrétní kroky 0..4
      let step = 0;
      if (p > 0.005 && p < 0.055) step = 1;
      else if (p >= 0.055 && p < 0.095) step = 2;
      else if (p >= 0.095 && p < 0.140) step = 3;
      else if (p >= 0.140) step = 4;

      currentBondStep = step;
      const target = getBondTargetForStep(step);
      circleSpring.tx = target.x;
      circleSpring.ty = target.y;
      circleSpring.ts = target.s;
      circleSpring.to = target.o;
      startCircleSpring();

      insideCircleBg?.classList.toggle('is-interactive', step >= 1 && step <= 3);
      isDarkTheme = step === 4;
    } else if (p < OUTRO_START) {
      currentBondStep = 4;
      circleSpring.tx = 0;
      circleSpring.ty = 0;
      circleSpring.ts = fullScale;
      circleSpring.to = 1;
      startCircleSpring();

      insideCircleBg?.classList.remove('is-interactive');
      isDarkTheme = true;
    } else {
      // Rychlé smrštění zpět na malý kruh a zmizení (0.88 -> 0.98)
      currentBondStep = 5;
      const outT = smoothstep(clamp01((p - OUTRO_START) / 0.10));
      circleSpring.tx = 0;
      circleSpring.ty = 0;
      circleSpring.ts = lerp(fullScale, 0.25, outT);
      circleSpring.to = 1 - smoothstep(clamp01((outT - 0.5) / 0.5));
      startCircleSpring();

      insideCircleBg?.classList.remove('is-interactive');
      isDarkTheme = outT < 0.35;
    }

    // Obsah INSIDE se objeví hned při kroku 4
    const contentIn = smoothstep(clamp01((p - 0.14) / 0.035));
    const outroT = smoothstep(clamp01((p - OUTRO_START) / 0.10));

    // 1. Aktivní tab (čistý střih bez bounce)
    const showcaseP = clamp01((p - INTRO_END) / (SHOWCASE_END - INTRO_END));
    setInsideStep(Math.min(TOTAL_INSIDE - 1, Math.floor(showcaseP * TOTAL_INSIDE)));

    // 2. Přechod do detailu
    const transT = smoothstep(clamp01((p - SHOWCASE_END) / (TRANSITION_END - SHOWCASE_END)));
    const shiftX = isMobile ? 0 : lerp(0, -24, transT);
    const stageScale = lerp(0.92, 1.0, contentIn) * lerp(1, 0.82, transT);
    const stageOpacity = contentIn * (1 - smoothstep(clamp01((transT - 0.25) / 0.75)));

    if (insideShowcaseStage) {
      insideShowcaseStage.style.transform = `translate3d(${shiftX.toFixed(2)}vw, 0, 0) scale(${stageScale.toFixed(4)})`;
      insideShowcaseStage.style.opacity = stageOpacity.toFixed(3);
    }

    if (insideTabsNav) {
      const tabsOpacity = contentIn * (1 - smoothstep(clamp01(transT / 0.45)));
      insideTabsNav.style.opacity = tabsOpacity.toFixed(3);
      tabsInteractive = tabsOpacity > 0.5;
      insideShowcaseWrap.style.pointerEvents = tabsInteractive ? 'auto' : 'none';
    }

    // 3. Odstavce + cenovka vpravo (z 0 % opacity, větší rozestupy 72vh) + zoom krabice
    const detailP = clamp01((p - TRANSITION_END) / (DETAIL_END - TRANSITION_END));

    if (insideDetailWrap && insideClosedBox) {
      const detailIn = smoothstep(clamp01((transT - 0.15) / 0.75));
      const detailOut = 1 - smoothstep(clamp01(outroT / 0.6));
      const detailOpacity = detailIn * detailOut;
      const outScale = lerp(1, 1.18, outroT);
      const boxZoom = lerp(0.90, 1.0, detailP);

      insideDetailWrap.style.opacity = detailOpacity.toFixed(3);
      insideDetailWrap.style.transform = `scale(${outScale.toFixed(4)})`;
      insideDetailWrap.style.pointerEvents = detailOpacity > 0.5 ? 'auto' : 'none';
      insideDetailWrap.setAttribute('aria-hidden', String(detailOpacity < 0.1));
      insideClosedBox.style.transform = `scale(${boxZoom.toFixed(4)})`;
    }

    const floatIdx = detailP * (insideParagraphs.length - 1);

    insideParagraphs.forEach((item, i) => {
      const d = i - floatIdx;
      const yVh = d > 0 ? d * 72 : 0; // Větší rozestup mezi pravými texty

      let opacity;
      if (d >= 0) {
        opacity = smoothstep(clamp01(1 - d * 1.2)); // Najíždí z 0 % opacity
      } else {
        opacity = smoothstep(clamp01(1 + d / 0.5));
      }

      item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
      item.style.opacity = opacity.toFixed(3);
      item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
    });

    isInsideDarkGlobal = isDarkTheme;
    return isDarkTheme;
  }

  // Hover i klik na tab v INSIDE jsou totéž — okamžitě ukážou zvolený obrázek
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
     4. CELOSTRÁNKOVÝ TMAVÝ FOOTER (kruhová animace ze středu bez ping-pongu)
     ======================================================================== */
  const footerStage = document.getElementById('footerStage');
  const footerCircleBg = document.getElementById('footerCircleBg');
  const siteFooter = document.getElementById('siteFooter');
  let footerExpanded = false;

  function updateFooterStage() {
    if (!footerStage || !footerCircleBg || !siteFooter) return false;
    if (window.innerWidth <= 960) return false;

    const rect = footerStage.getBoundingClientRect();
    const scrollable = footerStage.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return false;

    const p = clamp01(-rect.top / scrollable);
    const expandT = smoothstep(clamp01(p / 0.42));
    const scale = lerp(0, getFullCircleScale(), expandT);

    footerCircleBg.style.transform = `scale(${scale.toFixed(4)})`;
    siteFooter.style.opacity = smoothstep(clamp01((p - 0.25) / 0.25)).toFixed(3);

    footerExpanded = expandT > 0.55;
    return footerExpanded;
  }

  // Jedno posunutí kolečkem na vstupu do footeru ho rovnou rozbalí na celou obrazovku
  let footerWheelLock = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      if (window.innerWidth <= 960 || !footerStage || Math.abs(e.deltaY) < 4) return;
      const rect = footerStage.getBoundingClientRect();
      const scrollable = footerStage.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const p = -rect.top / scrollable;
      if (e.deltaY > 0 && rect.top <= window.innerHeight * 0.15 && p >= -0.05 && p < 0.5) {
        e.preventDefault();
        const now = performance.now();
        if (now < footerWheelLock) return;
        footerWheelLock = now + 450;

        const targetY = footerStage.getBoundingClientRect().top + window.scrollY + scrollable;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    },
    { passive: false }
  );

  /* ========================================================================
     5. STICKY HEADER & 6-SVG NAVIGACE
     ======================================================================== */
  const header = document.getElementById('siteHeader');
  const navItems = [...document.querySelectorAll('.header-nav__item')];
  const navTargets = [...document.querySelectorAll('[data-nav-target]')];

  function setActiveNav(id) {
    navItems.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navTarget === id);
    });
  }

  function updateHeader(openingP, isDark) {
    if (!header) return;
    const showHeader = openingP > 0.12;
    header.classList.toggle('is-visible', showHeader);
    header.classList.toggle('is-dark', Boolean(isDark));
    header.setAttribute('aria-hidden', String(!showHeader));

    const pivot = window.innerHeight * 0.35;
    const sections = ['inside', 'reviews', 'about', 'faq'];
    let activeId = null;

    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= pivot) activeId = id;
    }

    if (activeId) {
      setActiveNav(activeId);
    } else if (openingP >= 0.56) {
      setActiveNav('imagine');
    } else {
      setActiveNav('experience');
    }
  }

  navTargets.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.navTarget;

      if ((target === 'experience' || target === 'imagine') && openingStage) {
        const top = openingStage.getBoundingClientRect().top + window.scrollY;
        const scrollable = openingStage.offsetHeight - window.innerHeight;
        const ratio = target === 'experience' ? 0.18 : 0.62;
        window.scrollTo({ top: top + scrollable * ratio, behavior: 'smooth' });
        return;
      }

      if (target === 'inside' && insideSection) {
        jumpToInsideShowcase(0);
        return;
      }

      const el = document.getElementById(target);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  /* ========================================================================
     6. SCROLL LOOP
     ======================================================================== */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const openingP = updateOpeningStage();
      const isInsideDark = updateInsideShowcase();
      const isFooterDark = updateFooterStage();
      updateHeader(openingP, isInsideDark || isFooterDark);
      updateEditorialDecks();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ========================================================================
     7. LAZY-LOAD ASMR, FAQ, NEWSLETTER, OBJEDNÁVKOVÝ MODAL, ROTUJÍCÍ EYEBROW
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

  const faqItems = [...document.querySelectorAll('.faq-item')];
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-item__trigger');
    trigger?.addEventListener('click', () => {
      const wasOpen = item.classList.contains('is-open');
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq-item__trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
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
  const orderForm = document.getElementById('orderForm');
  const orderSuccess = document.getElementById('orderSuccess');
  const orderError = document.getElementById('orderError');
  const qtyInput = document.getElementById('qtyInput');
  const shippingSelect = document.getElementById('shippingOption');
  const pickupPlaceholder = document.getElementById('pickupPlaceholder');
  const summaryShipping = document.getElementById('summaryShipping');
  const summaryTotal = document.getElementById('summaryTotal');
  const successAmount = document.getElementById('successAmount');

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

  function openOrderModal() {
    orderForm.hidden = false;
    orderSuccess.hidden = true;
    orderError.textContent = '';
    updateOrderTotals();
    orderModal.hidden = false;
    orderModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeOrderModal() {
    orderModal.hidden = true;
    orderModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-order]').forEach((b) => b.addEventListener('click', openOrderModal));
  document.getElementById('orderModalClose')?.addEventListener('click', closeOrderModal);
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
