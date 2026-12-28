const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
function load(file) {
    const module = { exports: {} };
    vm.runInNewContext(fs.readFileSync(require.resolve(file), "utf8"), {
        module, console, setTimeout, clearTimeout, setInterval, clearInterval, Promise,
    });
    return module.exports;
}
const { safeURL } = load("../gui/lib/urls");
const { plainText } = load("../gui/lib/text");
const { rmsToLevel } = load("../gui/lib/meter");
const { createReplyQueue } = load("../gui/window/reply-queue");
const { createProviders } = load("../gui/services/providers");

test("safeURL strips userinfo and query", () => {
    assert.equal(safeURL("https://user:SECRET@api.example.com/v1?key=x"), "https://api.example.com/v1");
    assert.equal(safeURL("https://api.example.com/v1"), "https://api.example.com/v1");
    assert.equal(safeURL("http://127.0.0.1:8080/inference"), "http://127.0.0.1:8080/inference");
    assert.equal(safeURL("not a url"), "(unparseable URL)");
});

test("spoken URLs use locale words", () => {
    assert.match(plainText("see https://example.com/a-b", "vi"), /chấm/);
    assert.match(plainText("see https://example.com/a-b", "en"), /dot/);
    assert.match(plainText("see https://example.com/a-b", "es"), /punto/);
    assert.doesNotMatch(plainText("mail a@b.com", "vi"), /arroba/);
});

test("rmsToLevel calibration preserved", () => {
    assert.equal(rmsToLevel(0), 0);
    assert.ok(rmsToLevel(0.004) < 0.22);
    assert.ok(rmsToLevel(0.008) > 0.22);
    assert.equal(rmsToLevel(1), 1);
});

test("reply queue caps and dedupes held replies", async () => {
    const spoken = [];
    let busy = true;
    const rt = { Disposing: { Connect() {} } };
    const queue = createReplyQueue(rt, { speak: async (t, id) => spoken.push(id) }, () => busy);
    for (let i = 0; i < 12; i++) queue.submit(`r${i}`, i);
    queue.submit("dup", 11);
    busy = false;
    await new Promise((r) => setTimeout(r, 300));
    assert.deepEqual(spoken, [4, 5, 6, 7, 8, 9, 10, 11]);
});

test("providers not loaded on error, reload queued during load", async () => {
    let calls = 0;
    const rt = {
        Server: {
            RequestAsync: async (method, path) => {
                calls++;
                if (calls <= 2) return { ok: false, status: 500, json: {} };
                return {
                    ok: true,
                    status: 200,
                    json: {
                        data:
                            path === "/api/provider"
                                ? [{ id: "p1", integrationID: "i1", settings: { baseURL: "https://x/v1" } }]
                                : [{ id: "i1", connections: [{}] }],
                    },
                };
            },
            Connected: { Connect() {} },
            OnEvent: () => ({ Connect() {} }),
        },
        Console: { Warn() {} },
        Models: { List: () => [] },
        refresh() {},
    };
    const providers = createProviders(rt);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(providers.loaded(), false);
    await providers.load();
    assert.equal(providers.loaded(), true);
    assert.equal(providers.list()[0].id, "p1");
});
