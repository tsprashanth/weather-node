const { describe, it, mock, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

/**
 * Lightweight integration tests for the /forecast endpoint.
 *
 * These test the Express routing and validation logic by making real HTTP
 * requests to the app. The NWS calls are mocked via node:test's mock API.
 *
 * Shortcut: In a larger project we'd use supertest for cleaner assertions,
 * but the built-in test runner + http.get keeps dependencies at zero.
 */

// Helper to make a GET request and return { statusCode, body }
function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ statusCode: res.statusCode, body: data });
        }
      });
      res.on("error", reject);
    });
  });
}

describe("/forecast endpoint", () => {
  let server;
  let baseUrl;

  // We need to freshly require the app for each test to allow mocking
  afterEach(() => {
    if (server) server.close();
    mock.restoreAll();
  });

  async function startApp() {
    const app = require("./server");
    return new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://localhost:${server.address().port}`;
        resolve();
      });
    });
  }

  it("returns 400 when latitude is missing", async () => {
    await startApp();
    const { statusCode, body } = await get(`${baseUrl}/forecast?longitude=-97`);
    assert.equal(statusCode, 400);
    assert.ok(body.error.includes("required"));
  });

  it("returns 400 when latitude is not a number", async () => {
    await startApp();
    const { statusCode, body } = await get(
      `${baseUrl}/forecast?latitude=abc&longitude=-97`
    );
    assert.equal(statusCode, 400);
    assert.ok(body.error.includes("valid numbers"));
  });

  it("returns 400 when latitude is out of range", async () => {
    await startApp();
    const { statusCode, body } = await get(
      `${baseUrl}/forecast?latitude=999&longitude=-97`
    );
    assert.equal(statusCode, 400);
    assert.ok(body.error.includes("Latitude"));
  });
});
