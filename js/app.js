// ==========================================================================
// Honolulu Ceramic Pro - application controller
// ==========================================================================

import { BRAND, SERVICES, OAHU_ZONES } from "./data.js?v=39";
import { initShowroom3D } from "./showroom3d.js?v=36";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

let showroom = null;

function setActiveCamUI(camKey) {
  $$("[data-cam]").forEach((b) => b.classList.toggle("is-active", b.dataset.cam === camKey));
}

function setActivePolishUI(mode) {
  $$("[data-polish]").forEach((b) => b.classList.toggle("is-active", b.dataset.polish === mode));
  $("#splitBox")?.classList.toggle("is-disabled", mode !== "split");
  showroom?.setPolishMode(mode);
}

// --------------------------------------------------------------------------
// 1. INTERACTIVE 3D LEXUS GARAGE & PART-CLICK ESTIMATOR BRIDGE
// --------------------------------------------------------------------------
function setupHeroShowroom() {
  const canvas = $("#showroomCanvas");
  const loader = $("#studioLoader");
  const poster = $("#studioPoster");

  try {
    showroom = initShowroom3D({
      canvas,
      loaderEl: loader,
      onModelReady() {
        // Keep highlights off until a service or camera angle is selected
        sync3DFinishVisual(null);
        if (poster) {
          requestAnimationFrame(() => requestAnimationFrame(() => poster.classList.add("is-ready")));
        }
      },
      onPartClick(zone) {
        handle3DPartAction(zone);
      }
    });
  } catch (err) {
    console.warn("3D Showroom fallback:", err);
    if (loader) loader.classList.add("is-hidden");
    const wrap = $("#studioCanvasWrap");
    if (wrap && !poster) wrap.style.background = "url('images/hero-poster.webp') center/cover no-repeat";
  }

  const splitRange = $("#split3dRange");
  $$("[data-polish]").forEach((btn) => {
    btn.addEventListener("click", () => setActivePolishUI(btn.dataset.polish));
  });

  splitRange?.addEventListener("input", (e) => {
    showroom?.setSplitNorm(Number(e.target.value) / 100);
  });

  $$("[data-cam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cam = btn.dataset.cam;
      setActiveCamUI(cam);
      showroom?.setCameraPreset(cam);
      if (cam === "headlights") {
        showroom?.setFocusZone("headlights");
      } else if (cam === "taillights") {
        showroom?.setFocusZone("taillights");
      } else if (cam === "hood") {
        showroom?.setFocusZone("paint");
      } else {
        showroom?.setFocusZone(cfg.services.has("ceramic") ? "ceramic" : null);
      }
    });
  });

  $$("[data-finish]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("[data-finish]").forEach((b) => b.classList.toggle("is-active", b === btn));
      showroom?.setFinish(btn.dataset.finish);
    });
  });

  // Kinetic Cycling Headline Phrase
  const cycleEl = $("#heroCycleLine");
  const lines = ["Done Right.", "Mirror Deep.", "Swirl-Free.", "Ceramic Sealed."];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (cycleEl && !reduced) {
    let i = 0;
    setInterval(() => {
      cycleEl.classList.add("is-out");
      setTimeout(() => {
        i = (i + 1) % lines.length;
        cycleEl.textContent = lines[i];
        cycleEl.classList.remove("is-out");
        cycleEl.classList.add("is-in-start");
        void cycleEl.offsetHeight;
        cycleEl.classList.remove("is-in-start");
      }, 420);
    }, 3400);
  }
}

// --------------------------------------------------------------------------
// 2. PHOTOREALISTIC 50/50 MACRO HOOD WIPE (Zero Native Drag/Selection Bugs)
// --------------------------------------------------------------------------
function setupHoodCompare() {
  const el = $("#hoodCompare");
  const beforeLayer = $("#hoodBeforeLayer");
  const tape = $("#hoodTape");
  if (!el || !beforeLayer || !tape) return;

  let pct = 50;
  let dragging = false;
  let activePointerId = null;

  const applyPct = (val) => {
    pct = Math.max(4, Math.min(96, val));
    beforeLayer.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    tape.style.left = `${pct}%`;
    el.setAttribute("aria-valuenow", String(Math.round(pct)));
  };

  const fromClientX = (clientX) => {
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    applyPct(((clientX - r.left) / r.width) * 100);
  };

  const stopDragging = () => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("is-dragging");
    if (activePointerId !== null) {
      try {
        if (el.hasPointerCapture?.(activePointerId)) {
          el.releasePointerCapture(activePointerId);
        }
      } catch { /* ignore */ }
      activePointerId = null;
    }
  };

  // Prevent browser native image ghost dragging or text highlight selection
  el.addEventListener("dragstart", (e) => e.preventDefault());
  el.addEventListener("selectstart", (e) => e.preventDefault());
  el.addEventListener("mousedown", (e) => e.preventDefault());

  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    window.getSelection?.()?.removeAllRanges();
    dragging = true;
    activePointerId = e.pointerId;
    el.classList.add("is-dragging");
    try {
      el.setPointerCapture?.(e.pointerId);
    } catch { /* ignore */ }
    fromClientX(e.clientX);
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    e.preventDefault();
    fromClientX(e.clientX);
  });

  window.addEventListener("pointerup", stopDragging);
  window.addEventListener("pointercancel", stopDragging);
  window.addEventListener("blur", stopDragging);

  el.addEventListener("dblclick", (e) => {
    e.preventDefault();
    applyPct(50);
  });

  el.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      applyPct(pct - 5);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      applyPct(pct + 5);
    }
  });

  applyPct(50);
}

