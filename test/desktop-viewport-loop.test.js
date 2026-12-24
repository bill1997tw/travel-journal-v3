import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { JSDOM } from "jsdom";

const source = fs.readFileSync(new URL("../mobile-viewport.js", import.meta.url), "utf8");
const settle = () => new Promise(resolve => setTimeout(resolve, 20));

function load(bodyHtml, { mobile = false } = {}) {
  const dom = new JSDOM(`<!DOCTYPE html>${bodyHtml}`, { runScripts: "outside-only" });
  const { window } = dom;
  const state = { mobile, runs: 0 };
  window.matchMedia = () => ({ matches: state.mobile });
  window.visualViewport = Object.assign(new window.EventTarget(), { height: 800, offsetTop: 0 });
  window.scrollTo = () => {};
  // A self-triggering observer never yields, so stop it at a limit instead of hanging the test run.
  const Observer = window.MutationObserver;
  window.MutationObserver = class {
    constructor(callback) {
      this.observer = new Observer((...args) => {
        if (++state.runs > 50) return this.observer.disconnect();
        callback(...args);
      });
    }
    observe(...args) { this.observer.observe(...args); }
  };
  window.eval(source);
  return { window, body: window.document.body, state };
}

test("desktop observer settles when the page body already has or gains a class", async () => {
  for (const html of ['<body class="guest-readonly-active"></body>', "<body></body>"]) {
    const { body, state } = load(html);
    body.classList.add("guest-readonly-loading");
    await settle();
    body.classList.remove("guest-readonly-loading");
    await settle();
    assert.ok(state.runs <= 6, `observer ran ${state.runs} times`);
  }
});

test("desktop inline time editing settles and still marks the page", async () => {
  const { window, body, state } = load('<body><div class="inline-time-editor" hidden></div></body>');
  const editor = window.document.querySelector(".inline-time-editor");
  editor.hidden = false;
  await settle();
  assert.equal(body.classList.contains("voyage-inline-editor-open"), true);
  editor.hidden = true;
  await settle();
  assert.equal(body.classList.contains("voyage-inline-editor-open"), false);
  assert.ok(state.runs <= 6, `observer ran ${state.runs} times`);
});

test("widening the window with a dialog open releases the mobile scroll lock", async () => {
  const { window, body, state } = load('<body><div class="modal-overlay active"></div></body>', { mobile: true });
  await settle();
  assert.equal(body.classList.contains("voyage-modal-scroll-locked"), true);
  assert.equal(body.style.position, "fixed");
  state.mobile = false;
  window.dispatchEvent(new window.Event("resize"));
  await settle();
  assert.equal(body.classList.contains("voyage-modal-scroll-locked"), false);
  assert.equal(body.style.position, "");
  assert.ok(state.runs <= 8, `observer ran ${state.runs} times`);
});
