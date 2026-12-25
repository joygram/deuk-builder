import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";

test("status --json filters secrets and treats refused and malformed workers as unavailable", async t => {
	mkdirSync("bin", { recursive: true });
	const dir = resolve(mkdtempSync("bin/status-"));
	const file = resolve(dir, "agents.json");
	const token = randomUUID();
	writeFileSync(file, JSON.stringify({ sample: { host: "127.0.0.1", token } }));
	let mode = "busy";
	const server = createServer((req, res) => {
		if (req.headers.authorization !== "Bearer " + token || mode === "denied") return res.writeHead(401).end();
		res.end(JSON.stringify({ host: "internal", token, busy: mode === "invalid" ? null : mode === "busy", job: "exec-42", platform: "linux", arch: "x64" }));
	}).listen(0, "127.0.0.1");
	t.after(() => { server.close(); rmSync(dir, { recursive: true, force: true }); });
	await once(server, "listening");
	const env = { ...process.env, BUILD_AGENTS_FILE: file, BUILD_AGENT_PORT: String(server.address().port) };
	for (const [input, expected] of [["busy","busy"], ["idle","idle"], ["denied","http_error"], ["invalid","invalid"]]) {
		mode = input;
		const { stdout } = await promisify(execFile)(process.execPath, ["cli.mjs", "status", "sample", "--json"], { env });
		assert.ok(!stdout.includes(token) && !stdout.includes("internal") && !stdout.includes("127.0.0.1"));
		const [entry] = JSON.parse(stdout);
		assert.equal(entry.state, expected);
		if (input === "busy") assert.equal(entry.job, "exec-42");
		if (input === "denied") assert.equal(entry.status, 401);
	}
});

test("npm metadata includes build and companion project search terms", () => {
	const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
	const terms = new Set(pkg.keywords);
	assert.equal(terms.size, pkg.keywords.length);
	for (const term of ["distributed-build", "agent-flow", "deukpack", "deukoffice", "vsix", "godot-enhanced"]) {
		assert.ok(terms.has(term), "Missing npm keyword: " + term);
	}
});
