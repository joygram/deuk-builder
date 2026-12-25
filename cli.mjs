#!/usr/bin/env node
import { agentRegistry, registryFile } from "./src/agent_registry.mjs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const args = process.argv.slice(2);
const json = args[0] === "status" && args.includes("--json");
const [command, alias, peer] = json ? args.filter(arg => arg !== "--json") : args;
const target = process.env.BUILD_AGENTS_FILE || registryFile;
const usage = "dbuilder run TARGET ALIAS... [--dry-run] | list | status [alias] [--json] | dashboard | demo | install-skill | pair linux_NAME hostname | serve | import-env file";
if (command === "run") {
	const { runProject } = await import("./src/project.mjs");
	await runProject(alias, args.slice(2));
} else if (command === "demo") {
	await import("./examples/local-demo.mjs");
} else if (command === "install-skill") {
	const dest = join(process.env.CODEX_HOME || join(homedir(), ".codex"), "skills", "deuk-builder");
	cpSync(fileURLToPath(new URL("./skills/deuk-builder", import.meta.url)), dest, { recursive: true, force: false, errorOnExist: true });
	console.log("Installed", dest);
} else if (command === "--version") {
	console.log(JSON.parse(readFileSync(new URL("./package.json", import.meta.url))).version);
} else if (!command || command === "--help") {
	console.log(usage);
} else if (command === "serve") {
	const { serve } = await import("./src/server.mjs");
	serve();
} else if (command === "dashboard") {
	await import("./src/dashboard.mjs");
} else if (command === "import-env") {
	const settings = parseEnv(readFileSync(alias, "utf8"));
	const agents = {};
	for (const key of Object.keys(settings)) {
		const match = /^BUILD_AGENT_(\w+)_HOST$/.exec(key);
		if (!match) continue;
		const token = settings["BUILD_AGENT_" + match[1] + "_TOKEN"];
		if (!settings[key] || !token) throw Error("Incomplete entry " + match[1]);
		agents[match[1].toLowerCase()] = { host: settings[key], token };
	}
	if (!Object.keys(agents).length) throw Error("No agent entries");
	mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
	writeFileSync(target, JSON.stringify(agents, null, 2) + "\n", { mode: 0o600, flag: "wx" });
	console.log("Imported", Object.keys(agents).join(", "));
} else if (command === "pair") {
	const { pairLinux } = await import("./src/pair_agent.mjs");
	await pairLinux(target, alias, peer, agentRegistry().port);
} else if (command === "list" || command === "status") {
	const registry = agentRegistry();
	const agents = registry.list().filter(a => !alias || a.alias === alias);
	if (alias && !agents.length) throw Error("Unknown agent");
	const rows = await Promise.all(agents.map(async a => {
		if (command === "list") return a.alias;
		try {
			const r = await fetch("http://" + a.address + ":" + registry.port + "/info", {
				headers: { Authorization: "Bearer " + a.token }, signal: AbortSignal.timeout(4000)
			});
			if (!r.ok) return json ? { alias: a.alias, state: "http_error", status: r.status } : [a.alias, "HTTP", r.status].join(" ");
			const i = await r.json();
			if (json) {
				if (typeof i?.busy !== "boolean") return { alias: a.alias, state: "invalid" };
				return {
					alias: a.alias, state: i.busy ? "busy" : "idle",
					job: i.busy && /^(exec-)?[0-9]+$/.test(i.job) ? String(i.job) : null,
					platform: /^[a-z0-9]+$/.test(i.platform ?? "") ? i.platform : null,
					arch: /^[a-z0-9_]+$/.test(i.arch ?? "") ? i.arch : null,
					cpus: Number.isSafeInteger(i.cpus) ? i.cpus : null,
					freeGB: Number.isFinite(i.mem_free_gb) ? i.mem_free_gb : null,
					head: /^[a-f0-9]{7,40}$/.test(i.head ?? "") ? i.head : null,
				};
			}
			return [a.alias, i.host, i.agent || "legacy", i.busy ? "busy " + i.job : "idle"].join(" ");
		} catch { return json ? { alias: a.alias, state: "unavailable" } : a.alias + " offline"; }
	}));
	console.log(json ? JSON.stringify(rows) : rows.join("\n"));
} else {
	console.error(usage);
	process.exitCode = 2;
}
