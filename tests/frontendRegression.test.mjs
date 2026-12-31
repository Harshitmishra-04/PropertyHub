import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { getAiRecommendationErrorMessage } from "../src/lib/aiErrorMessage.mjs";

const sourceRoot = new URL("../src/", import.meta.url);

async function sourceFiles(directoryUrl) {
  const directoryPath = fileURLToPath(directoryUrl);
  const entries = await readdir(directoryPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const entryUrl = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directoryUrl);
    if (entry.isDirectory()) files.push(...await sourceFiles(entryUrl));
    else if (/\.(?:ts|tsx)$/.test(entry.name)) files.push(entryUrl);
  }
  return files;
}

test("every useProperties call has a local binding and the app mounts its provider", async () => {
  const files = await sourceFiles(sourceRoot);
  const consumers = [];
  for (const fileUrl of files) {
    const source = await readFile(fileUrl, "utf8");
    if (!/\buseProperties\s*\(/.test(source) || /export\s+const\s+useProperties\s*=/.test(source)) continue;
    const hasImport = /import\s*\{[^}]*\buseProperties\b[^}]*\}\s*from\s*["'][^"']+PropertiesContext["']/.test(source);
    consumers.push({ file: fileURLToPath(fileUrl), hasImport });
  }
  assert.ok(consumers.length > 0, "expected to find useProperties consumers");
  assert.deepEqual(consumers.filter((consumer) => !consumer.hasImport), []);

  const entry = await readFile(new URL("main.tsx", sourceRoot), "utf8");
  assert.match(entry, /import\s*\{\s*PropertiesProvider\s*\}\s*from\s*["']\.\/contexts\/PropertiesContext["']/);
  assert.match(entry, /<PropertiesProvider>[\s\S]*?<App\s*\/>[\s\S]*?<\/PropertiesProvider>/);
});

test("AI recommendation failures are rethrown instead of turned into sample results", async () => {
  const service = await readFile(new URL("services/aiService.ts", sourceRoot), "utf8");
  assert.doesNotMatch(service, /catch\s*\(/);
  assert.doesNotMatch(service, /console\.error/);
  assert.doesNotMatch(service, /Top match based on your criteria/);
});

test("AI recommendation errors are clear without displaying provider response text", () => {
  const providerError = Object.assign(new Error("private provider account detail"), { status: 402 });
  const rateLimitError = Object.assign(new Error("provider response text"), { status: 429 });

  assert.equal(
    getAiRecommendationErrorMessage(providerError),
    "AI recommendations are temporarily unavailable. Please try again later.",
  );
  assert.equal(
    getAiRecommendationErrorMessage(rateLimitError),
    "AI recommendations could not be loaded (HTTP 429). Please try again.",
  );
  assert.equal(getAiRecommendationErrorMessage(new Error("network issue")), "AI recommendations could not be loaded. Please try again.");
});
