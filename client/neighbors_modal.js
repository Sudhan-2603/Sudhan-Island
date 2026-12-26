// Neighbors & Island Houses Directory Modal for SudhanIsland.
// Lets visitors browse, search, inspect, and fly directly to other residents' customizable houses and island homes.

import { HOUSE_LABELS } from "./voxel/house_system.js";

const ISLAND_HOME_RE =
  /\b(house|home|cottage|villa|cabin|manor|mansion|bungalow|chalet|townhouse|residence|farmhouse|estate|chateau|palace|lodge)\b/i;

function getContrastInk(hex = "") {
  const clean = String(hex || "").trim();
  if (!/^#[0-9a-f]{6}$/i.test(clean)) return "#ffffff";
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68 ? "#161b18" : "#ffffff";
}

function getInitials(name = "") {
  const clean = String(name || "").trim();
  if (!clean) return "H";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function createNeighborsModal({
  dialogEl: providedDialogEl = null,
  onVisitHouse = null,
  onCustomizeMine = null,
  onRefresh = null,
  onVisibilityChange = null,
} = {}) {
  let dialogEl = providedDialogEl;
  if (!dialogEl && typeof document !== "undefined") {
    dialogEl = document.getElementById("neighbors-dialog");
    if (!dialogEl) {
      dialogEl = document.createElement("dialog");
      dialogEl.id = "neighbors-dialog";
      document.body.appendChild(dialogEl);
    }
  }

  dialogEl.classList.add("neighbors-dialog");
  dialogEl.setAttribute("closedby", "any");

  let activeTab = "residents"; // "residents" | "island"
  let searchQuery = "";
  let residents = [];
  let islandHomes = [];

  dialogEl.innerHTML = `
    <div class="nb-shell">
      <div class="nb-header">
        <div>
          <h2 class="nb-title">SudhanIsland Houses</h2>
          <p class="nb-subtitle" id="nb-subtitle">Browse and visit neighbors' customizable homes across the island.</p>
        </div>
        <button type="button" class="cb-close-btn" id="nb-close-btn" aria-label="Close">&times;</button>
      </div>
      <div class="nb-controls">
        <input
          type="search"
          id="nb-search"
          class="nb-search"
          placeholder="Search by name, house, city, role, or hobby…"
          aria-label="Search houses"
          autocomplete="off"
        />
        <div class="nb-tabs" role="tablist" aria-label="House directories">
          <button type="button" role="tab" class="nb-tab-btn is-active" data-nb-tab="residents" aria-selected="true">Residents</button>
          <button type="button" role="tab" class="nb-tab-btn" data-nb-tab="island" aria-selected="false">Island Homes</button>
        </div>
      </div>
      <div class="nb-list" id="nb-list"></div>
    </div>
  `;

  const closeBtnEl = dialogEl.querySelector("#nb-close-btn");
  const searchEl = dialogEl.querySelector("#nb-search");
  const tabBtns = Array.from(dialogEl.querySelectorAll("[data-nb-tab]"));
  const listEl = dialogEl.querySelector("#nb-list");
  const subtitleEl = dialogEl.querySelector("#nb-subtitle");

  const onBackdropClick = (e) => {
    if (e.target === dialogEl) close();
  };
  dialogEl.addEventListener("click", onBackdropClick);

  const stopWorldKeys = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    e.stopPropagation();
  };
  const stopWorldKeyUp = (e) => {
    if (e.key !== "Escape") e.stopPropagation();
  };
  dialogEl.addEventListener("keydown", stopWorldKeys);
  dialogEl.addEventListener("keyup", stopWorldKeyUp);

  function updateTabLabels() {
    tabBtns.forEach((btn) => {
      const id = btn.getAttribute("data-nb-tab");
      const active = id === activeTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      if (id === "residents") {
        btn.textContent = `Residents (${residents.length})`;
      } else {
        btn.textContent = `Island Homes (${islandHomes.length})`;
      }
    });
    if (subtitleEl) {
      subtitleEl.textContent =
        activeTab === "residents"
          ? `${residents.length} ${residents.length === 1 ? "resident house" : "resident houses"} arranged by visitors on SudhanIsland.`
          : `${islandHomes.length} residential cottages, villas, and homes built across SudhanIsland.`;
    }
  }

  function renderResidentCard(r) {
    const card = document.createElement("article");
    card.className = "nb-card";

    const swatch = document.createElement("div");
    swatch.className = "nb-swatch";
    const bgCol = r.doorColor || r.favoriteColor || "#4c82d4";
    swatch.style.backgroundColor = bgCol;
    swatch.style.color = getContrastInk(bgCol);
    swatch.textContent = getInitials(r.ownerName || r.houseName);
    card.appendChild(swatch);

    const body = document.createElement("div");
    body.className = "nb-card-body";

    const top = document.createElement("div");
    top.className = "nb-card-top";
    const title = document.createElement("span");
    title.className = "nb-card-title";
    title.textContent = r.houseName || `${r.ownerName}'s House`;
    top.appendChild(title);

    if (r.isMine) {
      const you = document.createElement("span");
      you.className = "nb-pill nb-pill-you";
      you.textContent = "You";
      top.appendChild(you);
    }

    const stylePill = document.createElement("span");
    stylePill.className = "nb-pill";
    const sizeLabel = HOUSE_LABELS[r.houseSize] || "Classic";
    const styleLabel = HOUSE_LABELS[r.houseStyle] || "House";
    stylePill.textContent = `${sizeLabel} ${styleLabel}`;
    top.appendChild(stylePill);
    body.appendChild(top);

    const metaBits = [r.ownerName];
    if (r.role) metaBits.push(r.role);
    if (r.city) metaBits.push(r.city);
    const meta = document.createElement("div");
    meta.className = "nb-meta";
    meta.textContent = metaBits.filter(Boolean).join(" · ");
    body.appendChild(meta);

    if (r.bio) {
      const bio = document.createElement("div");
      bio.className = "nb-bio";
      bio.textContent = r.bio;
      body.appendChild(bio);
    }

    if (Array.isArray(r.hobbies) && r.hobbies.length > 0) {
      const tags = document.createElement("div");
      tags.className = "nb-tags";
      for (const hb of r.hobbies.slice(0, 5)) {
        const tag = document.createElement("span");
        tag.className = "nb-tag";
        tag.textContent = hb;
        tags.appendChild(tag);
      }
      body.appendChild(tags);
    }
    card.appendChild(body);

    const actions = document.createElement("div");
    actions.className = "nb-actions";
    const visitBtn = document.createElement("button");
    visitBtn.type = "button";
    visitBtn.className = "nb-action-btn nb-action-primary";
    visitBtn.textContent = "Visit";
    visitBtn.addEventListener("click", () => {
      close();
      onVisitHouse?.({
        id: r.houseId,
        name: r.houseName,
        summary: metaBits.filter(Boolean).join(" · "),
        bio: r.bio || "",
        isResidentHouse: true,
      });
    });
    actions.appendChild(visitBtn);

    if (r.isMine && typeof onCustomizeMine === "function") {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "nb-action-btn";
      editBtn.textContent = "Customize";
      editBtn.addEventListener("click", () => {
        close();
        onCustomizeMine();
      });
      actions.appendChild(editBtn);
    }
    card.appendChild(actions);

    return card;
  }

  function renderIslandHomeCard(c) {
    const card = document.createElement("article");
    card.className = "nb-card";

    const swatch = document.createElement("div");
    swatch.className = "nb-swatch";
    const paletteVals = Object.values(c.blueprint?.palette || {});
    const bgCol =
      (typeof paletteVals[1] === "string" && /^#/.test(paletteVals[1]) && paletteVals[1]) ||
      "#2c7a4b";
    swatch.style.backgroundColor = bgCol;
    swatch.style.color = getContrastInk(bgCol);
    swatch.textContent = getInitials(c.name);
    card.appendChild(swatch);

    const body = document.createElement("div");
    body.className = "nb-card-body";

    const top = document.createElement("div");
    top.className = "nb-card-top";
    const title = document.createElement("span");
    title.className = "nb-card-title";
    title.textContent = c.name;
    top.appendChild(title);

    const scalePill = document.createElement("span");
    scalePill.className = "nb-pill";
    scalePill.textContent = HOUSE_LABELS[c.scaleClass] || c.scaleClass || "Home";
    top.appendChild(scalePill);
    body.appendChild(top);

    const desc = document.createElement("div");
    desc.className = "nb-bio";
    desc.textContent = c.description || c.behavior?.statusLine || "A neighborhood home on SudhanIsland.";
    body.appendChild(desc);

    const coords = document.createElement("div");
    coords.className = "nb-meta";
    coords.textContent = `Plot (${Math.round(c.x || 0)}, ${Math.round(c.z || 0)})`;
    body.appendChild(coords);

    card.appendChild(body);

    const actions = document.createElement("div");
    actions.className = "nb-actions";
    const visitBtn = document.createElement("button");
    visitBtn.type = "button";
    visitBtn.className = "nb-action-btn nb-action-primary";
    visitBtn.textContent = "Visit";
    visitBtn.addEventListener("click", () => {
      close();
      onVisitHouse?.({
        id: c.id,
        name: c.name,
        summary: c.description || c.behavior?.statusLine || "",
        bio: "",
        isResidentHouse: false,
      });
    });
    actions.appendChild(visitBtn);
    card.appendChild(actions);

    return card;
  }

  function renderList() {
    updateTabLabels();
    listEl.innerHTML = "";
    const q = searchQuery.trim().toLowerCase();

    if (activeTab === "residents") {
      const filtered = residents.filter((r) => {
        if (!q) return true;
        const hay = [r.houseName, r.ownerName, r.role, r.city, r.bio, r.houseStyle, ...(r.hobbies || [])]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "nb-empty";
        empty.textContent = q
          ? `No resident houses match "${searchQuery}".`
          : "No resident houses arranged yet. Click My Home to be the first neighbor on SudhanIsland!";
        listEl.appendChild(empty);
        return;
      }
      for (const r of filtered) {
        listEl.appendChild(renderResidentCard(r));
      }
      return;
    }

    const filtered = islandHomes.filter((c) => {
      if (!q) return true;
      const hay = [c.name, c.description, c.behavior?.statusLine, c.scaleClass].join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "nb-empty";
      empty.textContent = q
        ? `No island homes match "${searchQuery}".`
        : "No neighborhood homes found.";
      listEl.appendChild(empty);
      return;
    }
    for (const c of filtered) {
      listEl.appendChild(renderIslandHomeCard(c));
    }
  }

  function setData({ residents: nextResidents, worldCreations } = {}) {
    if (Array.isArray(nextResidents)) {
      residents = nextResidents;
    }
    if (Array.isArray(worldCreations)) {
      islandHomes = worldCreations
        .filter(
          (c) =>
            c &&
            !c.isResidentHouse &&
            c.category === "building" &&
            ISLAND_HOME_RE.test(`${c.name || ""} ${c.description || ""}`),
        )
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    }
    if (dialogEl.open) {
      renderList();
    }
  }

  searchEl.addEventListener("input", () => {
    searchQuery = searchEl.value || "";
    renderList();
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-nb-tab");
      if (!next || next === activeTab) return;
      activeTab = next;
      listEl.scrollTop = 0;
      renderList();
    });
  });

  closeBtnEl.addEventListener("click", () => close());
  dialogEl.addEventListener("close", () => onVisibilityChange?.(false));

  function open({ tab = "residents" } = {}) {
    activeTab = tab === "island" ? "island" : "residents";
    searchQuery = "";
    searchEl.value = "";
    renderList();
    if (!dialogEl.open) {
      if (typeof dialogEl.showModal === "function") dialogEl.showModal();
      else dialogEl.setAttribute("open", "");
      onVisibilityChange?.(true);
    }
    void onRefresh?.();
  }

  function close() {
    if (dialogEl.open) {
      if (typeof dialogEl.close === "function") dialogEl.close();
      else dialogEl.removeAttribute("open");
    }
    onVisibilityChange?.(false);
  }

  function isOpen() {
    return Boolean(dialogEl.open);
  }

  function dispose() {
    dialogEl.removeEventListener("click", onBackdropClick);
    dialogEl.removeEventListener("keydown", stopWorldKeys);
    dialogEl.removeEventListener("keyup", stopWorldKeyUp);
  }

  return {
    dialogEl,
    open,
    close,
    isOpen,
    setData,
    dispose,
  };
}
