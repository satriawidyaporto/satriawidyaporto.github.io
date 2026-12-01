(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function triggerPrint() {
    window.print();
  }

  ['printTopBtn', 'printFooterBtn'].forEach(function (id) {
    var btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', triggerPrint);
    }
  });

  // Active nav indicator on scroll
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var secMap = {};
    navLinks.forEach(function (a) {
      var id = (a.getAttribute('href') || '').slice(1);
      if (id) secMap[id] = a;
    });
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && secMap[entry.target.id]) {
          navLinks.forEach(function (l) { l.classList.remove('is-active'); });
          secMap[entry.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    Object.keys(secMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
    window.addEventListener('scroll', function () {
      if (window.scrollY < 260) {
        navLinks.forEach(function (l) { l.classList.remove('is-active'); });
      }
    }, { passive: true });
  }

  // Case 2: Interactive live specimen tester for KomikPop, CurlZine, NekoStar
  var sampleInput = document.getElementById('specimenInput');
  var weightSlider = document.getElementById('specimenWeight');
  var weightLabel = document.getElementById('specimenWeightVal');
  var specimenReset = document.getElementById('specimenReset');
  var sampleEls = document.querySelectorAll('[data-specimen-sample]');

  function applySampleText(val) {
    var clean = (val || '').trim();
    sampleEls.forEach(function (el) {
      el.textContent = clean || el.getAttribute('data-default-sample');
    });
  }

  function applySampleWeight(w) {
    if (weightLabel) {
      weightLabel.textContent = w;
    }
    sampleEls.forEach(function (el) {
      el.style.fontWeight = w;
    });
  }

  if (sampleInput) {
    sampleInput.addEventListener('input', function (e) {
      applySampleText(e.target.value);
    });
  }

  if (weightSlider) {
    weightSlider.addEventListener('input', function (e) {
      applySampleWeight(e.target.value);
    });
  }

  if (specimenReset) {
    specimenReset.addEventListener('click', function () {
      if (sampleInput) sampleInput.value = '';
      if (weightSlider) weightSlider.value = '700';
      applySampleText('');
      applySampleWeight('700');
    });
  }

  // Case 1 & Case 7: Video play/pause synced with IntersectionObserver + reduced motion
  var reelItems = document.querySelectorAll('.reel-item');
  reelItems.forEach(function (item) {
    var v = item.querySelector('video');
    var toggle = item.querySelector('[data-reel-toggle]');
    if (!v || !toggle) return;
    function syncToggleLabel() {
      var isPaused = v.paused;
      toggle.textContent = isPaused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
    }
    if (prefersReduced) {
      v.removeAttribute('autoplay');
      v.pause();
    }
    syncToggleLabel();
    v.addEventListener('play', syncToggleLabel);
    v.addEventListener('pause', syncToggleLabel);
    toggle.addEventListener('click', function () {
      if (v.paused) {
        v.setAttribute('data-user-paused', 'false');
        v.play().catch(function () {});
        toggle.textContent = 'Pause';
        toggle.setAttribute('aria-pressed', 'false');
      } else {
        v.setAttribute('data-user-paused', 'true');
        v.pause();
        toggle.textContent = 'Play';
        toggle.setAttribute('aria-pressed', 'true');
      }
    });
  });

  if (!prefersReduced && 'IntersectionObserver' in window) {
    var vidObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        var card = v.closest('[data-reel-carousel]');
        if (card && card.getAttribute('data-reel-carousel') !== '0') {
          v.pause();
          return;
        }
        if (v.getAttribute('data-user-paused') === 'true') return;
        if (entry.isIntersecting) {
          v.play().catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reel-frame video').forEach(function (v) {
      vidObserver.observe(v);
    });
  }

  // Hybrid Video+Still carousel (Case 7 Slot 2)
  document.querySelectorAll('[data-reel-carousel]').forEach(function (card) {
    var slides = [];
    try {
      slides = JSON.parse(card.getAttribute('data-reel-slides') || '[]');
    } catch (e) {
      slides = [];
    }
    if (!slides.length) return;
    var vidPanel = card.querySelector('[data-reel-video-panel]');
    var stillPanel = card.querySelector('[data-reel-still-panel]');
    var vid = vidPanel ? vidPanel.querySelector('video') : null;
    var toggle = card.querySelector('[data-reel-toggle]');
    var zoomLbl = card.querySelector('[data-reel-zoom-label]');
    var counterEl = card.querySelector('[data-reel-counter]');
    var captionEl = card.querySelector('[data-reel-caption]');

    function setReelSlide(nextIdx) {
      var idx = ((nextIdx % slides.length) + slides.length) % slides.length;
      var s = slides[idx];
      card.setAttribute('data-reel-carousel', String(idx));
      if (counterEl) counterEl.textContent = (idx + 1) + ' / ' + slides.length;
      if (captionEl) captionEl.textContent = s.caption || '';

      if (s.kind === 'video') {
        if (vidPanel) vidPanel.hidden = false;
        if (stillPanel) stillPanel.hidden = true;
        if (toggle) toggle.hidden = false;
        if (zoomLbl) zoomLbl.hidden = true;
        if (vid && !prefersReduced && vid.getAttribute('data-user-paused') !== 'true') {
          vid.play().catch(function () {});
        }
      } else {
        if (vid) vid.pause();
        if (vidPanel) vidPanel.hidden = true;
        if (stillPanel) stillPanel.hidden = false;
        if (toggle) toggle.hidden = true;
        if (zoomLbl) zoomLbl.hidden = false;
      }
    }

    var prevBtn = card.querySelector('[data-reel-prev]');
    var nextBtn = card.querySelector('[data-reel-next]');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        var cur = parseInt(card.getAttribute('data-reel-carousel') || '0', 10) || 0;
        setReelSlide(cur - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var cur = parseInt(card.getAttribute('data-reel-carousel') || '0', 10) || 0;
        setReelSlide(cur + 1);
      });
    }
  });

  // Multi-slide image carousels (Selected Work deliverables + More Work cards)
  function parseCardSlides(card) {
    try {
      var parsed = JSON.parse(card.getAttribute('data-slides') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function setCardSlide(card, nextIdx) {
    var slides = parseCardSlides(card);
    if (!slides.length) return;
    var idx = ((nextIdx % slides.length) + slides.length) % slides.length;
    var slide = slides[idx];
    card.setAttribute('data-carousel', String(idx));

    var zoomBtn = card.querySelector('.media-zoom-btn');
    var img = zoomBtn ? zoomBtn.querySelector('img') : null;
    if (img) {
      img.src = slide.src;
      img.alt = slide.alt || '';
      img.classList.toggle('is-mat-contain', slide.fit === 'contain');
      img.style.objectPosition = slide.pos || '';
    }
    if (zoomBtn) {
      zoomBtn.setAttribute('data-zoom-src', slide.src);
      zoomBtn.setAttribute('data-zoom-alt', slide.alt || '');
      zoomBtn.setAttribute('data-zoom-caption', slide.caption || '');
    }

    var counterEl = card.querySelector('[data-carousel-counter]');
    if (counterEl) counterEl.textContent = (idx + 1) + ' / ' + slides.length;

    var captionEl = card.querySelector('[data-carousel-caption]');
    if (captionEl) captionEl.textContent = slide.caption || '';
  }

  document.querySelectorAll('[data-slides]').forEach(function (card) {
    var prevBtn = card.querySelector('[data-carousel-prev]');
    var nextBtn = card.querySelector('[data-carousel-next]');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        var cur = parseInt(card.getAttribute('data-carousel') || '0', 10) || 0;
        setCardSlide(card, cur - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var cur = parseInt(card.getAttribute('data-carousel') || '0', 10) || 0;
        setCardSlide(card, cur + 1);
      });
    }
  });

  // Gallery filter tabs
  var filterBtns = document.querySelectorAll('[data-gallery-filter]');
  var galleryCards = document.querySelectorAll('.gallery-card');

  function applyGalleryFilter(cat) {
    filterBtns.forEach(function (btn) {
      var active = btn.getAttribute('data-gallery-filter') === cat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    galleryCards.forEach(function (card) {
      var show = cat === 'all' || card.getAttribute('data-category') === cat;
      card.hidden = !show;
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyGalleryFilter(btn.getAttribute('data-gallery-filter'));
    });
  });

  // Design Journey brand links: ensure filtered gallery item opens seamlessly
  document.querySelectorAll('.journey-brand-link').forEach(function (link) {
    link.addEventListener('click', function () {
      var targetId = link.getAttribute('href') || '';
      if (targetId.indexOf('#brand-') === 0) {
        applyGalleryFilter('all');
        var targetEl = document.querySelector(targetId);
        if (targetEl) {
          targetEl.classList.remove('is-targeted');
          void targetEl.offsetWidth;
          targetEl.classList.add('is-targeted');
        }
      }
    });
  });

  // Lightbox with dynamic image insertion, multi-slide expansion, backdrop close, and Tab focus trap
  var lightbox = document.getElementById('lightbox');
  var lightboxBody = lightbox ? lightbox.querySelector('.lightbox-body') : null;
  var lightboxStage = document.getElementById('lightboxMedia');
  var lightboxCaption = document.getElementById('lightbox-caption');
  var lightboxCounter = document.getElementById('lightboxCounter');
  var lightboxClose = document.getElementById('lightboxClose');
  var lightboxPrev = document.getElementById('lightboxPrev');
  var lightboxNext = document.getElementById('lightboxNext');
  var reel = document.querySelector('.hero-reel');
  if (reel) {
    var viewport = reel.querySelector('.hero-reel-viewport');
    var track = reel.querySelector('.hero-reel-track');
    var original = track.firstElementChild;
    var duplicate = original.cloneNode(true);
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var toggle = reel.querySelector('.hero-reel-toggle');
    var paused = motion.matches;
    var hovered = false;
    var interacting = false;
    var resumeAfter = 0;
    var lastFrame = 0;
    var fraction = 0;

    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.querySelectorAll('button').forEach(function (button) {
      button.tabIndex = -1;
    });

    function updateReel() {
      if (motion.matches) {
        duplicate.remove();
      } else if (!duplicate.isConnected) {
        track.append(duplicate);
      }
      toggle.hidden = motion.matches;
      toggle.textContent = paused ? 'Play reel' : 'Pause reel';
    }

    toggle.addEventListener('click', function () {
      paused = !paused;
      updateReel();
    });
    motion.addEventListener('change', function () {
      paused = motion.matches;
      updateReel();
    });
    viewport.addEventListener('pointerenter', function (event) {
      if (event.pointerType === 'mouse') hovered = true;
    });
    viewport.addEventListener('pointerleave', function () {
      hovered = false;
    });
    viewport.addEventListener('pointerdown', function () {
      interacting = true;
    });
    function endInteraction() {
      if (!interacting) return;
      interacting = false;
      resumeAfter = performance.now() + 2500;
    }
    window.addEventListener('pointerup', endInteraction);
    window.addEventListener('pointercancel', endInteraction);
    viewport.addEventListener('wheel', function () {
      resumeAfter = performance.now() + 2500;
    }, { passive: true });

    function animateReel(now) {
      var elapsed = Math.min(now - lastFrame, 40);
      lastFrame = now;
      if (!motion.matches && !paused && !hovered && !interacting &&
          now >= resumeAfter && lightbox.hidden && !viewport.matches(':has(:focus-visible)')) {
        fraction += elapsed * 0.034;
        var distance = Math.floor(fraction);
        if (distance) {
          viewport.scrollLeft = (viewport.scrollLeft + distance) % original.offsetWidth;
          fraction -= distance;
        }
      }
      window.requestAnimationFrame(animateReel);
    }

    var reelVideos = Array.from(original.querySelectorAll('video'))
      .concat(Array.from(duplicate.querySelectorAll('video')));
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !motion.matches) {
          entry.target.play().catch(function () {});
        } else {
          entry.target.pause();
        }
      });
    }, { root: viewport, threshold: 0.05 });
    reelVideos.forEach(function (video) {
      video.autoplay = false;
      videoObserver.observe(video);
    });
    motion.addEventListener('change', function () {
      reelVideos.forEach(function (video) {
        video.pause();
        videoObserver.unobserve(video);
        videoObserver.observe(video);
      });
    });

    updateReel();
    window.requestAnimationFrame(animateReel);
  }

  var allZoomButtons = Array.prototype.slice.call(document.querySelectorAll('[data-zoom-src]:not(.hero-reel-card)'));
  var activeSlides = [];
  var currentIndex = -1;
  var lastFocusedEl = null;

  function buildVisibleSlides(triggerBtn) {
    if (triggerBtn.classList.contains('hero-reel-card')) {
      return {
        list: parseCardSlides(triggerBtn),
        index: Number(triggerBtn.getAttribute('data-carousel'))
      };
    }
    var list = [];
    var targetIdx = 0;
    allZoomButtons.forEach(function (btn) {
      var gCard = btn.closest('.gallery-card');
      if (gCard && gCard.hidden) return;
      var cEl = btn.closest('[data-slides]');
      if (cEl) {
        var slides = parseCardSlides(cEl);
        var curSlide = parseInt(cEl.getAttribute('data-carousel') || '0', 10) || 0;
        slides.forEach(function (s, sIdx) {
          if (btn === triggerBtn && sIdx === curSlide) {
            targetIdx = list.length;
          }
          list.push({
            src: s.src,
            alt: s.alt || '',
            caption: s.caption || ''
          });
        });
      } else {
        if (btn === triggerBtn) targetIdx = list.length;
        list.push({
          src: btn.getAttribute('data-zoom-src'),
          alt: btn.getAttribute('data-zoom-alt') || '',
          caption: btn.getAttribute('data-zoom-caption') || ''
        });
      }
    });
    return { list: list, index: targetIdx };
  }

  function renderLightboxAt(idx) {
    if (!lightbox || !lightboxStage || !activeSlides.length) return;
    currentIndex = (idx + activeSlides.length) % activeSlides.length;
    var item = activeSlides[currentIndex];

    lightboxStage.textContent = '';
    var preview = document.createElement(item.poster ? 'video' : 'img');
    preview.src = item.src;
    if (item.poster) {
      preview.poster = item.poster;
      preview.controls = true;
      preview.playsInline = true;
      preview.setAttribute('aria-label', item.alt || '');
    } else {
      preview.alt = item.alt || '';
    }
    preview.addEventListener('error', function () {
      if (preview.parentNode === lightboxStage) {
        lightboxStage.textContent = 'Preview could not be loaded.';
      }
    });
    lightboxStage.appendChild(preview);

    if (lightboxCaption) lightboxCaption.textContent = item.caption || '';
    if (lightboxCounter) lightboxCounter.textContent = (currentIndex + 1) + ' / ' + activeSlides.length;
  }

  function openLightbox(triggerEl) {
    if (!lightbox) return;
    lastFocusedEl = triggerEl || document.activeElement;
    var built = buildVisibleSlides(triggerEl);
    activeSlides = built.list;
    renderLightboxAt(built.index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    if (lightboxStage) lightboxStage.textContent = '';
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus({ preventScroll: true });
    }
  }

  allZoomButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openLightbox(btn);
    });
  });

  if (reel) {
    reel.addEventListener('click', function (event) {
      var card = event.target.closest('.hero-reel-card');
      if (card) openLightbox(card);
    });
  }
  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', function () {
      renderLightboxAt(currentIndex - 1);
    });
  }
  if (lightboxNext) {
    lightboxNext.addEventListener('click', function () {
      renderLightboxAt(currentIndex + 1);
    });
  }
  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target === lightboxBody) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      renderLightboxAt(currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      renderLightboxAt(currentIndex + 1);
    } else if (e.key === 'Tab') {
      var focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(Boolean);
      if (!focusables.length) return;
      var fi = focusables.indexOf(document.activeElement);
      if (e.shiftKey) {
        if (fi <= 0) {
          e.preventDefault();
          focusables[focusables.length - 1].focus();
        }
      } else if (fi === focusables.length - 1 || fi < 0) {
        e.preventDefault();
        focusables[0].focus();
      }
    }
  });
})();