// --------------------------------------------------------------------------
// 3. FOUR CAPSULE SERVICES (4-Up Desktop + Smooth Scroll Controls Mobile)
// --------------------------------------------------------------------------
let activeSvc = SERVICES[0];

function selectDiscipline(id, fromUserClick = false) {
  const svc = SERVICES.find((s) => s.id === id) || SERVICES[0];
  activeSvc = svc;

  $$(".capsule-card").forEach((c) => c.classList.toggle("is-selected", c.dataset.svcId === svc.id));

  $("#svcStageIndex").textContent = `${svc.index} / ${svc.subtitle.toUpperCase()}`;
  $("#svcStageTitle").textContent = svc.title;
  $("#svcStageDesc").textContent = svc.description;
  $("#svcStageSpecs").innerHTML = svc.specs
    .map(
      (sp) => `
    <div class="service-stage__spec">
      <div class="service-stage__spec-k">${sp.k}</div>
      <div class="service-stage__spec-v">${sp.v}</div>
    </div>`
    )
    .join("");

  if (fromUserClick) {
    const bookBtn = $("#svcStageBookBtn");
    if (bookBtn) {
      bookBtn.classList.add("is-book-ready");
      bookBtn.classList.remove("is-book-pulse");
      void bookBtn.offsetWidth;
      bookBtn.classList.add("is-book-pulse");
    }
  }
}

function setupServices() {
  const track = $("#capsuleGrid");
  if (track) {
    track.innerHTML = SERVICES.map(
      (s, i) => `
      <article class="capsule-card ${i === 0 ? "is-selected" : ""} fade-up" data-svc-id="${s.id}" role="button" tabindex="0">
        <div class="capsule-card__frame">
          <img src="${s.image}" alt="${s.title}" loading="lazy" decoding="async" />
          <div class="capsule-card__overlay">
            <span class="capsule-card__num">${s.index}</span>
            <div>
              <div class="capsule-card__title">${s.shortTitle}</div>
              <div class="capsule-card__sub">${s.subtitle}</div>
            </div>
          </div>
        </div>
      </article>`
    ).join("");

    $$(".capsule-card", track).forEach((card) => {
      card.addEventListener("click", () => selectDiscipline(card.dataset.svcId, true));
      card.addEventListener("mouseenter", () => {
        if (window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) {
          selectDiscipline(card.dataset.svcId, false);
        }
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectDiscipline(card.dataset.svcId, true);
        }
      });
    });

    $("#capPrev")?.addEventListener("click", () => track.scrollBy({ left: -240, behavior: "smooth" }));
    $("#capNext")?.addEventListener("click", () => track.scrollBy({ left: 240, behavior: "smooth" }));
  }

  $$("[data-select-svc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectDiscipline(btn.dataset.selectSvc, true);
      $("#services")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  $("#svcStageBookBtn")?.addEventListener("click", () => {
    const sel = $("#bService");
    if (sel) sel.value = activeSvc.title;
    const banner = $("#bookingQuoteBanner");
    const bannerTxt = $("#bookingQuoteText");
    if (banner && bannerTxt) {
      const r = getServiceRange(activeSvc, cfg.size);
      bannerTxt.textContent = `Selected: ${activeSvc.title} · Est. $${r.low}-$${r.high}`;
      banner.hidden = false;
    }
    $("#contact")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#bName")?.focus(), 450);
  });

  selectDiscipline(SERVICES[0].id);
}

// --------------------------------------------------------------------------
// 4. INTERACTIVE 3D LEXUS 4-SERVICE ESTIMATOR (CLEAN BOTTOM DOCK + 3D TRACE)
// --------------------------------------------------------------------------
const cfg = { size: "sedan", services: new Set() };
let lastTotalText = "";
let pricePopTimer = null;

const SIZE_FACTOR = {
  sedan: { label: "Sedan / Coupe", mult: 1.0, hrsAdd: 0 },
  suv: { label: "SUV / Crossover", mult: 1.12, hrsAdd: 1 },
  truck: { label: "Truck / 3-Row", mult: 1.25, hrsAdd: 2 },
  moto: { label: "Motorcycle", mult: 0.55, hrsAdd: -1, headlightRange: { low: 80, high: 110 } },
  boat: { label: "Boat / Marine", mult: 1.65, hrsAdd: 3, headlightRange: { low: 180, high: 240 } }
};

