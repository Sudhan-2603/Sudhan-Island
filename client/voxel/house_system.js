// Shared Resident Profile & Customizable 3D Voxel House Blueprint System for SudhanIsland.
// Pure ESM with zero Three.js/DOM requirement so both server (WorldStore) and browser preview share one source of truth.

export const RESIDENT_STORAGE_KEY = "sudhanisland_resident_v1";

export const HOUSE_OPTIONS = Object.freeze({
  styles: Object.freeze(["cottage", "modern", "townhouse", "cabin", "mediterranean", "tower"]),
  sizes: Object.freeze(["small", "medium", "large"]),
  roofStyles: Object.freeze(["gable", "pyramid", "flat", "aframe"]),
  windowStyles: Object.freeze(["classic", "tall", "arch", "panoramic"]),
  extras: Object.freeze([
    "chimney",
    "garden",
    "porch",
    "fence",
    "balcony",
    "lamp",
    "tree",
    "mailbox",
    "pool",
    "flag",
  ]),
  roles: Object.freeze([
    "Explorer",
    "Architect",
    "Developer",
    "Designer",
    "Artist",
    "Student",
    "Musician",
    "Gardener",
    "Chef",
    "Scientist",
  ]),
  hobbies: Object.freeze([
    "Building",
    "Coding",
    "Music",
    "Art",
    "Nature",
    "Gaming",
    "Travel",
    "Cooking",
    "Photography",
    "Sports",
  ]),
  wallColors: Object.freeze([
    "#faf3e3", // sunlit cream
    "#f2eadb", // warm plaster
    "#f6dcc8", // peach stucco
    "#d8e7f2", // sky blue
    "#dcead4", // sage mist
    "#f5e4aa", // butter yellow
    "#ecc9d2", // blush rose
    "#d6d3cb", // cool limestone
    "#c9935b", // cedar timber
    "#b87255", // warm terracotta brick
  ]),
  roofColors: Object.freeze([
    "#c86d49", // terracotta tile
    "#a8342b", // ruby shingle
    "#434854", // charcoal slate
    "#2f5696", // cobalt slate
    "#2d7d74", // seafoam copper
    "#58ad52", // meadow moss
    "#7a56b8", // royal plum
    "#8f5e36", // cedar shake
    "#d9a74a", // golden thatch
    "#df5246", // coral red
  ]),
  doorColors: Object.freeze([
    "#df5246", // cottage red
    "#2d7d74", // teal oak
    "#4c82d4", // harbor blue
    "#f5b82e", // marigold yellow
    "#58ad52", // garden green
    "#7a56b8", // lavender wood
    "#8f5e36", // walnut brown
    "#2d323b", // matte charcoal
    "#ec8db0", // blossom pink
    "#ec8438", // tangerine
  ]),
  trimColors: Object.freeze([
    "#ffffff", // crisp white
    "#faf3e3", // antique cream
    "#e8dfc8", // warm stone
    "#deb07c", // honey oak
    "#8f5e36", // dark walnut
    "#434854", // graphite trim
    "#d9a74a", // warm brass
    "#58ad52", // ivy green
    "#47b0a3", // coastal teal
    "#4c82d4", // sky trim
  ]),
  favoriteColors: Object.freeze([
    "#4c82d4",
    "#df5246",
    "#58ad52",
    "#f5b82e",
    "#47b0a3",
    "#7a56b8",
    "#ec8438",
    "#ec8db0",
    "#2d323b",
    "#c86d49",
  ]),
});

export const HOUSE_LABELS = Object.freeze({
  cottage: "Cottage",
  modern: "Modern",
  townhouse: "Townhouse",
  cabin: "Cabin",
  mediterranean: "Villa",
  tower: "Tower",
  small: "Cozy",
  medium: "Classic",
  large: "Grand",
  gable: "Gable",
  pyramid: "Pyramid",
  flat: "Flat Deck",
  aframe: "A-Frame",
  classic: "Classic",
  tall: "Tall",
  arch: "Arched",
  panoramic: "Wide Glass",
  chimney: "Chimney",
  garden: "Garden",
  porch: "Porch",
  fence: "Fence",
  balcony: "Balcony",
  lamp: "Lamp Post",
  tree: "Tree",
  mailbox: "Mailbox",
  pool: "Pool",
  flag: "Flag",
});

function cleanText(val, maxLen = 80) {
  if (typeof val !== "string") return "";
  return val
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function cleanHex(val, fallbackList, idx = 0) {
  if (typeof val === "string") {
    const s = val.replace(/[\u0000-\u001f\u007f]/g, "").trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(s)) return s;
    if (/^#[0-9a-f]{3}$/.test(s)) {
      return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
    }
  }
  return fallbackList[idx % fallbackList.length];
}

function cleanEnum(val, allowed, fallback) {
  if (typeof val === "string" && allowed.includes(val)) return val;
  return fallback;
}

