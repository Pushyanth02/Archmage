import assert from "node:assert/strict";
import { DEFAULT_META, slotKey } from "../src/game3d/content";
import {
  dailySeed,
  exportSave,
  previewSave,
  installSave,
  recoveryKey,
} from "../src/game3d/backup";
assert.equal(
  dailySeed(new Date("2030-02-03T23:30:00-05:00")),
  "v2-day-2030-02-04",
);
const mage = previewSave(exportSave({ ...DEFAULT_META, shards: 321 }));
const values = new Map([[slotKey(1), JSON.stringify(DEFAULT_META)]]);
let blocked = true;
const storage = {
  getItem: (k: string) => values.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (blocked) throw Error("full");
    values.set(k, v);
  },
};
assert.throws(() => installSave(storage, 1, 0, mage));
assert.equal(JSON.parse(values.get(slotKey(1))!).shards, 0);
blocked = false;
assert.throws(() => installSave(storage, 0, 0, mage));
installSave(storage, 1, 0, mage);
assert.equal(JSON.parse(values.get(slotKey(1))!).shards, 321);
const old = previewSave(values.get(recoveryKey(1))!);
assert.equal(old.shards, 0);
installSave(storage, 1, 0, old);
assert.equal(previewSave(values.get(recoveryKey(1))!).shards, 321);
for (const text of [
  "bad",
  "null",
  "{}",
  " ".repeat(300000),
  exportSave(mage).replace("321", "-25"),
  exportSave(mage).replace('"version":2', '"version":3'),
  exportSave(mage).replace('"shards":321', '"shards":322'),
  exportSave(mage).replace('"shards"', '"extra":1,"shards"'),
])
  assert.throws(() => previewSave(text));
console.log(
  "PASS slot protection, backup recovery, malformed files, quota errors and UTC daily seeds",
);