function getServiceRange(svc, sizeKey = cfg.size) {
  const sf = SIZE_FACTOR[sizeKey] || SIZE_FACTOR.sedan;
  if (svc.id === "headlights" && sf.headlightRange) {
    return { low: sf.headlightRange.low, high: sf.headlightRange.high };
  }
  const mult = svc.scalesBySize ? sf.mult : 1;
  const low = Math.round((svc.baseLow * mult) / 10) * 10;
  const high = Math.round((svc.baseHigh * mult) / 10) * 10;
  return { low, high };
}

function getSelectedZonesArray() {
  const zones = [];
  if (cfg.services.has("stage1") || cfg.services.has("stage2")) zones.push("paint");
  if (cfg.services.has("headlights")) {
    zones.push("headlights");
    zones.push("taillights");
  }
  if (cfg.services.has("ceramic")) zones.push("ceramic");
  return zones;
}

function sync3DFinishVisual(focusZone = undefined) {
  if (!showroom) return;
  if (cfg.services.has("ceramic")) showroom.setFinishLevel(2);
  else if (cfg.services.has("stage2")) showroom.setFinishLevel(1);
  else if (cfg.services.has("stage1")) showroom.setFinishLevel(0);
  else showroom.setFinishLevel(2);
  showroom.setSelectedZones(getSelectedZonesArray(), focusZone);
}

function computeConfig() {
  const sf = SIZE_FACTOR[cfg.size] || SIZE_FACTOR.sedan;
  let low = 0;
  let high = 0;
  let hrsLow = 0;
  let hrsHigh = 0;
  const activeServices = [];

  SERVICES.forEach((svc) => {
    if (!cfg.services.has(svc.id)) return;
    const r = getServiceRange(svc, cfg.size);
    low += r.low;
    high += r.high;
    hrsLow += svc.hrsLow;
    hrsHigh += svc.hrsHigh;
    activeServices.push(svc);
  });

  if (activeServices.some((s) => s.scalesBySize)) {
    hrsLow = Math.max(1, hrsLow + sf.hrsAdd);
    hrsHigh = Math.max(hrsLow, hrsHigh + sf.hrsAdd);
  }

  const hrsText =
    activeServices.length === 0
      ? "Instant quote"
      : hrsLow === hrsHigh
        ? `~${hrsLow} hr${hrsLow > 1 ? "s" : ""}`
        : `${hrsLow}-${hrsHigh} hrs`;
  const labels = activeServices.map((s) => s.shortTitle);
  const summary =
    activeServices.length > 0
      ? `3D Build (${sf.label}): ${labels.join(" + ")} | Est. $${low.toLocaleString()}-$${high.toLocaleString()} (${hrsText})`
      : "";
  return { sf, low, high, hrsText, activeServices, labels, summary };
}

function syncConfiguratorUI(focusZone = undefined) {
  const res = computeConfig();

  // Update each of the 4 service tiles (active state + vehicle-size-scaled prices + clean + / ✓ circle)
  SERVICES.forEach((svc) => {
    const isAct = cfg.services.has(svc.id);
    const tile = $(`[data-est-svc="${svc.id}"]`);
    const priceEl = $(`[data-est-price="${svc.id}"]`);
    const stateEl = $(`[data-est-state="${svc.id}"]`);
    const r = getServiceRange(svc, cfg.size);
    if (priceEl) priceEl.textContent = `$${r.low}-$${r.high}`;
    if (stateEl) stateEl.textContent = isAct ? "✓" : "+";
    if (tile) tile.classList.toggle("is-active", isAct);
  });

  // Update compact right-hand live quote box
  const totalEl = $("#estTotalPrice");
  const hrsEl = $("#estTotalHours");
  const ctaEl = $("#lockConfigBtn");
  const hasAny = res.activeServices.length > 0;
  const newTotalText = hasAny ? `$${res.low.toLocaleString()} - $${res.high.toLocaleString()}` : "Pick services";

  const totalChanged = newTotalText !== lastTotalText;
  if (totalEl) {
    totalEl.textContent = newTotalText;
    totalEl.classList.toggle("has-total", hasAny);
    if (hasAny && lastTotalText && totalChanged) {
      clearTimeout(pricePopTimer);
      totalEl.classList.add("is-pop");
      pricePopTimer = setTimeout(() => totalEl.classList.remove("is-pop"), 380);
    }
    lastTotalText = newTotalText;
  }
  if (hrsEl) {
    hrsEl.textContent = hasAny
      ? `${res.activeServices.length} selected · ${res.hrsText}`
      : "Instant quote";
  }
  if (ctaEl) {
    const wasReady = ctaEl.classList.contains("is-book-ready");
    ctaEl.textContent = hasAny ? "Book Quote →" : "Get Quote →";
    ctaEl.classList.toggle("is-book-ready", hasAny);
    if (hasAny && (!wasReady || totalChanged)) {
      ctaEl.classList.remove("is-book-pulse");
      void ctaEl.offsetWidth;
      ctaEl.classList.add("is-book-pulse");
    } else if (!hasAny) {
      ctaEl.classList.remove("is-book-pulse");
    }
  }

  sync3DFinishVisual(focusZone);
}