function shadeHex(hex, factor = 0.84) {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#d8d4c8";
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function normalizeHobbies(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    list = raw.split(",");
  }
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const t = cleanText(String(item || ""), 24);
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length >= 8) break;
  }
  return out;
}

export function sanitizeResidentDetails(raw = {}) {
  const src = raw && typeof raw === "object" ? raw : {};
  const name = cleanText(src.name, 28);
  const role = cleanText(src.role, 32) || "Explorer";
  const city = cleanText(src.city, 40);
  const bio = cleanText(src.bio, 180);
  const contact = cleanText(src.contact || src.email, 64);
  const favoriteColor = cleanHex(src.favoriteColor, HOUSE_OPTIONS.favoriteColors, 0);
  const hobbies = normalizeHobbies(src.hobbies);
  return {
    name,
    role,
    city,
    bio,
    contact,
    favoriteColor,
    hobbies,
  };
}

export function buildDefaultHouseName(ownerName = "") {
  const clean = cleanText(ownerName, 24);
  if (!clean) return "My Cozy House";
  return clean.endsWith("s") || clean.endsWith("S") ? `${clean}' House` : `${clean}'s House`;
}

export function buildDefaultHouseConfig(ownerName = "", favoriteColor = "#4c82d4") {
  const roofIdx = Math.abs(String(ownerName || "").length) % 3;
  const wallIdx = ownerName ? 0 : 1;
  return {
    houseName: buildDefaultHouseName(ownerName),
    style: "cottage",
    size: "medium",
    roofStyle: "gable",
    windowStyle: "classic",
    wallColor: HOUSE_OPTIONS.wallColors[wallIdx],
    roofColor: roofIdx === 0 ? "#c86d49" : roofIdx === 1 ? "#2d7d74" : "#434854",
    doorColor: cleanHex(favoriteColor, HOUSE_OPTIONS.doorColors, 0),
    trimColor: "#faf3e3",
    extras: ["chimney", "garden", "porch", "lamp"],
  };
}

export function sanitizeHouseConfig(raw = {}, ownerName = "", favoriteColor = "#4c82d4") {
  const src = raw && typeof raw === "object" ? raw : {};
  const defaults = buildDefaultHouseConfig(ownerName, favoriteColor);
  const rawExtras = Array.isArray(src.extras) ? src.extras : defaults.extras;
  const extras = [];
  const seen = new Set();
  for (const ex of rawExtras) {
    if (typeof ex === "string" && HOUSE_OPTIONS.extras.includes(ex) && !seen.has(ex)) {
      seen.add(ex);
      extras.push(ex);
    }
  }
  const houseName = cleanText(src.houseName, 36) || buildDefaultHouseName(ownerName);
  return {
    houseName,
    style: cleanEnum(src.style, HOUSE_OPTIONS.styles, defaults.style),
    size: cleanEnum(src.size, HOUSE_OPTIONS.sizes, defaults.size),
    roofStyle: cleanEnum(src.roofStyle, HOUSE_OPTIONS.roofStyles, defaults.roofStyle),
    windowStyle: cleanEnum(src.windowStyle, HOUSE_OPTIONS.windowStyles, defaults.windowStyle),
    wallColor: cleanHex(src.wallColor, HOUSE_OPTIONS.wallColors, 0),
    roofColor: cleanHex(src.roofColor, HOUSE_OPTIONS.roofColors, 0),
    doorColor: cleanHex(src.doorColor, HOUSE_OPTIONS.doorColors, 0),
    trimColor: cleanHex(src.trimColor, HOUSE_OPTIONS.trimColors, 1),
    extras,
  };
}

