import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";

test("run pins HEAD, previews without execution and propagates adapter failures", async t => {
	mkdirSync("bin", { recursive: true });
	const cwd = resolve(mkdtempSync("bin/project-"));
	const token = randomUUID();
	const worker = createServer((req,res) => {
		if (req.headers.authorization !== "Bearer " + token) return res.writeHead(401).end();
		res.end(JSON.stringify({ busy: false, platform: "linux" }));
	}).listen(0,"127.0.0.1");
	t.after(() => { worker.close(); rmSync(cwd, { recursive:true, force:true }); });
	await once(worker, "listening");
	const path = resolve(cwd, "agents.json");
	writeFileSync(path, JSON.stringify({ fixture: { host:"127.0.0.1", token } }));
	writeFileSync(resolve(cwd, "deuk-builder.json"), JSON.stringify({ platform:"linux", targets:{
		check: [["node", "check.mjs", "{worker}", "{commit}"]], fail: [["node","-e","process.exit(2)"]]
	}}));
	writeFileSync(resolve(cwd,"check.mjs"), 'import {writeFileSync} from "node:fs";writeFileSync("result",process.argv.slice(2).join(" "))');
	const run = (...args) => promisify(execFile)(process.execPath, [resolve("cli.mjs"),"run",...args],{
		cwd, env:{...process.env, BUILD_AGENTS_FILE:path, BUILD_AGENT_PORT:String(worker.address().port)}
	});
	const file = resolve(cwd,"result");
	await run("check","fixture","--dry-run");
	assert.ok(!existsSync(file));
	await run("check","fixture");
	assert.match(readFileSync(file,"utf8"), /^fixture [0-9a-f]{40}$/);
	await assert.rejects(run("fail","fixture"));
});