function toggleEstService(id, focusCamera = true) {
  const svc = SERVICES.find((s) => s.id === id);
  const wasActive = cfg.services.has(id);

  if (id === "stage1") {
    if (wasActive) {
      cfg.services.delete("stage1");
    } else {
      cfg.services.delete("stage2");
      cfg.services.add("stage1");
    }
  } else if (id === "stage2") {
    if (wasActive) {
      cfg.services.delete("stage2");
    } else {
      cfg.services.delete("stage1");
      cfg.services.add("stage2");
    }
  } else {
    if (wasActive) {
      cfg.services.delete(id);
    } else {
      cfg.services.add(id);
    }
  }

  const nowActive = cfg.services.has(id);
  const nextFocus = nowActive ? svc?.zone || "paint" : getSelectedZonesArray()[0] || null;
  syncConfiguratorUI(nextFocus);

  // Frame selected zone in 3D with split comparison
  if (focusCamera && nowActive) {
    if (svc?.camPreset) {
      setActiveCamUI(svc.camPreset);
      showroom?.setCameraPreset(svc.camPreset);
    }
    setActivePolishUI("split");
  }
}

function handle3DPartAction(zone) {
  if (zone === "headlights") {
    toggleEstService("headlights", true);
    return;
  }
  if (zone === "taillights") {
    toggleEstService("headlights", false);
    if (cfg.services.has("headlights")) {
      setActiveCamUI("taillights");
      showroom?.setCameraPreset("taillights");
      showroom?.setFocusZone("taillights");
      setActivePolishUI("split");
    }
    return;
  }
  if (zone === "ceramic") {
    toggleEstService("ceramic", true);
    return;
  }
  if (cfg.services.has("stage2")) {
    toggleEstService("stage1", true);
  } else {
    toggleEstService("stage2", true);
  }
}

function setupConfigurator() {
  $$("[data-est-svc]").forEach((btn) => {
    const id = btn.dataset.estSvc;
    btn.addEventListener("click", () => toggleEstService(id, true));
  });

  $$("[data-size]").forEach((btn) => {
    btn.addEventListener("click", () => {
      cfg.size = btn.dataset.size;
      $$("[data-size]").forEach((b) => b.classList.toggle("is-active", b === btn));
      syncConfiguratorUI();
    });
  });

  $("#lockConfigBtn")?.addEventListener("click", () => {
    const res = computeConfig();
    const sel = $("#bService");
    const notes = $("#bNotes");
    const banner = $("#bookingQuoteBanner");
    const bannerTxt = $("#bookingQuoteText");
    if (res.activeServices.length > 0) {
      if (sel) {
        sel.value = res.activeServices.length === 1 ? res.activeServices[0].title : "Custom 3D Package Build";
      }
      if (notes) notes.value = res.summary;
      if (banner && bannerTxt) {
        bannerTxt.textContent = `Selected (${res.sf.label}): ${res.labels.join(" + ")} · Est. $${res.low.toLocaleString()}-$${res.high.toLocaleString()} (${res.hrsText})`;
        banner.hidden = false;
      }
    }
    $("#contact")?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#bName")?.focus(), 460);
  });

  syncConfiguratorUI(null);
}

// --------------------------------------------------------------------------
// 5. INTERACTIVE REAL SATELLITE OʻAHU DISPATCH MAP (LEAFLET + ESRI IMAGERY)
// --------------------------------------------------------------------------
let leafletPromise = null;
function loadLeafletAssets() {
  if (typeof window.L !== "undefined") return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet-css]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "js/vendor/leaflet/leaflet.css";
      link.dataset.leafletCss = "1";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = "js/vendor/leaflet/leaflet.js";
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return leafletPromise;
}

function scheduleOahuMap() {
  const oahuSec = $("#oahu");
  if (!oahuSec) return;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    loadLeafletAssets()
      .then(() => setupOahuMap())
      .catch((err) => console.warn("Map load failed:", err));
  };

  if (location.hash === "#oahu") {
    start();
    return;
  }

  $$('a[href="#oahu"]').forEach((a) => a.addEventListener("click", start, { once: true }));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: "750px 0px" }
    );
    io.observe(oahuSec);
  } else {
    start();
  }
}

