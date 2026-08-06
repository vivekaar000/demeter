import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baseUrl = (process.env.DEMETER_SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const release = JSON.parse(readFileSync(new URL("../data/releases/nashville.json", import.meta.url), "utf8"));
const detailSlug = release.restaurants[0].slug;

async function request(path) {
  const response = await fetch(`${baseUrl}${path}`);
  const body = await response.text();
  return { body, response };
}

async function assertStatus(path, expectedStatus) {
  const { response } = await request(path);
  assert.equal(response.status, expectedStatus, `${path} returned ${response.status}`);
  return response;
}

for (const path of [
  "/",
  "/about",
  "/city/nashville",
  "/city/nashville/map",
  `/city/nashville/${detailSlug}`,
  "/api/cities",
  "/api/cities/nashville/places",
  `/api/cities/nashville/places/${detailSlug}`,
]) {
  await assertStatus(path, 200);
}

for (const path of ["/lab", "/publisher", "/api/analysis", "/api/publisher"]) {
  await assertStatus(path, 404);
}

const apiResult = await request(`/api/cities/nashville/places/${detailSlug}`);
const apiPayload = JSON.parse(apiResult.body);
assert.equal(apiPayload.restaurant.slug, detailSlug);
assert.ok(!("model" in apiPayload) && !("batchId" in apiPayload) && !("evidence" in apiPayload));

const securityHeaders = await request("/");
assert.equal(securityHeaders.response.headers.get("x-content-type-options"), "nosniff");
assert.equal(securityHeaders.response.headers.get("x-frame-options"), "DENY");
assert.match(securityHeaders.response.headers.get("strict-transport-security") || "", /max-age=31536000/);

console.log(`Smoke checks passed for ${baseUrl}`);
