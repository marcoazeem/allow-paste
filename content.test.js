const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");

const listeners = new Map();
const window = {
  addEventListener(type, handler, capture) {
    assert.equal(capture, true);
    listeners.set(type, handler);
  },
};
vm.runInNewContext(fs.readFileSync(__dirname + "/content.js", "utf8"), { window });

const plain = { types: ["text/plain"] };
function intercepted(type, props = {}, transfer = plain, extra = {}) {
  const target = Object.freeze({
    tagName: "INPUT", type: "text", matches: () => false, closest: () => null,
    ...props,
  });
  let stopped = false;
  listeners.get(type)({
    type, composedPath: () => [target], key: "v", ctrlKey: true,
    inputType: "insertFromPaste",
    [type === "paste" ? "clipboardData" : "dataTransfer"]: transfer,
    stopImmediatePropagation() { stopped = true; },
    preventDefault() { assert.fail("Browser insertion must remain enabled"); },
    ...extra,
  });
  return stopped;
}

test("only writable text targets get protection", () => {
  for (const type of ["paste", "beforeinput", "drop", "keydown", "keypress", "keyup"]) {
    for (const target of [{}, { tagName: "TEXTAREA" }, { tagName: "DIV", isContentEditable: true }]) {
      assert.equal(intercepted(type, target), true);
    }
    for (const target of [
      { tagName: "BODY" }, { type: "file" }, { type: "checkbox" },
      { readOnly: true }, { disabled: true }, { matches: () => true },
      { closest: () => ({}) },
    ]) assert.equal(intercepted(type, target), false);
  }
});

test("files and images take priority over plain text and HTML", () => {
  const types = ["text/html", "text/plain"];
  for (const type of ["paste", "beforeinput", "drop"]) {
    for (const transfer of [
      { types, files: [{}] }, { types, items: [{ kind: "file" }] },
      { types: [...types, "Files"] }, { types: [...types, "image/png"] },
      { types: ["text/html"] }, null,
    ]) assert.equal(intercepted(type, {}, transfer), false);
    assert.equal(intercepted(type, {}, { types }), true);
  }
});

test("beforeinput accepts direct text only for paste", () => {
  assert.ok(intercepted("beforeinput", {}, null, { data: "hello" }));
  assert.equal(intercepted("beforeinput", {}, plain, { inputType: "insertText" }), false);
});

test("shortcut handling leaves unrelated keys alone", () => {
  assert.ok(intercepted("keydown", {}, null, { ctrlKey: false, metaKey: true, key: "V" }));
  assert.ok(intercepted("keydown", {}, null, { ctrlKey: false, shiftKey: true, key: "Insert" }));
  assert.equal(intercepted("keydown", {}, null, { key: "c" }), false);
});
