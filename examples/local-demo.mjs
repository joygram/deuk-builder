import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { serve } from "../src/server.mjs";

// A disposable local adapter. No project checkout, profile, or external worker is used.
mkdirSync("bin", { recursive: true });
const root = resolve(mkdtempSync("bin/demo-"));
const token = randomUUID();
Object.assign(process.env, {
	BUILD_AGENT_HOST: "127.0.0.1", BUILD_AGENT_PORT: "0",
	BUILD_AGENT_MIRROR: join(root, "mirror"), BUILD_AGENT_TOKEN: token,
});
const server = serve({ root, async build({ job, dir, log }) {
	const file = "manifest.json";
	writeFileSync(join(dir, file), JSON.stringify({ version: 1, job }));
	log.write("Created manifest\n");
	return { job, code: 0, files: [file] };
}});
try {
	await once(server, "listening");
	const get = async (path, method = "GET") => {
		const response = await fetch("http://127.0.0.1:" + server.address().port + path, {
			method, headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(5000)
		});
		assert.equal(response.status, 200);
		return response;
	};
	const output = await (await get("/build", "POST")).text();
	const result = JSON.parse(output.split("@@FILES ")[1]);
	assert.equal(result.code, 0);
	assert.deepEqual(await (await get("/result/" + result.job)).json(), result);
	assert.deepEqual(await (await get("/files/" + result.job + "/manifest.json")).json(), { version: 1, job: result.job });
	console.log("PASS: job", result.job, "completed and manifest.json verified");
} finally {
	server.close();
	rmSync(root, { recursive: true, force: true });
}
