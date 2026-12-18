import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const data = JSON.parse(
  readFileSync(new URL("../../campus-data/cmu.json", import.meta.url), "utf8"),
);
const named = data.features.filter((f) => f.properties.name);

test("both clients get traceable Musuan building markers, separate from demo rooms", () => {
  assert.match(data.source, /OpenStreetMap.*ODbL/);
  assert.equal(new Set(named.map((f) => f.properties.id)).size, named.length);
  for (const { geometry, properties: p } of named) {
    assert.equal(geometry.type, "Polygon");
    assert.deepEqual(
      geometry.coordinates[0][0],
      geometry.coordinates[0].at(-1),
    );
    assert.match(p.id, /^\d+$/);
    assert.match(p.edited, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(p.edited <= data.retrieved);
    assert.ok(
      p.lat > 7.852 && p.lat < 7.868 && p.lng > 125.04 && p.lng < 125.057,
      p.name,
    );
  }
});
test("search shortcuts identify the intended landmarks", () => {
  for (const [code, name] of Object.entries({
    CISC: "College of Information Science and Computing",
    Library: "University Library",
    COE: "College of Engineering",
    Admin: "Central Mindanao University Admin Building",
  })) {
    assert.deepEqual(
      named
        .filter((f) => f.properties.code === code)
        .map((f) => f.properties.name),
      [name],
    );
  }
});