function setupOahuMap() {
  const mapEl = $("#oahuSatMap");
  const pillsEl = $("#oahuZonePills");
  const badgeEl = $("#oahuZoneBadge");
  const coordsEl = $("#oahuZoneCoords");
  const routeTxt = $("#oahuZoneRoute");
  const titleEl = $("#oahuZoneTitle");
  const descEl = $("#oahuZoneDesc");
  const etaEl = $("#oahuZoneEta");
  const overviewBtn = $("#satOverviewBtn");
  const routeBtn = $("#satRouteBtn");
  const zoomInBtn = $("#satZoomInBtn");
  const zoomOutBtn = $("#satZoomOutBtn");
  const hintEl = $("#oahuSatHint");
  if (!mapEl || typeof window.L === "undefined") return;

  const L = window.L;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAN_BOUNDS = L.latLngBounds([20.95, -158.65], [22.0, -157.3]);

  const map = L.map(mapEl, {
    zoomControl: false,
    scrollWheelZoom: false,
    attributionControl: true,
    zoomSnap: 1,
    zoomDelta: 1,
    minZoom: 9,
    maxZoom: 18,
    maxBounds: PAN_BOUNDS,
    maxBoundsViscosity: 0.85
  });

  map.attributionControl.setPrefix(false);

  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Satellite © Esri, Maxar",
      maxNativeZoom: 18,
      maxZoom: 18,
      keepBuffer: 6
    }
  ).addTo(map);

  // Subtle HQ dispatch radius rings around Honolulu 96822
  const hq = OAHU_ZONES[0];
  L.circle([hq.lat, hq.lng], {
    radius: 5200,
    color: "rgba(157, 200, 224, 0.34)",
    weight: 1,
    dashArray: "3 6",
    fillColor: "rgba(124, 167, 194, 0.05)",
    fillOpacity: 1,
    interactive: false
  }).addTo(map);

  const routeLayer = L.layerGroup().addTo(map);
  const markerMap = new Map();
  let activeZone = OAHU_ZONES[0];

  const syncModeButtons = () => {
    const z = map.getZoom();
    overviewBtn?.classList.toggle("is-active", z <= 10.5);
    routeBtn?.classList.toggle("is-active", z > 10.5);
  };
  map.on("zoomend", syncModeButtons);
  map.on("dragstart", () => hintEl?.classList.add("is-muted"));

  const fitIsland = (animate = false) => {
    const mobile = window.innerWidth < 640;
    const center = mobile ? [21.45, -157.92] : [21.455, -157.945];
    const z = mobile ? 9 : 10;
    if (animate && !reducedMotion) {
      map.flyTo(center, z, { duration: 1.05, easeLinearity: 0.25 });
    } else {
      map.setView(center, z, { animate: false });
    }
  };

  const fitZoneRoute = (zone, animate = true) => {
    const mobile = window.innerWidth < 640;
    if (zone.route && zone.route.length >= 2) {
      const bounds = L.latLngBounds(zone.route);
      const pad = mobile ? [44, 44] : [72, 72];
      if (!animate || reducedMotion) {
        map.fitBounds(bounds, { padding: pad, maxZoom: 12, animate: false });
      } else {
        map.flyToBounds(bounds, { padding: pad, maxZoom: 12, duration: 1.05 });
      }
      return;
    }
    // Central Honolulu HQ: balanced city-level overview (user can still zoom to 18 with + / pinch)
    const hqZoom = mobile ? 11 : 12;
    if (!animate || reducedMotion) {
      map.setView([zone.lat, zone.lng], hqZoom, { animate: false });
    } else {
      map.flyTo([zone.lat, zone.lng], hqZoom, { duration: 1.0, easeLinearity: 0.25 });
    }
  };

  const renderRoute = (zone) => {
    routeLayer.clearLayers();
    if (!zone.route || zone.route.length < 2) return;

    // Soft outer halo
    L.polyline(zone.route, {
      color: "#7cb4d4",
      weight: 7,
      opacity: 0.3,
      lineCap: "round",
      lineJoin: "round",
      className: "sat-route-glow",
      interactive: false
    }).addTo(routeLayer);

    // Crisp core route line
    L.polyline(zone.route, {
      color: "#e2f3fc",
      weight: 2.5,
      opacity: 0.92,
      lineCap: "round",
      lineJoin: "round",
      interactive: false
    }).addTo(routeLayer);

    // Animated directional pulse along highway (brushed platinum ice)
    L.polyline(zone.route, {
      color: "#d8ebf7",
      weight: 2.2,
      opacity: 0.82,
      dashArray: "6 18",
      lineCap: "round",
      lineJoin: "round",
      className: "sat-route-dash",
      interactive: false
    }).addTo(routeLayer);
  };

  const selectZone = (zone, { fly = false } = {}) => {
    activeZone = zone;

    // Update marker active states
    markerMap.forEach((marker, id) => {
      const el = marker.getElement()?.querySelector(".sat-pin");
      if (el) el.classList.toggle("is-active", id === zone.id);
      marker.setZIndexOffset(id === zone.id ? 600 : id === "honolulu" ? 300 : 100);
    });

    // Update neighborhood pills
    if (pillsEl) {
      $$(".oahu-zone-pill", pillsEl).forEach((btn) => {
        const isAct = btn.dataset.oid === zone.id;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-selected", String(isAct));
      });
    }

    // Update compact floating badge & any optional readout elements
    if (badgeEl) {
      badgeEl.textContent =
        zone.id === "honolulu" ? "Honolulu HQ · 96822" : `${zone.shortName || zone.name} · ${zone.eta}`;
    }
    if (titleEl) titleEl.textContent = zone.name.toUpperCase();
    if (descEl) descEl.textContent = zone.desc;
    if (etaEl) etaEl.textContent = zone.eta;
    if (routeTxt) routeTxt.textContent = zone.via || "";
    if (coordsEl && zone.coordsLabel) coordsEl.textContent = zone.coordsLabel;

    renderRoute(zone);

    if (fly) {
      hintEl?.classList.add("is-muted");
      fitZoneRoute(zone, true);
    }
  };

  // Add custom satellite pins & quick-select neighborhood pills
  if (pillsEl) pillsEl.innerHTML = "";

  OAHU_ZONES.forEach((z, idx) => {
    const isHq = idx === 0;
    const icon = L.divIcon({
      className: "sat-pin-icon",
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      html: `
        <div class="sat-pin sat-pin--${z.pinAnchor || "top"} ${isHq ? "is-hq is-active" : ""}" data-oid="${z.id}">
          <span class="sat-pin__pulse"></span>
          <span class="sat-pin__ring"></span>
          <span class="sat-pin__core"></span>
          <span class="sat-pin__label">${z.shortName || z.name.split(" / ")[0]}</span>
        </div>
      `
    });

    const marker = L.marker([z.lat, z.lng], {
      icon,
      zIndexOffset: isHq ? 600 : 100
    }).addTo(map);

    marker.on("click", () => selectZone(z, { fly: true }));
    markerMap.set(z.id, marker);

    if (pillsEl) {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `oahu-zone-pill ${isHq ? "is-active" : ""}`;
      pill.dataset.oid = z.id;
      pill.setAttribute("role", "tab");
      pill.setAttribute("aria-selected", String(isHq));
      pill.textContent = z.shortName || z.name.split(" / ")[0];
      pill.addEventListener("click", () => selectZone(z, { fly: true }));
      pillsEl.appendChild(pill);
    }
  });

  // Floating map toolbar controls
  overviewBtn?.addEventListener("click", () => {
    hintEl?.classList.add("is-muted");
    fitIsland(true);
  });

  routeBtn?.addEventListener("click", () => {
    hintEl?.classList.add("is-muted");
    const target = activeZone.route && activeZone.route.length >= 2 ? activeZone : OAHU_ZONES[4];
    if (target !== activeZone) selectZone(target, { fly: false });
    fitZoneRoute(target, true);
  });

  zoomInBtn?.addEventListener("click", () => {
    hintEl?.classList.add("is-muted");
    map.zoomIn(1);
  });

  zoomOutBtn?.addEventListener("click", () => {
    hintEl?.classList.add("is-muted");
    map.zoomOut(1);
  });

  // Ensure crisp tile layout when scrolled into view or resized
  const oahuSec = $("#oahu");
  if (oahuSec && "IntersectionObserver" in window) {
    const mapIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          map.invalidateSize({ animate: false });
          if (map.getZoom() <= 10.5) fitIsland(false);
          mapIo.disconnect();
        }
      },
      { rootMargin: "220px 0px" }
    );
    mapIo.observe(oahuSec);
  }
  window.addEventListener(
    "resize",
    () => {
      map.invalidateSize({ animate: false });
      if (map.getZoom() <= 10.5) fitIsland(false);
    },
    { passive: true }
  );

  // Initial state: full Oʻahu island satellite overview with Honolulu HQ active
  fitIsland(false);
  selectZone(OAHU_ZONES[0], { fly: false });
  syncModeButtons();
}

