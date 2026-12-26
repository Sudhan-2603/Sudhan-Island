import type { VoxelBlueprint } from "../../src/types";

export const RESIDENT_STORAGE_KEY: string;

export const HOUSE_OPTIONS: Readonly<{
  styles: readonly string[];
  sizes: readonly string[];
  roofStyles: readonly string[];
  windowStyles: readonly string[];
  extras: readonly string[];
  roles: readonly string[];
  hobbies: readonly string[];
  wallColors: readonly string[];
  roofColors: readonly string[];
  doorColors: readonly string[];
  trimColors: readonly string[];
  favoriteColors: readonly string[];
}>;

export const HOUSE_LABELS: Readonly<Record<string, string>>;

export interface RawResidentDetailsInput {
  name?: unknown;
  role?: unknown;
  city?: unknown;
  bio?: unknown;
  contact?: unknown;
  email?: unknown;
  favoriteColor?: unknown;
  hobbies?: unknown;
}

export interface CleanResidentDetails {
  name: string;
  role: string;
  city: string;
  bio: string;
  contact: string;
  favoriteColor: string;
  hobbies: string[];
}

export interface CleanHouseConfig {
  houseName: string;
  style: "cottage" | "modern" | "townhouse" | "cabin" | "mediterranean" | "tower";
  size: "small" | "medium" | "large";
  roofStyle: "gable" | "pyramid" | "flat" | "aframe";
  windowStyle: "classic" | "tall" | "arch" | "panoramic";
  wallColor: string;
  roofColor: string;
  doorColor: string;
  trimColor: string;
  extras: string[];
}

export interface SavedResidentClientProfile {
  residentId: string;
  details: CleanResidentDetails;
  house: CleanHouseConfig;
  houseId: string | null;
  x: number | null;
  z: number | null;
  revision: number;
  joinedAt: number | null;
  updatedAt: number | null;
}

export function normalizeHobbies(raw: unknown): string[];
export function sanitizeResidentDetails(raw?: RawResidentDetailsInput): CleanResidentDetails;
export function buildDefaultHouseName(ownerName?: string): string;
export function buildDefaultHouseConfig(ownerName?: string, favoriteColor?: string): CleanHouseConfig;
export function sanitizeHouseConfig(
  raw?: Record<string, unknown> | Partial<CleanHouseConfig>,
  ownerName?: string,
  favoriteColor?: string,
): CleanHouseConfig;
export function buildDefaultResidentProfile(): SavedResidentClientProfile;
export function randomizeHouseConfig(ownerName?: string, currentHouseName?: string): CleanHouseConfig;
export function loadSavedResident(): SavedResidentClientProfile | null;
export function saveResident(profile: Partial<SavedResidentClientProfile>): SavedResidentClientProfile | null;
export function buildHouseSignature(house: Partial<CleanHouseConfig>, ownerName?: string): string;
export function formatResidentDescription(
  details: Partial<CleanResidentDetails>,
  house: Partial<CleanHouseConfig>,
): string;
export function formatResidentStatusLine(
  details: Partial<CleanResidentDetails>,
  house: Partial<CleanHouseConfig>,
): string;
export function buildResidentHouseBlueprint(
  rawHouse: Partial<CleanHouseConfig>,
  ownerName?: string,
  details?: Partial<CleanResidentDetails> | null,
  revision?: number,
): VoxelBlueprint;