export function buildDefaultResidentProfile() {
  const details = sanitizeResidentDetails({
    name: "",
    role: "Explorer",
    city: "",
    bio: "",
    contact: "",
    favoriteColor: HOUSE_OPTIONS.favoriteColors[0],
    hobbies: ["Building", "Nature"],
  });
  return {
    residentId: "",
    details,
    house: buildDefaultHouseConfig("", details.favoriteColor),
    houseId: null,
    x: null,
    z: null,
    revision: 1,
    joinedAt: null,
    updatedAt: null,
  };
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function randomizeHouseConfig(ownerName = "", currentHouseName = "") {
  const style = pickRandom(HOUSE_OPTIONS.styles);
  const size = pickRandom(["small", "medium", "medium", "large"]);
  const roofStyle =
    style === "modern"
      ? pickRandom(["flat", "gable", "pyramid"])
      : style === "tower"
        ? pickRandom(["pyramid", "gable", "flat"])
        : pickRandom(HOUSE_OPTIONS.roofStyles);
  const windowStyle = pickRandom(HOUSE_OPTIONS.windowStyles);
  const wallColor =
    style === "cabin"
      ? pickRandom(["#c9935b", "#b87255", "#deb07c", "#d6d3cb"])
      : pickRandom(HOUSE_OPTIONS.wallColors);
  const roofColor = pickRandom(HOUSE_OPTIONS.roofColors);
  const doorColor = pickRandom(HOUSE_OPTIONS.doorColors);
  const trimColor = pickRandom(HOUSE_OPTIONS.trimColors.slice(0, 7));

  const extras = [];
  for (const ex of HOUSE_OPTIONS.extras) {
    if (Math.random() < (ex === "garden" || ex === "porch" || ex === "lamp" ? 0.65 : 0.42)) {
      extras.push(ex);
    }
  }
  if (extras.length < 3) {
    for (const must of ["porch", "garden", "lamp"]) {
      if (!extras.includes(must)) extras.push(must);
    }
  }
  return sanitizeHouseConfig(
    {
      houseName: cleanText(currentHouseName, 36) || buildDefaultHouseName(ownerName),
      style,
      size,
      roofStyle,
      windowStyle,
      wallColor,
      roofColor,
      doorColor,
      trimColor,
      extras,
    },
    ownerName,
    doorColor,
  );
}

export function loadSavedResident() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(RESIDENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const details = sanitizeResidentDetails(parsed.details);
    if (!details.name) return null;
    return {
      residentId: cleanText(parsed.residentId, 48),
      details,
      house: sanitizeHouseConfig(parsed.house, details.name, details.favoriteColor),
      houseId: typeof parsed.houseId === "string" ? parsed.houseId : null,
      x: typeof parsed.x === "number" && Number.isFinite(parsed.x) ? parsed.x : null,
      z: typeof parsed.z === "number" && Number.isFinite(parsed.z) ? parsed.z : null,
      revision: Math.max(1, Number(parsed.revision) || 1),
      joinedAt: typeof parsed.joinedAt === "number" ? parsed.joinedAt : null,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : null,
    };
  } catch {
    return null;
  }
}

export function saveResident(profile) {
  if (!profile || typeof profile !== "object") return null;
  const details = sanitizeResidentDetails(profile.details);
  const clean = {
    residentId: cleanText(profile.residentId, 48),
    details,
    house: sanitizeHouseConfig(profile.house, details.name, details.favoriteColor),
    houseId: typeof profile.houseId === "string" ? profile.houseId : null,
    x: typeof profile.x === "number" && Number.isFinite(profile.x) ? profile.x : null,
    z: typeof profile.z === "number" && Number.isFinite(profile.z) ? profile.z : null,
    revision: Math.max(1, Number(profile.revision) || 1),
    joinedAt: typeof profile.joinedAt === "number" ? profile.joinedAt : Date.now(),
    updatedAt: typeof profile.updatedAt === "number" ? profile.updatedAt : Date.now(),
  };
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(RESIDENT_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota / sandboxed iframe restrictions
  }
  return clean;
}

export function buildHouseSignature(house, ownerName = "") {
  const h = sanitizeHouseConfig(house, ownerName);
  const extras = [...h.extras].sort().join(",");
  return `${h.style}|${h.size}|${h.roofStyle}|${h.windowStyle}|${h.wallColor}|${h.roofColor}|${h.doorColor}|${h.trimColor}|${extras}`;
}

export function formatResidentDescription(details, house) {
  const d = sanitizeResidentDetails(details);
  const h = sanitizeHouseConfig(house, d.name, d.favoriteColor);
  const styleLabel = HOUSE_LABELS[h.style] || "House";
  const parts = [];
  if (d.name) {
    parts.push(d.role ? `${d.name} (${d.role})` : d.name);
  }
  if (d.city) parts.push(`from ${d.city}`);
  let line = parts.length ? `${parts.join(" ")}'s custom ${styleLabel}.` : `Custom ${styleLabel} on SudhanIsland.`;
  if (d.bio) line += ` ${d.bio}`;
  return line.slice(0, 220);
}

export function formatResidentStatusLine(details, house) {
  const d = sanitizeResidentDetails(details);
  const h = sanitizeHouseConfig(house, d.name, d.favoriteColor);
  const bits = [];
  if (d.role) bits.push(d.role);
  if (d.city) bits.push(d.city);
  if (d.hobbies.length) bits.push(d.hobbies.slice(0, 3).join(", "));
  if (!bits.length) bits.push(`${HOUSE_LABELS[h.style] || "House"} · ${HOUSE_LABELS[h.size] || "Classic"}`);
  return bits.join(" · ").slice(0, 120);
}

