import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL(".", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: source, encoding: "utf8" }).trim();
const dest = join(process.argv[2], "misc", "scripts", "deuk-build-agent");
const revision = git("rev-parse", "HEAD");
if (git("status", "--porcelain", "--", "src", "LICENSE.txt")) throw Error("Commit worker changes before exporting");
mkdirSync(dest, { recursive: true });
const files = ["server.mjs", "service.sh", "queue.mjs", "dashboard.mjs", "pair_agent.mjs", "agent_registry.mjs"];
const manifest = new Map(files.map(name => [name, readFileSync(join(source, "src", name), "utf8")]));
for (const size of [32, 192]) {
	const name = "deuki-" + size + ".png";
	manifest.set(name, readFileSync(join(source, "assets", name)));
}
manifest.set("dashboard.mjs", manifest.get("dashboard.mjs").replace("../assets/deuki-", "./deuki-"));
manifest.set("LICENSE.txt", readFileSync(join(source, "LICENSE.txt"), "utf8"));
manifest.set("REVISION", revision + "\n");
for (const [name, data] of manifest) {
	const path = join(dest, name);
	if (process.argv.includes("--check")) {
		if (Buffer.isBuffer(data) ? !readFileSync(path).equals(data) : readFileSync(path, "utf8").replaceAll("\r\n", "\n") !== data.replaceAll("\r\n", "\n")) throw Error("Drift: " + name);
	} else writeFileSync(path, data);
}
console.log("Godot worker snapshot", revision);
