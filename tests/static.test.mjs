import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const ROOT = new URL("..", import.meta.url).pathname;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules" || name === "tests") continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

describe("static packaging constraints", () => {
  it("ships a self-contained page with relative assets only", () => {
    const html = readFileSync(join(ROOT, "index.html"), "utf8");
    assert.match(html, /href="\.\/css\/style\.css"/);
    assert.match(html, /src="\.\/js\/rules\.js"/);
    assert.doesNotMatch(html, /https?:\/\//);
    assert.doesNotMatch(html, /cdn|fonts\.google|unpkg|jsdelivr/i);
  });

  it("does not request camera, microphone, location, or network APIs", () => {
    const files = walk(ROOT).filter((file) => /\.(html|js|css)$/.test(file));
    const banned = [
      /getUserMedia/,
      /mediaDevices/,
      /geolocation/,
      /navigator\.contacts/,
      /webkitGetUserMedia/,
      /fetch\s*\(/,
      /XMLHttpRequest/,
      /WebSocket/,
      /EventSource/,
    ];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const pattern of banned) {
        assert.doesNotMatch(text, pattern, file + " contains " + pattern);
      }
      assert.doesNotMatch(text, /https?:\/\//, file + " contains a remote URL");
    }
  });
});