// --------------------------------------------------------------------------
// 7. SILKY CURSOR LENS, CARD LIGHT-SHEEN, MAGNETIC PILLS & CONCIERGE
// --------------------------------------------------------------------------
function setupSilkyMotionAndConcierge() {
  const topbar = $("#topbar");
  const getScrollY = () => Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0);
  const onScroll = () => topbar?.classList.toggle("is-scrolled", getScrollY() > 20);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("hashchange", () => requestAnimationFrame(onScroll));
  window.addEventListener("load", onScroll);
  onScroll();

  const burger = $("#burgerBtn");
  const menu = $("#mobileMenu");
  burger?.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
    burger.textContent = open ? "✕" : "☰";
  });
  $$("#mobileMenu a").forEach((a) =>
    a.addEventListener("click", () => {
      menu.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      burger.textContent = "☰";
    })
  );

  $("#mobileQuoteBtn")?.addEventListener("click", () => $("#contact")?.scrollIntoView({ behavior: "smooth" }));

  // Booking Form + Multi-Photo Upload with Auto-Compression & Real Email Attachments
  const form = $("#bookingForm");
  const statusEl = $("#bookingStatus");
  const submitBtn = $("#bookingSubmitBtn");
  const photoDrop = $("#photoDrop");
  const photoPicker = $("#bPhotoPicker");
  const photoGrid = $("#photoPreviewGrid");
  const photoCountEl = $("#photoCount");
  const photoHintEl = $("#photoHint");
  const photoSlots = [$("#bPhotoSlot1"), $("#bPhotoSlot2"), $("#bPhotoSlot3"), $("#bPhotoSlot4")];

  const MAX_PHOTOS = 4;
  const MAX_TOTAL_BYTES = 9 * 1024 * 1024; // Safe under FormSubmit's 10 MB attachment cap
  let attachedPhotos = []; // [{ file, url, sizeLabel }]

  // Show confirmation message cleanly when returning from FormSubmit (?sent=1#contact)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("sent") === "1" && statusEl) {
    statusEl.classList.add("is-visible");
    statusEl.innerHTML = `<strong>Request sent!</strong> I got your details and photos and will get back to you soon. Need a faster reply? Call or text <a href="${BRAND.phoneHref}" style="color:var(--slate-soft);text-decoration:underline">${BRAND.phoneDisplay}</a>.`;
    urlParams.delete("sent");
    const cleanSearch = urlParams.toString();
    const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", cleanUrl);
  }

  const formatSize = (bytes) =>
    bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  const compressPhotoFile = (file) =>
    new Promise((resolve) => {
      if (!file || !file.type.startsWith("image/") || file.size <= 350 * 1024) {
        resolve(file);
        return;
      }
      const readerUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1600;
          let { naturalWidth: w, naturalHeight: h } = img;
          if (w > maxDim || h > maxDim) {
            const scale = maxDim / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          c.toBlob(
            (blob) => {
              URL.revokeObjectURL(readerUrl);
              if (blob && blob.size < file.size) {
                const base = file.name.replace(/\.[^.]+$/, "");
                resolve(new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() }));
              } else {
                resolve(file);
              }
            },
            "image/jpeg",
            0.82
          );
        } catch {
          URL.revokeObjectURL(readerUrl);
          resolve(file);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(readerUrl);
        resolve(file);
      };
      img.src = readerUrl;
    });

  const syncPhotoSlots = () => {
    photoSlots.forEach((slot, idx) => {
      if (!slot) return;
      try {
        const dt = new DataTransfer();
        if (attachedPhotos[idx]) dt.items.add(attachedPhotos[idx].file);
        slot.files = dt.files;
      } catch {
        // Older browsers without DataTransfer constructor
      }
    });
  };

  const renderPhotoPreviews = () => {
    if (photoCountEl) {
      photoCountEl.textContent = `${attachedPhotos.length} / ${MAX_PHOTOS} photos`;
      photoCountEl.classList.toggle("has-files", attachedPhotos.length > 0);
    }
    if (!photoGrid) return;
    if (!attachedPhotos.length) {
      photoGrid.hidden = true;
      photoGrid.innerHTML = "";
      syncPhotoSlots();
      return;
    }
    photoGrid.hidden = false;
    photoGrid.innerHTML = attachedPhotos
      .map(
        (item, idx) => `
      <div class="photo-thumb">
        <img src="${item.url}" alt="Attached vehicle photo ${idx + 1}" />
        <span class="photo-thumb__meta">${item.sizeLabel}</span>
        <button type="button" class="photo-thumb__rm" data-rm-photo="${idx}" aria-label="Remove photo ${idx + 1}">✕</button>
      </div>`
      )
      .join("");
    $$("[data-rm-photo]", photoGrid).forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const i = Number(btn.dataset.rmPhoto);
        const removed = attachedPhotos.splice(i, 1)[0];
        if (removed?.url) URL.revokeObjectURL(removed.url);
        if (photoHintEl) photoHintEl.textContent = "";
        renderPhotoPreviews();
      });
    });
    syncPhotoSlots();
  };

  const addPhotoFiles = async (fileList) => {
    if (!fileList || !fileList.length) return;
    if (photoHintEl) photoHintEl.textContent = "";
    const incoming = Array.from(fileList);
    let skippedNonImage = false;
    let hitMaxCount = false;

    for (const raw of incoming) {
      const isImg = raw.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(raw.name);
      if (!isImg) {
        skippedNonImage = true;
        continue;
      }
      if (attachedPhotos.length >= MAX_PHOTOS) {
        hitMaxCount = true;
        break;
      }
      const processed = await compressPhotoFile(raw);
      const currentTotal = attachedPhotos.reduce((acc, it) => acc + it.file.size, 0);
      if (currentTotal + processed.size > MAX_TOTAL_BYTES) {
        if (photoHintEl) photoHintEl.textContent = "Photos go over the 9 MB email limit. Try removing one photo.";
        break;
      }
      attachedPhotos.push({
        file: processed,
        url: URL.createObjectURL(processed),
        sizeLabel: formatSize(processed.size)
      });
    }

    if (skippedNonImage && photoHintEl && !photoHintEl.textContent) {
      photoHintEl.textContent = "Only image files (JPG, PNG, WebP, HEIC) can be attached.";
    } else if (hitMaxCount && photoHintEl && !photoHintEl.textContent) {
      photoHintEl.textContent = `Up to ${MAX_PHOTOS} photos can be attached per request.`;
    }
    if (photoPicker) photoPicker.value = "";
    renderPhotoPreviews();
  };

  photoDrop?.addEventListener("click", (e) => {
    if (e.target === photoPicker) return;
    photoPicker?.click();
  });
  photoDrop?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      photoPicker?.click();
    }
  });
  photoPicker?.addEventListener("change", (e) => addPhotoFiles(e.target.files));

  ["dragenter", "dragover"].forEach((evt) => {
    photoDrop?.addEventListener(evt, (e) => {
      e.preventDefault();
      photoDrop.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((evt) => {
    photoDrop?.addEventListener(evt, (e) => {
      e.preventDefault();
      photoDrop.classList.remove("is-dragover");
    });
  });
  photoDrop?.addEventListener("drop", (e) => {
    if (e.dataTransfer?.files?.length) addPhotoFiles(e.dataTransfer.files);
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    if (fd.get("bot-field") || fd.get("_honey")) return;

    const name = String(fd.get("name") || "").trim();
    const service = String(fd.get("service") || "Mobile Polishing").trim();
    const subject = `Mobile Polishing Quote: ${service} (${name})`;
    const isLiveHttp =
      location.protocol.startsWith("http") && !["localhost", "127.0.0.1"].includes(location.hostname);

    syncPhotoSlots();
    const fsSub = $("#fsSubject");
    const fsNext = $("#fsNext");
    if (fsSub) fsSub.value = subject;
    if (fsNext) fsNext.value = `${location.origin}${location.pathname}?sent=1#contact`;

    statusEl.classList.add("is-visible");

    // 1. Live hosted site: submit via native multipart/form-data to FormSubmit so real photo files attach to vladsch7@gmail.com!
    if (isLiveHttp && form.action && form.action.includes("formsubmit.co")) {
      statusEl.textContent = attachedPhotos.length
        ? `Uploading ${attachedPhotos.length} photo${attachedPhotos.length > 1 ? "s" : ""} & sending your quote request...`
        : "Sending your quote request...";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
      form.submit();
      return;
    }

    // 2. Local preview / fallback (mailto cannot attach binary files directly)
    const textEntries = [];
    for (const [k, v] of fd.entries()) {
      if (typeof v === "string" && v && !["form-name", "bot-field", "_honey", "_subject", "_template", "_captcha", "_next"].includes(k)) {
        textEntries.push(`${k.toUpperCase()}: ${v}`);
      }
    }
    if (attachedPhotos.length) {
      textEntries.push(`ATTACHED PHOTOS (${attachedPhotos.length}): ${attachedPhotos.map((p) => p.file.name).join(", ")}`);
    }
    const mailto = `mailto:${BRAND.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textEntries.join("\n"))}`;
    const photoNote = attachedPhotos.length
      ? ` (${attachedPhotos.length} photo${attachedPhotos.length > 1 ? "s" : ""} ready, attached automatically on the live site)`
      : "";
    statusEl.innerHTML = `Quote ready${photoNote}! <a href="${mailto}" style="color:var(--slate-soft);text-decoration:underline;font-weight:500">Send via Email (${BRAND.email})</a> or call/text <a href="${BRAND.phoneHref}" style="color:var(--slate-soft);text-decoration:underline">${BRAND.phoneDisplay}</a>.`;
  });

  // Progressive Scroll Reveal (instant ahead-of-viewport trigger so anchor jumps NEVER wait!)
  document.documentElement.classList.add("js-ready");
  const fadeEls = $$(".fade-up");
  const revealVisible = () => {
    const thresholdY = window.innerHeight + 260;
    fadeEls.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < thresholdY && r.bottom > -220) {
        el.classList.add("is-in");
      }
    });
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: "260px 0px 260px 0px" }
  );
  fadeEls.forEach((el) => io.observe(el));
  window.addEventListener("scroll", () => requestAnimationFrame(revealVisible), { passive: true });
  window.addEventListener("hashchange", () => requestAnimationFrame(revealVisible));
  revealVisible();

  // Whisper-Soft Micro Light Glint + Card Light-Sheen + Magnetic Pill Buttons
  const fine = window.matchMedia("(pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fine && !reduced) {
    const glint = $("#cursorGlint");
    let cx = -120, cy = -120, tx = -120, ty = -120;

    window.addEventListener(
      "mousemove",
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        glint?.classList.add("is-visible");
        const interactiveEl = e.target.closest?.('a, button, input, select, textarea, [role="button"], [role="slider"]');
        glint?.classList.toggle("is-warm", !!interactiveEl);
      },
      { passive: true }
    );
    document.addEventListener("mouseleave", () => glint?.classList.remove("is-visible"));

    const tick = () => {
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      if (glint) glint.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(tick);
    };
    tick();

    // Card Surface Specular Sheen (--mx, --my)
    const bindSheen = () => {
      $$("[data-sheen]").forEach((card) => {
        card.addEventListener(
          "mousemove",
          (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${e.clientX - r.left}px`);
            card.style.setProperty("--my", `${e.clientY - r.top}px`);
          },
          { passive: true }
        );
      });
    };
    bindSheen();

    // Magnetic Pull on Pill CTAs
    $$("[data-mag]").forEach((box) => {
      box.addEventListener("mousemove", (e) => {
        const r = box.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
        box.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      box.addEventListener("mouseleave", () => {
        box.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  const yEl = $("#yearSpan");
  if (yEl) yEl.textContent = String(new Date().getFullYear());
}

document.addEventListener("DOMContentLoaded", () => {
  setupHeroShowroom();
  setupHoodCompare();
  setupServices();
  setupConfigurator();
  scheduleOahuMap();
  setupSilkyMotionAndConcierge();
});
