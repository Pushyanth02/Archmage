import {
  META_VERSION,
  SAVE_SLOT_COUNT,
  migrateMeta,
  slotKey,
  type MetaSave,
} from "./content";

export const MAX_BACKUP_BYTES = 256 * 1024;
export function dailySeed(date = new Date()) {
  return "v2-day-" + date.toISOString().slice(0, 10);
}
export function exportSave(meta: MetaSave) {
  return JSON.stringify({
    format: "archmage",
    version: 1,
    mage: migrateMeta(meta),
  });
}
function ordered(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
export function previewSave(text: string): MetaSave {
  if (text.length > MAX_BACKUP_BYTES) throw Error("File too large");
  const file = JSON.parse(text);
  if (
    file?.format !== "archmage" ||
    file.version !== 1 ||
    file.mage?.version !== META_VERSION
  )
    throw Error("Unsupported save");
  const clean = migrateMeta(file.mage) as MetaSave;
  // Existing slots are healed during load. Imports must already be valid.
  if (ordered(clean) !== ordered(file.mage)) throw Error("Invalid save data");
  return clean;
}
export function recoveryKey(slot: number) {
  return slotKey(slot) + "-recovery";
}
export function installSave(
  storage: Pick<Storage, "getItem" | "setItem">,
  slot: number,
  active: number,
  meta: MetaSave,
) {
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= SAVE_SLOT_COUNT ||
    slot === active
  )
    throw Error("Choose an inactive slot");
  const key = slotKey(slot);
  const previous = storage.getItem(key);
  if (previous !== null) {
    // Refuse replacement if the existing save cannot be backed up.
    const raw = JSON.parse(previous);
    if (raw?.version !== META_VERSION) throw Error("Unknown previous version");
    const backup = exportSave(raw);
    storage.setItem(recoveryKey(slot), backup);
    if (storage.getItem(recoveryKey(slot)) !== backup)
      throw Error("Backup failed");
  }
  storage.setItem(key, JSON.stringify(meta));
}
