import { readFileSync } from "node:fs";
import { parse } from "yaml";
import assert from "node:assert/strict";
const api = parse(readFileSync("specs/api.yaml", "utf8"));
for (const [path, methods] of Object.entries(api.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const url = new URL(path.replace("{id}", "1"), "http://127.0.0.1:4010");
    if (path.endsWith("/search")) url.searchParams.set("q", "月票");
    const result = await fetch(url, {
      method: method.toUpperCase(),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(op.requestBody?.content["application/json"].example),
    });
    assert.equal(result.status, 200, op.operationId);
    assert.deepEqual(
      await result.json(),
      op.responses["200"].content["application/json"].example,
    );
  }
}
console.log("26 Mock responses match contract");