// Inclusive voxel box helper: client/voxel/vox.js `Vox.box` uses half-open [x0,x1) bounds.
function ib(x0, y0, z0, x1, y1, z1, color, emit) {
  const ax0 = Math.round(Math.min(x0, x1));
  const ax1 = Math.round(Math.max(x0, x1)) + 1;
  const ay0 = Math.round(Math.min(y0, y1));
  const ay1 = Math.round(Math.max(y0, y1)) + 1;
  const az0 = Math.round(Math.min(z0, z1));
  const az1 = Math.round(Math.max(z0, z1)) + 1;
  const op = { op: "box", x0: ax0, y0: ay0, z0: az0, x1: ax1, y1: ay1, z1: az1, color };
  if (emit) op.emit = emit;
  return op;
}

function addWindow(ops, { cx, cy, zFace, w, h, style, frameColor = "trim", glassColor = "glass" }) {
  const hw = Math.floor(w / 2);
  const x0 = cx - hw;
  const x1 = x0 + w - 1;
  const y0 = cy;
  const y1 =
    style === "tall"
      ? cy + h + 1
      : style === "arch"
        ? cy + h
        : cy + h - 1;
  const wx0 = style === "panoramic" ? x0 - 1 : x0;
  const wx1 = style === "panoramic" ? x1 + 1 : x1;

  // Flush recessed glowing glass replaces wall plane at zFace
  ops.push(ib(wx0, y0, zFace, wx1, y1, zFace, glassColor, 0.48));
  // Crisp protruding 3D frame: sill, lintel, and side trim at zFace + 1
  const outZ = zFace + (zFace >= 0 ? 1 : -1);
  ops.push(ib(wx0 - 1, y0 - 1, outZ, wx1 + 1, y0 - 1, outZ, frameColor));
  ops.push(ib(wx0 - 1, y1 + 1, outZ, wx1 + 1, y1 + 1, outZ, frameColor));
  ops.push(ib(wx0 - 1, y0, outZ, wx0 - 1, y1, outZ, frameColor));
  ops.push(ib(wx1 + 1, y0, outZ, wx1 + 1, y1, outZ, frameColor));
  if (style === "arch") {
    ops.push(ib(wx0, y1 + 1, zFace, wx1, y1 + 1, zFace, glassColor, 0.48));
    ops.push(ib(wx0, y1 + 2, outZ, wx1, y1 + 2, outZ, frameColor));
  }
  // Center mullion bar on classic / panoramic windows
  if ((style === "classic" || style === "panoramic") && wx1 - wx0 >= 2) {
    ops.push(ib(cx, y0, zFace, cx, y1, zFace, frameColor));
  }
}

function addSideWindow(ops, { xFace, cy, cz, zHalf = 1, h = 2, frameColor = "trim", glassColor = "glass" }) {
  ops.push(ib(xFace, cy, cz - zHalf, xFace, cy + h - 1, cz + zHalf, glassColor, 0.44));
  const outX = xFace + (xFace >= 0 ? 1 : -1);
  ops.push(ib(outX, cy - 1, cz - zHalf - 1, outX, cy - 1, cz + zHalf + 1, frameColor));
  ops.push(ib(outX, cy + h, cz - zHalf - 1, outX, cy + h, cz + zHalf + 1, frameColor));
  ops.push(ib(outX, cy, cz - zHalf - 1, outX, cy + h - 1, cz - zHalf - 1, frameColor));
  ops.push(ib(outX, cy, cz + zHalf + 1, outX, cy + h - 1, cz + zHalf + 1, frameColor));
}

/**
 * Compiles a deterministic, richly detailed, grounded 3D voxel blueprint for a resident's customizable house.
 * Front door strictly faces +Z so SudhanIsland's roadway frontage alignment and interior doorstep mats match automatically.
 */
