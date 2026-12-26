// Interactive Welcome Profile & Live 3D Voxel House Customizer Modal for SudhanIsland.
// Zero GPU/CPU when closed, CSP-clean (styles in public/styles.css), instant live 3D house preview.

import * as THREE from "three";
import { buildCreationGroup } from "./voxel/vox.js";
import {
  HOUSE_LABELS,
  HOUSE_OPTIONS,
  buildDefaultHouseName,
  buildDefaultResidentProfile,
  buildResidentHouseBlueprint,
  normalizeHobbies,
  randomizeHouseConfig,
  sanitizeHouseConfig,
  sanitizeResidentDetails,
} from "./voxel/house_system.js";

function createPedestalShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0.0, "rgba(18, 32, 20, 0.34)");
  grad.addColorStop(0.55, "rgba(18, 32, 20, 0.14)");
  grad.addColorStop(1.0, "rgba(18, 32, 20, 0.0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createResidentHouseModal({
  dialogEl: providedDialogEl = null,
  onSave = null,
  onRequestMovePlot = null,
  onLocateMine = null,
  onVisibilityChange = null,
} = {}) {
  let dialogEl = providedDialogEl;
  if (!dialogEl && typeof document !== "undefined") {
    dialogEl = document.getElementById("resident-dialog");
    if (!dialogEl) {
      dialogEl = document.createElement("dialog");
      dialogEl.id = "resident-dialog";
      document.body.appendChild(dialogEl);
    }
  }

  dialogEl.classList.add("resident-dialog");
  dialogEl.setAttribute("closedby", "any");

  let profile = buildDefaultResidentProfile();
  let mode = "welcome"; // "welcome" | "customize"
  let activeTab = "details"; // "details" | "house"
  let houseNameTouched = false;
  let errorText = "";
  let isSaving = false;

  dialogEl.innerHTML = `
    <div class="rh-shell">
      <div class="rh-stage">
        <div class="rh-stage-badge">
          <span class="rh-stage-title">SudhanIsland</span>
          <span class="rh-stage-sub" id="rh-stage-sub">Your personal house preview</span>
        </div>
        <canvas class="rh-preview-canvas" aria-label="3D house preview"></canvas>
        <div class="rh-stage-hint">Drag to spin</div>
      </div>
      <div class="rh-panel">
        <div class="rh-header">
          <div class="rh-header-copy">
            <h2 class="rh-title" id="rh-title">Welcome to SudhanIsland</h2>
            <p class="rh-subtitle" id="rh-subtitle">Tell us about yourself and customize your own island home anytime.</p>
          </div>
          <button type="button" class="cb-close-btn" id="rh-close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="rh-tabs" role="tablist" aria-label="Resident and house sections">
          <button type="button" role="tab" class="rh-tab-btn is-active" data-rh-tab="details" aria-selected="true">My Details</button>
          <button type="button" role="tab" class="rh-tab-btn" data-rh-tab="house" aria-selected="false">My House</button>
        </div>
        <div class="rh-body" id="rh-body"></div>
        <p class="rh-error" id="rh-error" role="alert" hidden></p>
        <div class="rh-footer" id="rh-footer"></div>
      </div>
    </div>
  `;

  const stageEl = dialogEl.querySelector(".rh-stage");
  const canvasEl = dialogEl.querySelector(".rh-preview-canvas");
  const stageSubEl = dialogEl.querySelector("#rh-stage-sub");
  const titleEl = dialogEl.querySelector("#rh-title");
  const subtitleEl = dialogEl.querySelector("#rh-subtitle");
  const closeBtnEl = dialogEl.querySelector("#rh-close-btn");
  const tabBtns = Array.from(dialogEl.querySelectorAll("[data-rh-tab]"));
  const bodyEl = dialogEl.querySelector("#rh-body");
  const errorEl = dialogEl.querySelector("#rh-error");
  const footerEl = dialogEl.querySelector("#rh-footer");

  // Backdrop light-dismiss fallback (only when already registered so newcomers still see welcome until dismissed explicitly or completed)
  const onBackdropClick = (e) => {
    if (e.target === dialogEl && !isSaving) {
      close();
    }
  };
  dialogEl.addEventListener("click", onBackdropClick);

  // Stop typing in inputs from driving world WASD/Space/E controls
  const stopWorldKeys = (e) => {
    if (e.key !== "Escape") {
      e.stopPropagation();
    }
  };
  dialogEl.addEventListener("keydown", stopWorldKeys);
  dialogEl.addEventListener("keyup", stopWorldKeys);

  // ---------------- Dedicated Mini 3D House Preview Stage ----------------
  let renderer = null;
  let scene = null;
  let camera = null;
  let houseContainer = null;
  let currentHouseGroup = null;
  let shadowTex = null;
  let pedestalGeo = null;
  let pedestalMat = null;
  let shadowGeo = null;
  let shadowMat = null;
  let resizeObserver = null;

  let rafId = 0;
  let lastFrameMs = 0;
  let previewYaw = -0.42;
  let goalYaw = -0.42;
  let activeHobbyInputEl = null;
  let yawVel = 0;
  let isDragging = false;
  let dragPointerId = null;
  let dragStartX = 0;
  let elapsedSec = 0;
  let houseScalePop = 1;

  function ensurePreviewStage() {
    if (scene || !canvasEl) return;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

    const hemi = new THREE.HemisphereLight(0xf3f9ff, 0x86c864, 1.38);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4de, 2.05);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xd9eeff, 0.65);
    fillLight.position.set(-7, 5, 6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe5bd, 0.48);
    rimLight.position.set(-5, 7, -8);
    scene.add(rimLight);

    pedestalGeo = new THREE.CylinderGeometry(3.8, 4.1, 0.34, 40);
    pedestalMat = new THREE.MeshStandardMaterial({
      color: "#89cb67",
      roughness: 0.88,
      metalness: 0.02,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.175;
    scene.add(pedestal);

    shadowTex = createPedestalShadowTexture();
    shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.y = 0.008;
    scene.add(shadowDisc);

    houseContainer = new THREE.Group();
    scene.add(houseContainer);

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvasEl,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.setClearColor(0x000000, 0);
    } catch {
      renderer = null;
    }

    if (typeof ResizeObserver !== "undefined" && stageEl) {
      resizeObserver = new ResizeObserver(() => {
        if (dialogEl.open) syncCanvasSize();
      });
      resizeObserver.observe(stageEl);
    }
  }

  function rebuildPreviewHouse(pop = false) {
    ensurePreviewStage();
    if (!houseContainer) return;

    if (currentHouseGroup) {
      houseContainer.remove(currentHouseGroup);
      currentHouseGroup.userData?.dispose?.();
      currentHouseGroup = null;
    }

    const bp = buildResidentHouseBlueprint(
      profile.house,
      profile.details.name,
      profile.details,
      profile.revision || 1,
    );
    // Scale subtly by Cozy/Classic/Grand while fitting generously on the pedestal
    const sizeScale =
      profile.house.size === "small" ? 0.86 : profile.house.size === "large" ? 1.04 : 0.94;

    try {
      currentHouseGroup = buildCreationGroup(bp, {
        seed: 42,
        useWorldScale: false,
      });
      houseContainer.add(currentHouseGroup);
      houseScalePop = sizeScale * 0.9;
    } catch (err) {
      console.warn("House preview build failed:", err);
    }

    if (pop) {
      houseScalePop = sizeScale * 0.86;
    } else {
      houseScalePop = sizeScale;
    }
    if (stageSubEl) {
      const styleLabel = HOUSE_LABELS[profile.house.style] || "House";
      const sizeLabel = HOUSE_LABELS[profile.house.size] || "Classic";
      stageSubEl.textContent = `${profile.house.houseName || "Your Home"} · ${sizeLabel} ${styleLabel}`;
    }
  }

  function syncCanvasSize() {
    if (!renderer || !camera || !stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(120, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function renderPreviewFrame(nowMs) {
    rafId = 0;
    if (!dialogEl.open) return;

    const dt =
      lastFrameMs > 0 ? Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) * 0.001)) : 0.016;
    lastFrameMs = nowMs;
    elapsedSec += dt;

    if (!isDragging) {
      if (Math.abs(yawVel) > 0.002) {
        goalYaw += yawVel * dt;
        yawVel *= Math.exp(-dt * 6);
      } else {
        yawVel = 0;
        goalYaw += dt * 0.22;
      }
      previewYaw += (goalYaw - previewYaw) * (1 - Math.exp(-dt * 10));
    }

    if (houseContainer) {
      const targetScale =
        profile.house.size === "small" ? 0.86 : profile.house.size === "large" ? 1.04 : 0.94;
      houseScalePop += (targetScale - houseScalePop) * (1 - Math.exp(-dt * 12));
      houseContainer.rotation.y = previewYaw;
      houseContainer.scale.setScalar(houseScalePop);
      currentHouseGroup?.userData?.animate?.(elapsedSec);
    }

    if (renderer && scene && camera) {
      const isWideShort = (camera.aspect || 1) > 1.35;
      const aspectScale = isWideShort ? 1.24 : Math.max(1, 0.72 / Math.max(0.45, camera.aspect || 1));
      camera.position.set(0, (isWideShort ? 6.8 : 6.2) * Math.min(1.22, aspectScale), 13.8 * aspectScale);
      camera.lookAt(0, isWideShort ? 2.55 : 2.25, 0);
      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(renderPreviewFrame);
  }

  function startPreviewLoop() {
    if (!dialogEl.open || rafId) return;
    ensurePreviewStage();
    syncCanvasSize();
    lastFrameMs = 0;
    rafId = requestAnimationFrame(renderPreviewFrame);
  }

  function stopPreviewLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameMs = 0;
  }

  stageEl.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    yawVel = 0;
    try {
      stageEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture edge errors
    }
  });

  stageEl.addEventListener("pointermove", (e) => {
    if (!isDragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - dragStartX;
    dragStartX = e.clientX;
    const dYaw = dx * 0.013;
    previewYaw += dYaw;
    goalYaw = previewYaw;
    yawVel = dYaw * 20;
  });

  const endDrag = (e) => {
    if (!isDragging || (dragPointerId !== null && e.pointerId !== dragPointerId)) return;
    isDragging = false;
    dragPointerId = null;
  };
  stageEl.addEventListener("pointerup", endDrag);
  stageEl.addEventListener("pointercancel", endDrag);

  // ---------------- Form & Controls Rendering ----------------

  function setError(msg) {
    errorText = msg || "";
    if (!errorText) {
      errorEl.hidden = true;
      errorEl.textContent = "";
    } else {
      errorEl.textContent = errorText;
      errorEl.hidden = false;
    }
  }

  function createSwatchRow(colors, currentHex, onSelect) {
    const wrap = document.createElement("div");
    wrap.className = "cb-swatches";
    const norm = String(currentHex || "").toLowerCase();
    colors.forEach((hex, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = hex.toLowerCase() === norm;
      btn.className = "cb-swatch" + (active ? " is-active" : "");
      btn.style.backgroundColor = hex;
      btn.setAttribute("aria-label", `Color ${idx + 1}`);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.addEventListener("click", () => onSelect(hex));
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function createField(labelText, controlEl, hint = "") {
    const wrap = document.createElement("div");
    wrap.className = "rh-field";
    const label = document.createElement("label");
    label.className = "rh-label";
    label.textContent = labelText;
    if (hint) {
      const span = document.createElement("span");
      span.className = "rh-label-hint";
      span.textContent = hint;
      label.appendChild(span);
    }
    wrap.appendChild(label);
    wrap.appendChild(controlEl);
    return wrap;
  }

  function renderHeaderAndTabs() {
    if (mode === "welcome") {
      titleEl.textContent = "Welcome to SudhanIsland";
      subtitleEl.textContent =
        "Enter your details and we'll arrange your own customizable house right on the island.";
    } else {
      const displayName = profile.details.name || "Resident";
      titleEl.textContent = `${displayName}'s Profile & Home`;
      subtitleEl.textContent = "Update your details or customize your house anytime.";
    }

    tabBtns.forEach((btn) => {
      const id = btn.getAttribute("data-rh-tab");
      const active = id === activeTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function renderDetailsTab() {
    const d = profile.details;

    // Name input
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "rh-input";
    nameInput.placeholder = "Enter your full name";
    nameInput.maxLength = 28;
    nameInput.value = d.name;
    nameInput.required = true;
    nameInput.addEventListener("input", () => {
      profile.details.name = nameInput.value;
      if (!houseNameTouched) {
        profile.house.houseName = buildDefaultHouseName(nameInput.value);
        if (stageSubEl) {
          const styleLabel = HOUSE_LABELS[profile.house.style] || "House";
          const sizeLabel = HOUSE_LABELS[profile.house.size] || "Classic";
          stageSubEl.textContent = `${profile.house.houseName} · ${sizeLabel} ${styleLabel}`;
        }
      }
      if (errorText) setError("");
    });
    bodyEl.appendChild(createField("Your Name *", nameInput));

    // Role / Profession input + quick chips
    const roleWrap = document.createElement("div");
    roleWrap.className = "rh-stack";
    const roleInput = document.createElement("input");
    roleInput.type = "text";
    roleInput.className = "rh-input";
    roleInput.placeholder = "e.g. Architect, Developer, Student";
    roleInput.maxLength = 32;
    roleInput.value = d.role;
    roleInput.addEventListener("input", () => {
      profile.details.role = roleInput.value;
    });
    roleWrap.appendChild(roleInput);

    const roleChips = document.createElement("div");
    roleChips.className = "cb-chips";
    for (const r of HOUSE_OPTIONS.roles) {
      const btn = document.createElement("button");
      btn.type = "button";
      const act = r.toLowerCase() === (d.role || "").trim().toLowerCase();
      btn.className = "cb-chip" + (act ? " is-active" : "");
      btn.textContent = r;
      btn.addEventListener("click", () => {
        profile.details.role = r;
        renderBody();
      });
      roleChips.appendChild(btn);
    }
    roleWrap.appendChild(roleChips);
    bodyEl.appendChild(createField("Role / Profession", roleWrap));

    // Hometown + Email side-by-side grid
    const twoCol = document.createElement("div");
    twoCol.className = "rh-grid-2";
    const cityInput = document.createElement("input");
    cityInput.type = "text";
    cityInput.className = "rh-input";
    cityInput.placeholder = "Your city / town";
    cityInput.maxLength = 40;
    cityInput.value = d.city;
    cityInput.addEventListener("input", () => {
      profile.details.city = cityInput.value;
    });
    twoCol.appendChild(createField("Hometown / City", cityInput));

    const contactInput = document.createElement("input");
    contactInput.type = "text";
    contactInput.className = "rh-input";
    contactInput.placeholder = "Email or handle";
    contactInput.maxLength = 64;
    contactInput.value = d.contact || "";
    contactInput.addEventListener("input", () => {
      profile.details.contact = contactInput.value;
    });
    twoCol.appendChild(createField("Email / Contact", contactInput, "private"));
    bodyEl.appendChild(twoCol);

    // Favorite color
    bodyEl.appendChild(
      createField(
        "Favorite Color",
        createSwatchRow(HOUSE_OPTIONS.favoriteColors, d.favoriteColor, (hex) => {
          profile.details.favoriteColor = hex;
          if (mode === "welcome") {
            profile.house.doorColor = hex;
            rebuildPreviewHouse(false);
          }
          renderBody();
        }),
      ),
    );

    // Hobbies chips + custom input
    const hobbyWrap = document.createElement("div");
    hobbyWrap.className = "rh-stack";
    const hobbyChips = document.createElement("div");
    hobbyChips.className = "cb-chips";
    const currentSet = new Set((d.hobbies || []).map((x) => x.toLowerCase()));
    for (const hb of HOUSE_OPTIONS.hobbies) {
      const btn = document.createElement("button");
      btn.type = "button";
      const act = currentSet.has(hb.toLowerCase());
      btn.className = "cb-chip" + (act ? " is-active" : "");
      btn.setAttribute("aria-pressed", act ? "true" : "false");
      btn.textContent = hb;
      btn.addEventListener("click", () => {
        const list = [...(profile.details.hobbies || [])];
        const idx = list.findIndex((x) => x.toLowerCase() === hb.toLowerCase());
        if (idx >= 0) {
          list.splice(idx, 1);
        } else if (list.length < 8) {
          list.push(hb);
        }
        profile.details.hobbies = list;
        renderBody();
      });
      hobbyChips.appendChild(btn);
    }
    hobbyWrap.appendChild(hobbyChips);

    const hobbyInput = document.createElement("input");
    hobbyInput.type = "text";
    hobbyInput.className = "rh-input";
    hobbyInput.placeholder = "Add custom interests (comma-separated)";
    hobbyInput.value = (d.hobbies || []).join(", ");
    activeHobbyInputEl = hobbyInput;
    hobbyInput.addEventListener("input", () => {
      profile.details.hobbies = normalizeHobbies(hobbyInput.value);
    });
    hobbyInput.addEventListener("change", () => {
      profile.details.hobbies = normalizeHobbies(hobbyInput.value);
      renderBody();
    });
    hobbyWrap.appendChild(hobbyInput);
    bodyEl.appendChild(createField("Interests / Hobbies", hobbyWrap));

    // Bio
    const bioInput = document.createElement("textarea");
    bioInput.className = "rh-textarea";
    bioInput.rows = 2;
    bioInput.maxLength = 180;
    bioInput.placeholder = "A short intro about yourself…";
    bioInput.value = d.bio;
    bioInput.addEventListener("input", () => {
      profile.details.bio = bioInput.value;
    });
    bodyEl.appendChild(createField("About You", bioInput));
  }

  function createHouseChipCard(label, values, current, onSelect) {
    const card = document.createElement("div");
    card.className = "cb-group-card";
    const title = document.createElement("div");
    title.className = "rh-card-label";
    title.textContent = label;
    card.appendChild(title);
    const chips = document.createElement("div");
    chips.className = "cb-chips";
    for (const v of values) {
      const btn = document.createElement("button");
      btn.type = "button";
      const act = v === current;
      btn.className = "cb-chip" + (act ? " is-active" : "");
      btn.setAttribute("aria-pressed", act ? "true" : "false");
      btn.textContent = HOUSE_LABELS[v] || v;
      btn.addEventListener("click", () => onSelect(v));
      chips.appendChild(btn);
    }
    card.appendChild(chips);
    return card;
  }

  function renderHouseTab() {
    const h = profile.house;

    const hNameInput = document.createElement("input");
    hNameInput.type = "text";
    hNameInput.className = "rh-input";
    hNameInput.maxLength = 36;
    hNameInput.placeholder = buildDefaultHouseName(profile.details.name);
    hNameInput.value = h.houseName;
    hNameInput.addEventListener("input", () => {
      houseNameTouched = true;
      profile.house.houseName = hNameInput.value;
      if (stageSubEl) {
        const styleLabel = HOUSE_LABELS[profile.house.style] || "House";
        const sizeLabel = HOUSE_LABELS[profile.house.size] || "Classic";
        stageSubEl.textContent = `${hNameInput.value || "Your Home"} · ${sizeLabel} ${styleLabel}`;
      }
    });
    bodyEl.appendChild(createField("House Name", hNameInput));

    const updateHouse = (patch, pop = true) => {
      profile.house = sanitizeHouseConfig(
        { ...profile.house, ...patch },
        profile.details.name,
        profile.details.favoriteColor,
      );
      rebuildPreviewHouse(pop);
      renderBody();
    };

    bodyEl.appendChild(
      createHouseChipCard("Architecture Style", HOUSE_OPTIONS.styles, h.style, (style) =>
        updateHouse({ style }, true),
      ),
    );
    bodyEl.appendChild(
      createHouseChipCard("House Size", HOUSE_OPTIONS.sizes, h.size, (size) =>
        updateHouse({ size }, true),
      ),
    );
    bodyEl.appendChild(
      createHouseChipCard("Roof Shape", HOUSE_OPTIONS.roofStyles, h.roofStyle, (roofStyle) =>
        updateHouse({ roofStyle }, true),
      ),
    );
    bodyEl.appendChild(
      createHouseChipCard("Windows", HOUSE_OPTIONS.windowStyles, h.windowStyle, (windowStyle) =>
        updateHouse({ windowStyle }, false),
      ),
    );

    // Color Palette card
    const colorCard = document.createElement("div");
    colorCard.className = "cb-group-card";
    const addColorRow = (lbl, palette, val, key) => {
      const row = document.createElement("div");
      row.className = "rh-color-row";
      const t = document.createElement("span");
      t.className = "rh-color-name";
      t.textContent = lbl;
      row.appendChild(t);
      row.appendChild(createSwatchRow(palette, val, (hex) => updateHouse({ [key]: hex }, false)));
      colorCard.appendChild(row);
    };
    addColorRow("Walls", HOUSE_OPTIONS.wallColors, h.wallColor, "wallColor");
    addColorRow("Roof", HOUSE_OPTIONS.roofColors, h.roofColor, "roofColor");
    addColorRow("Door", HOUSE_OPTIONS.doorColors, h.doorColor, "doorColor");
    addColorRow("Trim", HOUSE_OPTIONS.trimColors, h.trimColor, "trimColor");
    bodyEl.appendChild(colorCard);

    // Extras multi-select card
    const extrasCard = document.createElement("div");
    extrasCard.className = "cb-group-card";
    const eTitle = document.createElement("div");
    eTitle.className = "rh-card-label";
    eTitle.textContent = "Yard & Extras";
    extrasCard.appendChild(eTitle);
    const eChips = document.createElement("div");
    eChips.className = "cb-chips";
    for (const ex of HOUSE_OPTIONS.extras) {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = h.extras.includes(ex);
      btn.className = "cb-chip" + (active ? " is-active" : "");
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.textContent = HOUSE_LABELS[ex] || ex;
      btn.addEventListener("click", () => {
        const next = active ? h.extras.filter((i) => i !== ex) : [...h.extras, ex];
        updateHouse({ extras: next }, true);
      });
      eChips.appendChild(btn);
    }
    extrasCard.appendChild(eChips);
    bodyEl.appendChild(extrasCard);
  }

  function renderBody() {
    activeHobbyInputEl = null;
    bodyEl.innerHTML = "";
    if (activeTab === "details") {
      renderDetailsTab();
    } else {
      renderHouseTab();
    }
  }

  function renderFooter() {
    footerEl.innerHTML = "";

    if (activeTab === "house") {
      const randBtn = document.createElement("button");
      randBtn.type = "button";
      randBtn.className = "cb-btn cb-btn-secondary";
      randBtn.textContent = "Randomize";
      randBtn.disabled = isSaving;
      randBtn.addEventListener("click", () => {
        profile.house = randomizeHouseConfig(profile.details.name, profile.house.houseName);
        rebuildPreviewHouse(true);
        renderBody();
      });
      footerEl.appendChild(randBtn);
    }

    if (profile.houseId && typeof onLocateMine === "function") {
      const locBtn = document.createElement("button");
      locBtn.type = "button";
      locBtn.className = "cb-btn cb-btn-secondary";
      locBtn.textContent = "Locate";
      locBtn.disabled = isSaving;
      locBtn.addEventListener("click", () => {
        close();
        onLocateMine(profile.houseId);
      });
      footerEl.appendChild(locBtn);
    }

    if (profile.houseId && typeof onRequestMovePlot === "function") {
      const moveBtn = document.createElement("button");
      moveBtn.type = "button";
      moveBtn.className = "cb-btn cb-btn-secondary";
      moveBtn.textContent = "Move Plot";
      moveBtn.disabled = isSaving;
      moveBtn.addEventListener("click", () => {
        close();
        onRequestMovePlot({
          size: profile.house.size,
          houseName: profile.house.houseName,
        });
      });
      footerEl.appendChild(moveBtn);
    }

    if (mode === "welcome" && activeTab === "details") {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "cb-btn cb-btn-secondary";
      nextBtn.textContent = "Customize House →";
      nextBtn.disabled = isSaving;
      nextBtn.addEventListener("click", () => {
        if (!profile.details.name.trim()) {
          setError("Please enter your name first.");
          return;
        }
        if (activeHobbyInputEl) {
          profile.details.hobbies = normalizeHobbies(activeHobbyInputEl.value);
        }
        setError("");
        activeTab = "house";
        bodyEl.scrollTop = 0;
        renderHeaderAndTabs();
        renderBody();
        renderFooter();
      });
      footerEl.appendChild(nextBtn);
    }

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "cb-btn cb-btn-primary";
    saveBtn.disabled = isSaving;
    saveBtn.textContent = isSaving
      ? "Arranging…"
      : mode === "welcome"
        ? "Enter & Arrange House"
        : "Save & Update House";
    saveBtn.addEventListener("click", () => {
      void commitSave();
    });
    footerEl.appendChild(saveBtn);
  }

  async function commitSave() {
    if (activeHobbyInputEl) {
      profile.details.hobbies = normalizeHobbies(activeHobbyInputEl.value);
    }
    const cleanDetails = sanitizeResidentDetails(profile.details);
    if (!cleanDetails.name) {
      activeTab = "details";
      renderHeaderAndTabs();
      renderBody();
      renderFooter();
      setError("Please enter your name so we can arrange your house.");
      return;
    }
    const cleanHouse = sanitizeHouseConfig(
      profile.house,
      cleanDetails.name,
      cleanDetails.favoriteColor,
    );
    profile.details = cleanDetails;
    profile.house = cleanHouse;

    setError("");
    isSaving = true;
    renderFooter();
    try {
      const result = await onSave?.({
        residentId: profile.residentId,
        details: cleanDetails,
        house: cleanHouse,
      });
      if (result && result.ok === false) {
        setError(result.error || "Could not save your house right now.");
        return;
      }
      close();
    } catch (err) {
      setError(err?.message || "Could not save your house right now.");
    } finally {
      isSaving = false;
      if (dialogEl.open) renderFooter();
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-rh-tab");
      if (!next || next === activeTab) return;
      if (activeHobbyInputEl) {
        profile.details.hobbies = normalizeHobbies(activeHobbyInputEl.value);
      }
      activeTab = next;
      bodyEl.scrollTop = 0;
      setError("");
      renderHeaderAndTabs();
      renderBody();
      renderFooter();
    });
  });

  closeBtnEl.addEventListener("click", () => {
    if (!isSaving) close();
  });

  dialogEl.addEventListener("close", () => {
    stopPreviewLoop();
    onVisibilityChange?.(false);
  });

  function open({
    mode: nextMode = "customize",
    tab = null,
    initialProfile = null,
  } = {}) {
    mode = nextMode === "welcome" ? "welcome" : "customize";
    if (initialProfile && typeof initialProfile === "object") {
      const det = sanitizeResidentDetails(initialProfile.details);
      const hs = sanitizeHouseConfig(initialProfile.house, det.name, det.favoriteColor);
      profile = {
        residentId: initialProfile.residentId || "",
        details: det,
        house: hs,
        houseId: initialProfile.houseId || null,
        x: typeof initialProfile.x === "number" ? initialProfile.x : null,
        z: typeof initialProfile.z === "number" ? initialProfile.z : null,
        revision: Number(initialProfile.revision) || 1,
        joinedAt: initialProfile.joinedAt || null,
        updatedAt: initialProfile.updatedAt || null,
      };
      houseNameTouched = Boolean(
        initialProfile.house?.houseName &&
          initialProfile.house.houseName !== buildDefaultHouseName(det.name),
      );
    } else {
      profile = buildDefaultResidentProfile();
      houseNameTouched = false;
    }

    activeTab = tab || (mode === "welcome" ? "details" : "house");
    bodyEl.scrollTop = 0;
    setError("");
    ensurePreviewStage();
    rebuildPreviewHouse(false);
    renderHeaderAndTabs();
    renderBody();
    renderFooter();

    if (!dialogEl.open) {
      if (typeof dialogEl.showModal === "function") {
        dialogEl.showModal();
      } else {
        dialogEl.setAttribute("open", "");
      }
      onVisibilityChange?.(true);
    }
    startPreviewLoop();
    // Ensure cold-load layout completes before initial 3D frame draw
    requestAnimationFrame(() => {
      if (!dialogEl.open) return;
      syncCanvasSize();
      if (renderer && scene && camera) {
        renderer.render(scene, camera);
      }
    });
  }

  function close() {
    stopPreviewLoop();
    if (dialogEl.open) {
      if (typeof dialogEl.close === "function") {
        dialogEl.close();
      } else {
        dialogEl.removeAttribute("open");
      }
    }
    onVisibilityChange?.(false);
  }

  function isOpen() {
    return Boolean(dialogEl.open);
  }

  function dispose() {
    stopPreviewLoop();
    dialogEl.removeEventListener("click", onBackdropClick);
    dialogEl.removeEventListener("keydown", stopWorldKeys);
    dialogEl.removeEventListener("keyup", stopWorldKeys);
    resizeObserver?.disconnect();
    if (currentHouseGroup) {
      currentHouseGroup.userData?.dispose?.();
      currentHouseGroup = null;
    }
    pedestalGeo?.dispose();
    pedestalMat?.dispose();
    shadowGeo?.dispose();
    shadowMat?.dispose();
    shadowTex?.dispose();
    renderer?.dispose();
    renderer = null;
    scene = null;
    camera = null;
  }

  return {
    dialogEl,
    open,
    close,
    isOpen,
    dispose,
  };
}
