import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

test("without keys no store is contacted", () => {
  const output = execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9"], { env: { PATH: process.env.PATH }, encoding: "utf8" });

  assert.match(output, /Edge: skipped/);
  assert.match(output, /Chrome: skipped/);
});

test("a retry only attempts the requested store", () => {
  for (const store of ["Edge", "Chrome"]) {
    const output = execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", store], { env: { PATH: process.env.PATH }, encoding: "utf8" });

    assert.equal(output.trim(), `${store}: skipped, its keys are not set`);
  }
});

test("an unknown store cannot trigger a full retry", () => {
  assert.throws(() => execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", "Other"], { env: { PATH: process.env.PATH }, stdio: "pipe" }));
});

test("a manual retry fails when the selected store has no keys", () => {
  const env = { PATH: process.env.PATH, GITHUB_EVENT_NAME: "workflow_dispatch" };

  assert.throws(() => execFileSync("python3", ["-I", "scripts/publish.py", "9.9.9", "Edge"], { env, stdio: "pipe" }), /Edge: missing store keys/);
});

test("store review conflicts defer submission without hiding real failures", () => {
  const script = `
import runpy
from pathlib import Path
from unittest.mock import patch

module = runpy.run_path("scripts/publish.py")
main = module["main"]
calls = []
def fake(url, headers, data=None):
    calls.append(url)
    if "oauth2" in url:
        return {"access_token": "test"}, {}
    if url.endswith(":fetchStatus"):
        return status, {}
    if data is not None:
        return {}, {"Location": url + "/operations/1"}
    if "draft/package" in url:
        return {"status": "Succeeded"}, {}
    return {"status": "Failed", "errorCode": reason}, {}

main.__globals__["call"] = fake
with patch.object(Path, "read_bytes", return_value=b"test"):
    for status in [
        {"submittedItemRevisionStatus": {"state": "PENDING_REVIEW"}},
        {"submittedItemRevisionStatus": {"state": "STAGED"}},
        {"publishedItemRevisionStatus": {"distributionChannels": [{"crxVersion": "1.2.3"}]}},
    ]:
        calls.clear()
        main("1.2.3", "Chrome")
        assert len(calls) == 2 and calls[-1].endswith(":fetchStatus")
    reason = "InProgressSubmission"
    main("1.2.3", "Edge")
    reason = "InvalidPackage"
    try:
        main("1.2.3", "Edge")
    except SystemExit as exc:
        assert "Not submitted" in str(exc)
    else:
        raise AssertionError("Invalid package passed")
`;
  const env = { PATH: process.env.PATH, CWS_CLIENT_ID: "test", CWS_CLIENT_SECRET: "test", CWS_REFRESH_TOKEN: "test", EDGE_CLIENT_ID: "test", EDGE_API_KEY: "test" };
  const output = execFileSync("python3", ["-I", "-c", script], { env, encoding: "utf8", stdio: "pipe" });
  assert.match(output, /Chrome: deferred/);
  assert.match(output, /Edge: deferred/);
  assert.doesNotMatch(output, /: submitted/);
});
