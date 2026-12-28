"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
function load(file) {
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, "..", file), "utf8"), { module, console });
    return module.exports;
}
const { adaptiveSilenceMs, BARGE_CONFIRM_MS } = load("gui/lib/realtime.js");
test("adaptive endpointing shortens long turns, respects user cap", () => {
    assert.equal(adaptiveSilenceMs(1200, 5000), 650);
    assert.equal(adaptiveSilenceMs(1200, 2500), 800);
    assert.equal(adaptiveSilenceMs(1200, 1000), 950);
    assert.equal(adaptiveSilenceMs(1200, 100), 1200);
    assert.equal(adaptiveSilenceMs(500, 5000), 500);
    assert.equal(adaptiveSilenceMs(NaN, NaN), 1200);
    assert.equal(adaptiveSilenceMs(1200, -5), 1200);
});
test("barge-in confirm is faster than the old 600ms", () => {
    assert.ok(BARGE_CONFIRM_MS < 600 && BARGE_CONFIRM_MS >= 250);
});
