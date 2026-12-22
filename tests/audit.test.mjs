import { replay } from "../audit.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("the same intervals have three different recorded outcomes", () => {
  const data = JSON.parse(readFileSync("evidence.json")).reads.map(
    (r) => r.expected,
  );
  assert.equal(data.length, 3);
  for (const row of data) {
    assert.equal(row.target, 300);
    assert.deepEqual(
      row.rows.map((r) => r.slice(0, 2)),
      [
        [40, 80],
        [60, 100],
        [175, 200],
      ],
    );
    assert.deepEqual(replay(row).guaranteed, row.guaranteed);
    assert.deepEqual(replay(row).possible, row.possible);
  }
  assert.deepEqual(
    data.map((r) => replay(r).assessment),
    ["CLEAR", "SHORT", "REVIEW"],
  );
});
test("enumerate 1024 interpretations including fully covered time", () => {
  const timeline = {
    span: 10,
    target: 5,
    rows: Array(10).fill([0, 10]),
    effects: Array(10).fill("UNCLEAR"),
  };
  const r = replay(timeline);
  assert.deepEqual([r.scenarios, r.passing, r.assessment], [1024, 1, "REVIEW"]);
  timeline.effects[0] = "ACTIVE";
  assert.equal(replay(timeline).passing, 0);
});
test("ties choose the earliest witness and bad labels fail", () => {
  const t = { span: 11, target: 5, rows: [[5, 6]], effects: ["ACTIVE"] };
  assert.deepEqual(replay(t).guaranteed, [0, 5]);
  assert.throws(() => replay({ ...t, effects: [""] }));
});