export function buildResidentHouseBlueprint(rawHouse, ownerName = "", details = null, revision = 1) {
  const h = sanitizeHouseConfig(rawHouse, ownerName, details?.favoriteColor);
  const d = sanitizeResidentDetails(details || { name: ownerName });
  const has = (extra) => h.extras.includes(extra);

  // Dimension profile by architectural style
  let halfW = 6;
  let depthB = -5;
  let depthF = 4;
  let bodyH = 9;
  let plinthH = 1;
  let upperTier = false;

  switch (h.style) {
    case "modern":
      halfW = 7;
      depthB = -5;
      depthF = 4;
      bodyH = 10;
      upperTier = true;
      break;
    case "townhouse":
      halfW = 5;
      depthB = -5;
      depthF = 4;
      bodyH = 13;
      plinthH = 2;
      break;
    case "cabin":
      halfW = 6;
      depthB = -5;
      depthF = 4;
      bodyH = 8;
      plinthH = 2;
      break;
    case "mediterranean":
      halfW = 7;
      depthB = -5;
      depthF = 4;
      bodyH = 9;
      plinthH = 1;
      break;
    case "tower":
      halfW = 5;
      depthB = -5;
      depthF = 4;
      bodyH = 14;
      plinthH = 2;
      break;
    default: // cottage
      halfW = 6;
      depthB = -5;
      depthF = 4;
      bodyH = 9;
      plinthH = 1;
      break;
  }

  const palette = {
    wall: h.wallColor,
    wallShade: shadeHex(h.wallColor, 0.85),
    wallDeep: shadeHex(h.wallColor, 0.72),
    roof: h.roofColor,
    roofShade: shadeHex(h.roofColor, 0.8),
    roofTrim: h.trimColor,
    door: h.doorColor,
    doorDark: shadeHex(h.doorColor, 0.72),
    trim: h.trimColor,
    stone: "#9b9e96",
    stoneDark: "#7b7f78",
    glass: "#9fe3ff",
    glassWarm: "#ffe49e",
    wood: "#b8824c",
    woodDark: "#7d532d",
    lawn: "#7cc25b",
    hedge: "#4a9445",
    leaf: "#58ad52",
    leafLight: "#7cd16f",
    flowerA: h.doorColor,
    flowerB: "#f7d459",
    flowerC: "#f28eb2",
    brass: "#f2c14e",
    water: "#43c5e6",
    waterDeep: "#2598bf",
    brick: "#b86d52",
    smoke: "#f3f6f8",
    lantern: "#fff0b5",
  };

  const ops = [];
  const parts = [];

  // 1. Flush ground foundation plinth & front welcome base
  ops.push(ib(-halfW - 1, 0, depthB - 1, halfW + 1, plinthH, depthF + 1, "stone"));
  ops.push(ib(-halfW - 1, 0, depthF + 1, halfW + 1, 0, depthF + 1, "stoneDark"));

  // 2. Main architectural shell
  if (h.style === "modern") {
    ops.push(ib(-halfW, plinthH + 1, depthB, halfW, plinthH + 5, depthF, "wall"));
    ops.push(ib(-halfW - 1, plinthH + 6, depthB - 1, halfW + 1, plinthH + 6, depthF + 1, "trim"));
    ops.push(ib(-halfW, plinthH + 7, depthB, halfW - 2, plinthH + bodyH, depthF + 1, "wallShade"));
    ops.push(ib(halfW - 1, plinthH + 1, depthF, halfW, plinthH + 5, depthF, "wood"));
    ops.push(ib(halfW - 1, plinthH + 7, depthF + 1, halfW + 1, plinthH + 7, depthF + 1, "trim"));
  } else {
    ops.push(ib(-halfW, plinthH + 1, depthB, halfW, plinthH + bodyH, depthF, "wall"));
    // Explicit inclusive 4 corner trim pillars
    const pCol = h.style === "cabin" ? "wallDeep" : "trim";
    ops.push(ib(-halfW, plinthH + 1, depthB, -halfW, plinthH + bodyH, depthB, pCol));
    ops.push(ib(halfW, plinthH + 1, depthB, halfW, plinthH + bodyH, depthB, pCol));
    ops.push(ib(-halfW, plinthH + 1, depthF, -halfW, plinthH + bodyH, depthF, pCol));
    ops.push(ib(halfW, plinthH + 1, depthF, halfW, plinthH + bodyH, depthF, pCol));
  }

  // Style-specific architectural character
  if (h.style === "cabin") {
    for (let ly = plinthH + 2; ly < plinthH + bodyH; ly += 2) {
      ops.push(ib(-halfW - 1, ly, depthB - 1, halfW + 1, ly, depthB - 1, "wallShade"));
      ops.push(ib(-halfW - 1, ly, depthF + 1, -halfW, ly, depthF + 1, "woodDark"));
      ops.push(ib(halfW, ly, depthF + 1, halfW + 1, ly, depthF + 1, "woodDark"));
    }
  } else if (h.style === "townhouse") {
    const midY = plinthH + Math.floor(bodyH * 0.5);
    ops.push(ib(-halfW - 1, midY, depthB - 1, halfW + 1, midY, depthF + 1, "trim"));
    ops.push(ib(-halfW - 1, plinthH + bodyH, depthB - 1, halfW + 1, plinthH + bodyH, depthF + 1, "trim"));
  } else if (h.style === "mediterranean") {
    ops.push({
      op: "arch",
      cx: 0,
      y0: plinthH + 1,
      cz: depthF + 1,
      halfSpan: 2,
      height: 5,
      depth: 1,
      axis: "z",
      color: "trim",
    });
    ops.push(ib(-halfW + 1, plinthH + 1, depthF + 1, -halfW + 2, plinthH + 1, depthF + 1, "roof"));
    ops.push(ib(halfW - 2, plinthH + 1, depthF + 1, halfW - 1, plinthH + 1, depthF + 1, "roof"));
  } else if (h.style === "tower") {
    const turX = halfW - 1;
    const turZ = depthB + 1;
    const turTop = plinthH + bodyH + 4;
    ops.push({ op: "cylinder", axis: "y", cx: turX, cz: turZ, y0: 0, y1: turTop, radius: 3.1, color: "wallShade" });
    ops.push({ op: "cylinder", axis: "y", cx: turX, cz: turZ, y0: turTop, y1: turTop + 1, radius: 3.4, color: "trim" });
    ops.push({ op: "cone", cx: turX, y0: turTop + 1, y1: turTop + 7, cz: turZ, rBottom: 3.9, rTop: 0.4, color: "roof" });
    ops.push(ib(turX, turTop - 3, turZ + 3, turX, turTop - 1, turZ + 3, "glassWarm", 0.55));
  }

  // 3. Front Door (+Z) with crisp 3D trim frame, upper lite window & brass doorknob
  const doorBaseY = plinthH + 1;
  ops.push(ib(-2, doorBaseY, depthF + 1, 2, doorBaseY + 4, depthF + 1, "trim"));
  ops.push(ib(-1, doorBaseY, depthF + 1, 1, doorBaseY + 3, depthF + 1, "door"));
  ops.push(ib(-1, doorBaseY + 3, depthF + 1, 1, doorBaseY + 3, depthF + 1, "doorDark"));
  ops.push(ib(0, doorBaseY + 2, depthF + 1, 0, doorBaseY + 2, depthF + 1, "glassWarm", 0.52));
  ops.push(ib(1, doorBaseY + 1, depthF + 2, 1, doorBaseY + 1, depthF + 2, "brass", 0.25));

  // Stone doorstep anchor
  ops.push(ib(-2, 0, depthF + 2, 2, plinthH, depthF + 2, "stone"));

  // 4. Windows (style-responsive on front, sides, and rear!)
  const winGlass = h.style === "cabin" || h.style === "cottage" ? "glassWarm" : "glass";
  const winW = h.windowStyle === "panoramic" ? 2 : 1;
  const winH = h.windowStyle === "tall" ? 3 : 2;

  if (halfW >= 6) {
    addWindow(ops, { cx: -4, cy: doorBaseY + 2, zFace: depthF, w: winW, h: winH, style: h.windowStyle, glassColor: winGlass });
    addWindow(ops, { cx: 4, cy: doorBaseY + 2, zFace: depthF, w: winW, h: winH, style: h.windowStyle, glassColor: winGlass });
  } else {
    addWindow(ops, { cx: -3, cy: doorBaseY + 2, zFace: depthF, w: 1, h: winH, style: h.windowStyle, glassColor: winGlass });
    addWindow(ops, { cx: 3, cy: doorBaseY + 2, zFace: depthF, w: 1, h: winH, style: h.windowStyle, glassColor: winGlass });
  }

  // Second-floor front windows for taller styles
  if (h.style === "townhouse" || h.style === "tower" || h.style === "modern") {
    const uy = plinthH + 8;
    const fz = h.style === "modern" ? depthF + 1 : depthF;
    if (h.style === "modern") {
      addWindow(ops, { cx: -3, cy: uy, zFace: fz, w: 3, h: 2, style: "panoramic", glassColor: "glass" });
    } else {
      addWindow(ops, { cx: -2, cy: uy, zFace: fz, w: 1, h: 2, style: h.windowStyle, glassColor: winGlass });
      addWindow(ops, { cx: 2, cy: uy, zFace: fz, w: 1, h: 2, style: h.windowStyle, glassColor: winGlass });
    }
  } else if (bodyH >= 9) {
    addWindow(ops, { cx: 0, cy: plinthH + 6, zFace: depthF, w: 1, h: 2, style: h.windowStyle, glassColor: winGlass });
  }

  // Side & rear windows so the house looks crisp from all 360°
  addSideWindow(ops, { xFace: -halfW, cy: doorBaseY + 2, cz: -1, zHalf: 1, h: 2, glassColor: winGlass });
  addSideWindow(ops, { xFace: halfW, cy: doorBaseY + 2, cz: -1, zHalf: 1, h: 2, glassColor: winGlass });
  addWindow(ops, { cx: -2, cy: doorBaseY + 2, zFace: depthB, w: 1, h: 2, style: "classic", glassColor: winGlass });
  addWindow(ops, { cx: 2, cy: doorBaseY + 2, zFace: depthB, w: 1, h: 2, style: "classic", glassColor: winGlass });

  // 5. Roof construction (all 4 roof styles supported on every house, half-open bounds matched to Vox!)
  const roofY = plinthH + bodyH + 1;
  let roofPeakY = roofY + 2;
  const rx0 = -halfW - 1;
  const rx1 = halfW + 2;
  const rz0 = depthB - 1;
  const rz1 = depthF + 2;

  if (h.roofStyle === "flat") {
    ops.push(ib(-halfW - 1, roofY, depthB - 1, halfW + 1, roofY, depthF + 1, "roofTrim"));
    ops.push(ib(-halfW, roofY + 1, depthB, halfW, roofY + 1, depthF, "roof"));
    ops.push(ib(-halfW - 1, roofY + 1, depthB - 1, halfW + 1, roofY + 1, depthB - 1, "roofTrim"));
    ops.push(ib(-halfW - 1, roofY + 1, depthF + 1, halfW + 1, roofY + 1, depthF + 1, "roofTrim"));
    ops.push(ib(-halfW - 1, roofY + 1, depthB - 1, -halfW - 1, roofY + 1, depthF + 1, "roofTrim"));
    ops.push(ib(halfW + 1, roofY + 1, depthB - 1, halfW + 1, roofY + 1, depthF + 1, "roofTrim"));
    roofPeakY = roofY + 2;
  } else if (h.roofStyle === "pyramid") {
    ops.push({
      op: "roofPyramid",
      x0: rx0,
      yBase: roofY,
      z0: rz0,
      x1: rx1,
      z1: rz1,
      color: "roof",
      trim: "roofTrim",
    });
    roofPeakY = roofY + Math.ceil(Math.min(halfW + 1, Math.round((rz1 - rz0) / 2)) * 0.9) + 1;
  } else if (h.roofStyle === "aframe") {
    const rise = Math.max(7, Math.round((halfW + 1) * 1.15));
    ops.push({
      op: "roofGable",
      x0: rx0,
      yBase: roofY - 1,
      z0: rz0,
      x1: rx1,
      z1: rz1,
      rise,
      axis: "z",
      color: "roof",
      trim: "roofTrim",
    });
    roofPeakY = roofY - 1 + rise;
  } else {
    const rise = Math.max(5, Math.min(8, Math.round((rz1 - rz0) * 0.55)));
    ops.push({
      op: "roofGable",
      x0: rx0,
      yBase: roofY,
      z0: rz0,
      x1: rx1,
      z1: rz1,
      rise,
      axis: "x",
      color: "roof",
      trim: "roofTrim",
    });
    roofPeakY = roofY + rise;
  }

  // 6. Toggleable Extras — every single one uses inclusive ib() so 1-voxel posts, rails, smoke, flowers & lamps appear crisply!
  if (has("porch")) {
    ops.push(ib(-3, 0, depthF + 2, 3, plinthH, depthF + 4, "wood"));
    ops.push(ib(-2, 0, depthF + 5, 2, 0, depthF + 5, "stone"));
    ops.push(ib(-3, plinthH + 1, depthF + 4, -3, plinthH + 4, depthF + 4, "trim"));
    ops.push(ib(3, plinthH + 1, depthF + 4, 3, plinthH + 4, depthF + 4, "trim"));
    ops.push(ib(-3, plinthH + 5, depthF + 1, 3, plinthH + 5, depthF + 4, "roof"));
    ops.push(ib(-3, plinthH + 4, depthF + 4, 3, plinthH + 4, depthF + 4, "trim"));
  }

  if (has("balcony")) {
    const by = Math.max(plinthH + 5, Math.min(plinthH + bodyH - 3, plinthH + 6));
    ops.push(ib(-3, by, depthF + 1, 3, by, depthF + 3, "wood"));
    ops.push(ib(-3, by + 1, depthF + 3, 3, by + 1, depthF + 3, "trim"));
    ops.push(ib(-3, by + 1, depthF + 1, -3, by + 1, depthF + 3, "trim"));
    ops.push(ib(3, by + 1, depthF + 1, 3, by + 1, depthF + 3, "trim"));
    ops.push(ib(-1, by + 1, depthF, 1, by + 3, depthF, "glass", 0.45));
  }

  if (has("chimney")) {
    const chX = -halfW + 1;
    const chZ = depthB + 1;
    const chTop = roofPeakY + 2;
    ops.push(ib(chX - 1, plinthH + 1, chZ - 1, chX + 1, chTop, chZ + 1, "brick"));
    ops.push(ib(chX - 1, chTop, chZ - 1, chX + 1, chTop, chZ + 1, "stoneDark"));
    parts.push({
      name: "chimney_smoke",
      kind: "bob",
      speed: 0.9,
      amp: 0.45,
      phase: 0.3,
      pivot: [chX, chTop + 2, chZ],
      ops: [
        ib(0, 0, 0, 0, 0, 0, "smoke"),
        ib(0, 1, 0, 1, 1, 1, "smoke"),
        ib(1, 3, -1, 2, 3, 0, "smoke"),
      ],
    });
  }

  if (has("garden")) {
    ops.push(ib(-halfW - 1, 0, depthF + 2, -4, 0, depthF + 3, "lawn"));
    ops.push(ib(4, 0, depthF + 2, halfW + 1, 0, depthF + 3, "lawn"));
    ops.push(ib(-halfW, 1, depthF + 2, -halfW + 1, 1, depthF + 3, "hedge"));
    ops.push(ib(halfW - 1, 1, depthF + 2, halfW, 1, depthF + 3, "hedge"));
    ops.push(ib(-5, 1, depthF + 2, -5, 1, depthF + 2, "flowerA"));
    ops.push(ib(-4, 1, depthF + 3, -4, 1, depthF + 3, "flowerB"));
    ops.push(ib(4, 1, depthF + 3, 4, 1, depthF + 3, "flowerC"));
    ops.push(ib(5, 1, depthF + 2, 5, 1, depthF + 2, "flowerB"));
  }

  if (has("fence")) {
    const fz = depthF + 5;
    const fx = halfW + 2;
    for (let x = -fx; x <= fx; x += 2) {
      if (Math.abs(x) <= 2) continue;
      ops.push(ib(x, 0, fz, x, 2, fz, "trim"));
    }
    ops.push(ib(-fx, 1, fz, -3, 1, fz, "trim"));
    ops.push(ib(3, 1, fz, fx, 1, fz, "trim"));
    ops.push(ib(-fx, 0, depthB - 2, -fx, 2, depthB - 2, "trim"));
    ops.push(ib(fx, 0, depthB - 2, fx, 2, depthB - 2, "trim"));
  }

  if (has("lamp")) {
    const lx = -3;
    const lz = depthF + 5;
    ops.push(ib(lx, 0, lz, lx, 4, lz, "stoneDark"));
    ops.push(ib(lx, 5, lz, lx, 5, lz, "lantern", 0.95));
    ops.push(ib(lx, 6, lz, lx, 6, lz, "stoneDark"));
  }

  if (has("mailbox")) {
    const mx = 3;
    const mz = depthF + 5;
    ops.push(ib(mx, 0, mz, mx, 2, mz, "woodDark"));
    ops.push(ib(mx, 3, mz, mx + 1, 3, mz, "door"));
    ops.push(ib(mx + 1, 4, mz, mx + 1, 4, mz, "brass"));
  }

  if (has("tree")) {
    const tx = -halfW - 3;
    const tz = 1;
    ops.push(ib(tx, 0, tz, tx, 5, tz, "woodDark"));
    ops.push({ op: "sphere", cx: tx, cy: 7, cz: tz, rx: 2.6, ry: 2.4, rz: 2.6, color: "leaf" });
    ops.push({ op: "sphere", cx: tx, cy: 8, cz: tz + 0.5, rx: 1.6, ry: 1.4, rz: 1.6, color: "leafLight" });
  }

  if (has("pool")) {
    const px0 = halfW + 2;
    const px1 = halfW + 5;
    const pz0 = -3;
    const pz1 = 3;
    ops.push(ib(px0 - 1, 0, pz0 - 1, px1 + 1, 0, pz1 + 1, "trim"));
    ops.push(ib(px0, 0, pz0, px1, 0, pz1, "waterDeep"));
    ops.push(ib(px0 + 1, 0, pz0 + 1, px1 - 1, 0, pz1 - 1, "water", 0.28));
  }

  if (has("flag")) {
    const fx = halfW - 1;
    const fz = 0;
    const baseY = roofPeakY;
    ops.push(ib(fx, Math.max(plinthH + bodyH, roofY), fz, fx, baseY + 5, fz, "brass"));
    parts.push({
      name: "roof_flag",
      kind: "swingY",
      speed: 2.1,
      amp: 0.16,
      phase: 0.8,
      pivot: [fx, baseY + 4, fz],
      ops: [
        ib(1, -1, 0, 4, 1, 0, "door"),
        ib(2, 0, 0, 3, 0, 0, "trim"),
      ],
    });
  }

  // Approximate voxel bounds for clean plot sizing & enterability checks
  const minX = has("tree") ? -halfW - 5 : has("fence") ? -halfW - 2 : -halfW - 1;
  const maxX = has("pool") ? halfW + 6 : has("fence") ? halfW + 2 : halfW + 1;
  const minZ = has("fence") ? depthB - 2 : depthB - 1;
  const maxZ = has("fence") || has("lamp") || has("mailbox") || has("porch") ? depthF + 5 : has("garden") || has("balcony") ? depthF + 3 : depthF + 2;
  const footprintX = Math.max(12, maxX - minX + 1);
  const footprintZ = Math.max(12, maxZ - minZ + 1);
  const maxY = Math.max(14, roofPeakY + (has("flag") ? 6 : has("chimney") ? 5 : 2));

  const bpName = cleanText(h.houseName, 36) || buildDefaultHouseName(d.name);
  const description = formatResidentDescription(d, h);

  return {
    version: 1,
    revision: Math.max(1, Number(revision) || 1),
    name: bpName,
    description,
    category: "building",
    scaleClass: h.size,
    palette,
    ops,
    parts,
    liveFeed: null,
    interaction: null,
    stats: {
      voxels: Math.round(footprintX * footprintZ * Math.max(6, bodyH * 0.55)),
      footprintX,
      footprintZ,
      maxY,
    },
  };
}
