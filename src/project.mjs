import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { agentRegistry } from "./agent_registry.mjs";
import { distribute } from "./queue.mjs";

export async function runProject(name, options) {
	const config = JSON.parse(readFileSync("deuk-builder.json", "utf8"));
	const jobs = config.targets?.[name];
	if (!name || !Object.hasOwn(config.targets ?? {}, name) || !Array.isArray(jobs) || !jobs.length)
		throw Error("Choose a configured target: " + Object.keys(config.targets ?? {}).join(", "));
	const dry = options.includes("--dry-run");
	const aliases = options.filter(a => a !== "--dry-run");
	if (!aliases.length || aliases.some(a => !/^[a-z0-9_-]+$/i.test(a))) throw Error("Specify trusted worker aliases");
	const registry = agentRegistry();
	const known = registry.list();
	const sha = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
	for (const alias of aliases) if (!known.some(a => a.alias === alias)) throw Error("Unknown or duplicate worker " + alias);
	for (const job of jobs) {
		if (!Array.isArray(job) || !job.length || job.some(x => typeof x !== "string")) throw Error("Expected an argv array per project adapter");
	}
	const pool = [];
	for (const alias of new Set(aliases)) {
		const a = known.find(w => w.alias === alias);
		try {
			const r = await fetch("http://" + a.address + ":" + registry.port + "/info", {
				headers: { Authorization: "Bearer " + a.token }, redirect: "error", signal: AbortSignal.timeout(4000)
			});
			if (!r.ok) throw Error("HTTP " + r.status);
			const info = await r.json();
			if (info.busy !== false || (config.platform && config.platform !== info.platform) || (config.arch && config.arch !== info.arch))
				throw Error("busy or incompatible");
			pool.push(alias);
		} catch (e) { console.error(alias, e.message); }
	}
	if (!pool.length) throw Error("No eligible idle workers");
	const ok = await distribute(pool, jobs, async () => true, async (alias, argv) => {
		const [program, ...args] = argv.map(x => x.replaceAll("{worker}", alias).replaceAll("{commit}", sha));
		console.log(JSON.stringify({ dry, alias, sha, program, args }));
		if (dry) return true;
		return new Promise(done => {
			const child = spawn(program === "node" ? process.execPath : program, args, {
				stdio: "inherit",
				env: { ...process.env, DBUILDER_WORKER: alias, DBUILDER_COMMIT: sha }
			});
			child.once("error", e => { console.error(e.message); done(false); });
			child.once("close", code => done(code === 0));
		});
	});
	if (!ok) throw Error("Project adapter failed");
}
