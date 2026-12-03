(() => {
  'use strict';

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  // Rychlý spring s krátkým přestřelem a rychlým cut-off (Bond vibe)
  function snappySpring(t) {
    const x = clamp01(t);
    if (x === 0 || x === 1) return x;
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  /* ========================================================================
     1. OPENING STAGE: HERO -> EXPERIENCE (2x accent + ...) -> IMAGINE (cropped)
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

  // Rozdělení slov u prvních 3 bloků a u textu před tečkami v 4. bloku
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

  // Delší výdrž Hero (0.00–0.14), pak Experience (0.14–0.56), pak Imagine (0.58–0.92)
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

    // --- 3-fázový morph bílého obdélníku ---
    const grow1 = smoothstep(clamp01((p - 0.06) / 0.09));
    const grow2 = smoothstep(clamp01((p - 0.54) / 0.06));
    const exitT = smoothstep(clamp01((p - 0.91) / 0.09));

    const boxScale = 1 + grow1 * 0.10 + grow2 * 0.26 + exitT * 0.18;
    const boxOpacity = 1 - exitT;

    morphBoxBg.style.transform = `scale(${boxScale.toFixed(4)})`;
    morphBoxBg.style.opacity = boxOpacity.toFixed(3);

    // --- Fáze 1: Hero + Trust Bar (drží déle, mizí až mezi 0.06 a 0.14) ---
    const heroOpacity = 1 - smoothstep(clamp01((p - 0.06) / 0.08));
    heroLayer.style.opacity = heroOpacity.toFixed(3);
    heroLayer.style.pointerEvents = heroOpacity > 0.1 ? 'auto' : 'none';
    heroFrame.style.opacity = heroOpacity.toFixed(3);
    if (heroTrustBar) {
      heroTrustBar.style.opacity = heroOpacity.toFixed(3);
    }

    // --- Fáze 2: Experience ---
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

    // Při přechodu do Imagine mizí i 3. věta a "To už je jen na vás" se zvětší 2× (kotva vlevo dole) + přidá "..."
    const accentGrowT = smoothstep(clamp01((p - 0.48) / 0.07));
    expChunks[2].style.opacity = lerp(1, 0.15, accentGrowT).toFixed(3);
    if (expAccent) {
      const accentScale = lerp(1, 1.85, accentGrowT);
      expAccent.style.transform = `scale(${accentScale.toFixed(3)})`;
    }

    // Postupné rozsvěcení tří teček "..."
    expDots.forEach((dot, dIdx) => {
      const dotStart = 0.48 + dIdx * 0.018;
      const dotP = smoothstep(clamp01((p - dotStart) / 0.015));
      dot.style.opacity = dotP.toFixed(3);
    });

    // --- Fáze 3: Imagine (ořezané přesně podle hran bílého obdélníku) ---
    const imgIn = smoothstep(clamp01((p - 0.58) / 0.03));
    const imgOut = 1 - smoothstep(clamp01((p - 0.90) / 0.06));
    const imgLayerOpacity = imgIn * imgOut;
    imagineLayer.style.opacity = imgLayerOpacity.toFixed(3);
    imagineLayer.setAttribute('aria-hidden', String(imgLayerOpacity < 0.1));

    // Přesný crop podle aktuální pozice zvětšeného bílého obdélníku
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

    const imagineP = clamp01((p - 0.60) / 0.29);
    const floatIdx = imagineP * (imagineItems.length - 1);

    imagineItems.forEach((item, i) => {
      const d = i - floatIdx;
      const yVh = d > 0 ? d * 44 : 0;

      let opacity;
      if (d >= 0) {
        const t = clamp01(1 - d);
        opacity = lerp(0.2, 1, smoothstep(t));
        if (d > 1.2) opacity = Math.max(0, lerp(0.2, 0, (d - 1.2) / 0.45));
      } else {
        const t = clamp01(1 + d / 0.65);
        opacity = smoothstep(t);
      }

      item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
      item.style.opacity = opacity.toFixed(3);
    });

    return p;
  }

  /* ========================================================================
     2. JEDNOTNÝ EDITORIAL DECK (Reviews scrollují dál nahoru a mizí před menubarem)
     ======================================================================== */
  const decks = [...document.querySelectorAll('[data-editorial-deck]')].map((section) => {
    const items = [...section.querySelectorAll('[data-deck-item]')];
    const isReviews = section.classList.contains('section-reviews');
    const stepVh = isReviews ? 85 : 65;
    const spreadVh = isReviews ? 58 : 44;

    section.style.height = `${items.length * stepVh + (isReviews ? 125 : 25)}svh`;
    return { section, items, spreadVh, isReviews };
  });

  function updateEditorialDecks() {
    const isMobile = window.innerWidth <= 960;

    decks.forEach(({ section, items, spreadVh, isReviews }) => {
      if (isMobile && isReviews) return;
      const count = items.length;
      if (count === 0) return;

      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const rawP = clamp01(-rect.top / scrollable);
      const p = isReviews ? clamp01(rawP / 0.72) : rawP;
      const floatIdx = p * (count - 1);

      items.forEach((item, i) => {
        const d = i - floatIdx;

        // Reviews se nezasekávají na středu, ale plynule scrollují dál nahoru a mizí před menubarem
        const yVh = isReviews ? d * spreadVh : (d > 0 ? d * spreadVh : 0);

        let opacity;
        if (d >= 0) {
          const t = clamp01(1 - d);
          opacity = lerp(0.2, 1, smoothstep(t));
          if (d > 1.2) opacity = Math.max(0, lerp(0.2, 0, (d - 1.2) / 0.45));
        } else if (isReviews) {
          // Úplně do ztracena ještě než hitnou menubar (do d = -0.45)
          const t = clamp01(1 + d / 0.45);
          opacity = smoothstep(t);
        } else {
          const t = clamp01(1 + d / 0.65);
          opacity = smoothstep(t);
        }

        item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
        item.style.opacity = opacity.toFixed(3);
        item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
      });
    });
  }

  /* ========================================================================
     3. INSIDE STAGE (Bond Circle Intro -> Dark Blue Showcase -> Detail -> Circle Outro)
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
  // Zkrácený oddech + rychlý Bond circle intro (0.00–0.14), showcase (0.14–0.40),
  // přechod (0.40–0.49), detail + cena (0.49–0.76), pauza (0.76–0.86), circle outro (0.86–1.00)
  const INTRO_END = 0.14;
  const SHOWCASE_END = 0.40;
  const TRANSITION_END = 0.49;
  const DETAIL_END = 0.76;
  const OUTRO_START = 0.86;
  let activeInsideStep = 0;

  function setInsideStep(index) {
    const safe = Math.max(0, Math.min(TOTAL_INSIDE - 1, index));
    if (safe === activeInsideStep) return;
    activeInsideStep = safe;
    insideImgs.forEach((img, i) => img.classList.toggle('is-active', i === safe));
    insideTabs.forEach((tab, i) => tab.classList.toggle('is-active', i === safe));
  }

  function updateInsideShowcase() {
    if (!insideSection || TOTAL_INSIDE === 0) return false;
    const rect = insideSection.getBoundingClientRect();
    const scrollable = insideSection.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return false;

    const p = clamp01(-rect.top / scrollable);
    const isMobile = window.innerWidth <= 960;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxDiag = Math.hypot(vw, vh);
    const fullCircleScale = (maxDiag / 160) * 1.12;

    // --- Bond Circle Intro & Outro ---
    let circleX = 0;
    let circleY = 0;
    let circleScale = fullCircleScale;
    let circleOpacity = 0;
    let isDarkTheme = false;

    if (p > 0.002 && p < INTRO_END) {
      // 4 rychlé fáze s snappySpring:
      // 0.002–0.035: zleva mimo obrazovku -> doprava (scale 1.0)
      // 0.035–0.070: zprava -> zpět doleva + zvětšení o 33 % (scale 1.33)
      // 0.070–0.105: zleva -> střed + zvětšení o 33 % (scale 1.77)
      // 0.105–0.140: roztažení přes celou obrazovku
      circleOpacity = 1;
      if (p < 0.035) {
        const t = snappySpring((p - 0.002) / 0.033);
        circleX = lerp(-vw * 0.62, vw * 0.34, t);
        circleY = lerp(-vh * 0.18, -vh * 0.04, t);
        circleScale = 1.0;
      } else if (p < 0.070) {
        const t = snappySpring((p - 0.035) / 0.035);
        circleX = lerp(vw * 0.34, -vw * 0.32, t);
        circleY = lerp(-vh * 0.04, -vh * 0.16, t);
        circleScale = lerp(1.0, 1.33, t);
      } else if (p < 0.105) {
        const t = snappySpring((p - 0.070) / 0.035);
        circleX = lerp(-vw * 0.32, 0, t);
        circleY = lerp(-vh * 0.16, 0, t);
        circleScale = lerp(1.33, 1.77, t);
      } else {
        const t = smoothstep(clamp01((p - 0.105) / (INTRO_END - 0.105)));
        circleX = 0;
        circleY = 0;
        circleScale = lerp(1.77, fullCircleScale, t);
        if (t > 0.45) isDarkTheme = true;
      }
    } else if (p >= INTRO_END && p < OUTRO_START) {
      circleOpacity = 1;
      circleX = 0;
      circleY = 0;
      circleScale = fullCircleScale;
      isDarkTheme = true;
    } else if (p >= OUTRO_START && p < 1) {
      // Rychlé smrštění zpět do malého kruhu a zmizení
      const outT = smoothstep(clamp01((p - OUTRO_START) / (1 - OUTRO_START)));
      circleX = 0;
      circleY = 0;
      circleScale = lerp(fullCircleScale, 0.35, outT);
      circleOpacity = 1 - smoothstep(clamp01((outT - 0.55) / 0.45));
      if (outT < 0.35) isDarkTheme = true;
    }

    if (insideCircleBg) {
      insideCircleBg.style.transform = `translate3d(${circleX.toFixed(1)}px, ${circleY.toFixed(1)}px, 0) scale(${circleScale.toFixed(4)})`;
      insideCircleBg.style.opacity = circleOpacity.toFixed(3);
    }

    // Obsah INSIDE se objeví hned jak se kruh roztáhne (zkrácený nástup)
    const contentIn = smoothstep(clamp01((p - 0.12) / 0.04));
    const outroT = smoothstep(clamp01((p - OUTRO_START) / (1 - OUTRO_START)));

    // 1. Aktivní tab v rámci INTRO_END..SHOWCASE_END (čistý střih bez bounce)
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
      insideShowcaseWrap.style.pointerEvents = tabsOpacity > 0.1 ? 'auto' : 'none';
    }

    // 3. Odstavce + cenovka vpravo + jemný zoom krabice 0.90 -> 1.00 + scale & fade out při odchodu do Reviews
    const detailP = clamp01((p - TRANSITION_END) / (DETAIL_END - TRANSITION_END));

    if (insideDetailWrap && insideClosedBox) {
      const detailIn = smoothstep(clamp01((transT - 0.15) / 0.75));
      const detailOut = 1 - smoothstep(clamp01(outroT / 0.65));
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
      const yVh = d > 0 ? d * 44 : 0;

      let opacity;
      if (d >= 0) {
        const t = clamp01(1 - d);
        opacity = lerp(0.2, 1, smoothstep(t));
        if (d > 1.2) opacity = Math.max(0, lerp(0.2, 0, (d - 1.2) / 0.45));
      } else {
        const t = clamp01(1 + d / 0.65);
        opacity = smoothstep(t);
      }

      item.style.transform = `translate3d(0, calc(-50% + ${yVh.toFixed(2)}vh), 0)`;
      item.style.opacity = opacity.toFixed(3);
      item.style.pointerEvents = Math.abs(d) < 0.35 ? 'auto' : 'none';
    });

    return isDarkTheme;
  }

  // Přímý skok na tab bez probliknutí mezikroků
  insideTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!insideSection) return;
      const idx = Number(tab.dataset.insideTab);
      const sectionTop = insideSection.getBoundingClientRect().top + window.scrollY;
      const scrollable = insideSection.offsetHeight - window.innerHeight;
      const targetProgress = INTRO_END + ((idx + 0.5) / TOTAL_INSIDE) * (SHOWCASE_END - INTRO_END);
      const targetY = sectionTop + targetProgress * scrollable;

      setInsideStep(idx);
      window.scrollTo({ top: targetY, behavior: 'instant' });
    });
  });

  /* ========================================================================
     4. STICKY HEADER & 6-SVG NAVIGACE
     ======================================================================== */
  const header = document.getElementById('siteHeader');
  const navItems = [...document.querySelectorAll('.header-nav__item')];
  const navTargets = [...document.querySelectorAll('[data-nav-target]')];

  function setActiveNav(id) {
    navItems.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navTarget === id);
    });
  }

  function updateHeader(openingP, isInsideDark) {
    if (!header) return;
    const showHeader = openingP > 0.12;
    header.classList.toggle('is-visible', showHeader);
    header.classList.toggle('is-dark', Boolean(isInsideDark));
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
        const top = insideSection.getBoundingClientRect().top + window.scrollY;
        const scrollable = insideSection.offsetHeight - window.innerHeight;
        const targetY = top + (INTRO_END + 0.02) * scrollable;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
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
     5. SCROLL LOOP
     ======================================================================== */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const openingP = updateOpeningStage();
      const isInsideDark = updateInsideShowcase();
      updateHeader(openingP, isInsideDark);
      updateEditorialDecks();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ========================================================================
     6. LAZY-LOAD ASMR, FAQ, NEWSLETTER, OBJEDNÁVKOVÝ MODAL, ROTUJÍCÍ EYEBROW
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
