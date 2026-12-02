const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const E = require("../src/engine.js");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "sample", f), "utf8");
const papers = ["2022", "2023", "2024"].map((y) => ({ label: "Nov " + y, text: read(`paper-${y}.txt`) }));
const run = () => E.analyze(E.parseSyl(read("syllabus.txt")), papers);

test("parses units and topics", () => {
  const S = E.parseSyl(read("syllabus.txt"));
  assert.strictEqual(S.units.length, 4);
  assert.strictEqual(S.topics.length, 14);
  assert.strictEqual(S.units[1].title, "Trees");
});
test("parses roman numerals and inline topics", () => {
  const S = E.parseSyl("UNIT II - Arrays, Linked Lists\nModule 3: Trees");
  assert.deepStrictEqual(S.units.map((u) => u.label), ["Unit II", "Unit 3"]);
  assert.strictEqual(S.units[0].topics.length, 2);
});
test("extracts questions and strips numbering and marks", () => {
  const q = E.extractQs("Section A\n1. Define a stack. [5 marks]\n2. Explain AVL tree\nrotations. (10)\nTime: 3 hours");
  assert.deepStrictEqual(q, ["Define a stack.", "Explain AVL tree rotations."]);
});
test("extracts unnumbered one-per-line papers", () => {
  assert.strictEqual(E.extractQs("Explain binary search tree insertion.\nDescribe hashing in detail.").length, 2);
});
test("labels questions with the right topic", () => {
  const A = run();
  const t = (txt) => A.qs.find((q) => q.text.includes(txt)).t.name;
  assert.strictEqual(t("binary search tree insertion"), "Binary Search Tree");
  assert.strictEqual(t("AVL tree rotations"), "AVL Tree");
  assert.strictEqual(t("Dijkstra"), "Shortest Path");
  assert.strictEqual(A.unm.length, 0);
});
test("groups repeated questions across papers", () => {
  const A = run();
  assert.strictEqual(A.cl[0].n, 3);
  assert.ok(A.cl.filter((c) => c.n >= 2).length >= 4);
});
test("predicts high for frequent and low for never-asked topics", () => {
  const A = run();
  const by = (n) => A.S.topics.find((t) => t.name === n);
  assert.strictEqual(by("Binary Search Tree").pr, "High");
  assert.strictEqual(by("Heap").pr, "Low");
  assert.ok(A.low.some((t) => t.name === "Minimum Spanning Tree"));
  assert.ok(A.ranked[0].prob >= A.ranked[A.ranked.length - 1].prob);
  A.S.topics.forEach((t) => assert.ok(t.prob >= 0 && t.prob <= 0.97));
});
test("sorts papers chronologically by year in the label", () => {
  const s = E.sortPapers([{ label: "2024" }, { label: "2022" }, { label: "2023" }]);
  assert.deepStrictEqual(s.map((p) => p.label), ["2022", "2023", "2024"]);
});
test("returns an error instead of throwing on unreadable papers", () => {
  const r = E.analyze(E.parseSyl("Unit 1\nArrays"), [{ label: "x", text: "hi" }]);
  assert.ok(r.error);
});
