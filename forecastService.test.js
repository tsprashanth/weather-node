const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { characterizeTemperature } = require("./forecastService");

describe("characterizeTemperature", () => {
  const cases = [
    [100, "hot"],
    [85, "hot"],
    [84, "moderate"],
    [65, "moderate"],
    [51, "moderate"],
    [50, "cold"],
    [30, "cold"],
    [0, "cold"],
    [-10, "cold"],
  ];

  for (const [temp, expected] of cases) {
    it(`${temp}°F -> ${expected}`, () => {
      assert.equal(characterizeTemperature(temp), expected);
    });
  }
});
