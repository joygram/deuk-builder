<img src="https://raw.githubusercontent.com/joygram/deuk-builder/main/assets/deuki-192.png" width="144" alt="Deuki fitting the last build block">

# DeukBuilder

**English** · [한국어](https://github.com/joygram/deuk-builder/blob/main/README.ko.md)

## Why DeukBuilder?

**Run builds on your own machines without maintaining a central CI server.** A developer or coding agent starts the work from a CLI. Each worker runs a small Node.js service. The optional dashboard runs on the developer machine. There is no separate scheduler service, database, or npm runtime dependency.

Experimental. Designed for small trusted teams that already have build scripts and spare Linux or macOS machines. The controller can run on Windows. You need Node.js 20.12+ and the toolchains for your builds.

## What changes for an AI coding agent?

> Find two idle Linux workers. Build the debug and release templates from the same commit. Verify both ZIPs. Do not publish.

With the [DeukBuilder skill](https://github.com/joygram/deuk-builder/blob/main/skills/deuk-builder/SKILL.md), a coding agent can inspect availability, select compatible machines and use the project adapter to submit jobs. It records worker aliases and job IDs so it can retrieve a disconnected Godot job instead of submitting it twice. Ask for the commit, artifact paths and failed checks. Installing the CLI alone does not intercept commands or grant permission to deploy.

## Install with npm

Use Node.js 20.12+ and npm. The package is [deuk-builder](https://www.npmjs.com/package/deuk-builder). The command is `dbuilder`.

```sh
npm install -g deuk-builder
```

### First run

Run these commands in a writable directory.

```sh
dbuilder --version
dbuilder demo
```

`PASS` means the CLI submitted a job to a temporary loopback worker, retrieved the generated file and verified its contents. No credentials or external machines are needed. To build your own project, follow the worker and project setup below.

### Optional Codex skill

```sh
dbuilder install-skill
```

The skill installs into `~/.codex/skills/deuk-builder` or the skills directory under CODEX_HOME. Existing files are preserved. Start a new session and invoke `$deuk-builder`.

### Source install and removal

For a pinned package archive, see [GitHub Releases](https://github.com/joygram/deuk-builder/releases).

In a [source checkout](https://github.com/joygram/deuk-builder), run `.\install-cli.ps1` on Windows or `bash install-cli.sh` on Linux or macOS. Both scripts pack the local source and install it globally. `npm uninstall -g deuk-builder` removes the CLI and preserves workers and skills.

## When to use it

For example, a game team can prepare an editor and language bindings on each available Linux machine, assign four web template variants across three machines, then collect artifacts for packaging. Related stages stay on the same worker and commit. Each worker keeps its own toolchain and build cache.

- **Choose this model** for on-demand builds on trusted machines where keeping project-specific scripts, a local dashboard and predictable worker selection matters.
- **Keep a CI service** when you need repository events, durable queues, approval gates, audit history, automatic retries after the controller exits, or isolation between tenants. This tool does not provide those guarantees.
- **Use compiler distribution** when you want to split a single C++ compilation across machines. Here the unit of distribution is a project job.

### How it compares

| Tool | How work reaches machines | Good fit |
| --- | --- | --- |
| [Jenkins](https://www.jenkins.io/doc/book/scaling/architecting-for-scale/) | A controller coordinates agents | Centrally operated pipelines |
| [Buildkite](https://buildkite.com/docs/agent) | Agents poll a hosted control plane over HTTPS | Managed orchestration with your own hardware |
| [Remote Dev](https://github.com/hnewcity/remote-dev) | A coding skill and CLI use SSH without a worker daemon | Project snapshots, host permissions and remote tests |
| [Remote Compilation Helper](https://github.com/Dicklesworthstone/remote_compilation_helper) | Hooks and a local daemon route recognized build commands | Transparent compiler offload with local fallback |
| [FASTBuild](https://fastbuild.org/docs/features/distribution.html) | Clients discover compilation workers via a brokerage path | Parallel compilation |
| DeukBuilder | A project client contacts a worker directly over a trusted private network | Explicit multi-stage jobs, persistent build trees and a local dashboard |

Self-hosted workers and AI build skills are established approaches. This package combines an on-demand controller with a shared worker registry and explicit project adapters. No comparative performance benchmark is available.

## Using the CLI and skill

Try asking your coding agent to do the following.

> Use $deuk-builder to show eligible Linux machines. Do not launch a build.

> Use $deuk-builder to run the loopback demo and verify the returned artifact.

The skill helps select compatible workers, pin related jobs, recover disconnected Godot jobs and verify outputs. It does not grant access or install a build adapter.

| Command | Purpose |
| --- | --- |
| `dbuilder run TARGET ALIAS... --dry-run` | Preview eligible workers and commands. Omit `--dry-run` to execute. |
| `dbuilder list` | List configured aliases |
| `dbuilder status [alias] --json` | Report state, job ID, platform, architecture, CPU count, free memory and revision where available |
| `dbuilder dashboard` | Open http://127.0.0.1:8791 in your browser after starting the command |
| `dbuilder pair linux_NAME HOSTNAME` | Print a one-use command for an online Linux x64 Tailscale peer |
| `dbuilder import-env path/to/.env` | Create a new registry from named host/token pairs without overwriting an existing file |

Store the private registry at `~/.config/deuk-build-agent/agents.json` or set `BUILD_AGENTS_FILE`. Each alias maps to an object with `host` and `token`. Use non-sensitive aliases. Older Godot settings are recognized for compatibility. Set `BUILD_AGENT_PORT` consistently if changing the default port 8790.

## Workers and project integration

On a dedicated Linux or macOS worker run `bash install.sh`. Linux user service installation uses cron. The installer chooses a Tailscale IPv4 address if available, otherwise loopback. For foreground use, provide BUILD_AGENT_TOKEN through your secret manager and run `dbuilder serve`. It defaults to loopback. BUILD_AGENT_HOST overrides the bind address.

- The standalone worker supports the trusted mirror execution protocol used by DeukPack. It does not automatically build arbitrary repositories.
- For a new project, adapt [the local example](https://github.com/joygram/deuk-builder/blob/main/examples/local-demo.mjs) using `serve({ root, build })` from [server.mjs](https://github.com/joygram/deuk-builder/blob/main/src/server.mjs). Define how to prepare source, run your build and return results. Use [distribute](https://github.com/joygram/deuk-builder/blob/main/src/queue.mjs) in your project client for independent jobs.
- [Godot Enhanced](https://github.com/joygram/godot-enhanced/tree/main/misc/scripts) ships a pinned worker with its own SCons adapter, installer and remote client. Keep its existing service and token. Avoid starting another worker on that port.
- Each worker accepts one active job. Clients must handle HTTP 409 and recheck availability. Distribution runs in the calling process. A started Godot job can continue after a disconnect. Save the alias and job ID for retrieval. Generic mirror execution has no equivalent job history.

## Connect a project

Place [deuk-builder.json](https://github.com/joygram/deuk-builder/blob/main/examples/deuk-builder.json) in the Git project root. This sample uses the Godot Enhanced adapter. For another project replace its commands with your trusted client. Each target is an array of argument arrays. The CLI starts these clients **locally** without a shell. Your client sends work to the selected worker. A plain compiler command runs locally.

```json
{
  "platform": "linux",
  "arch": "x64",
  "targets": {
    "web": [
      ["node", "tools/build.mjs", "{worker}", "{commit}", "debug"],
      ["node", "tools/build.mjs", "{worker}", "{commit}", "release"]
    ]
  }
}
```

Implement `tools/build.mjs` in your project. The worker alias and local Git HEAD are also passed as DBUILDER_WORKER and DBUILDER_COMMIT. Wait for results, verify outputs and exit nonzero on failure. Never put secrets in arguments. Review project files before running them.

```sh
dbuilder status --json
dbuilder run web linux_a linux_b --dry-run
dbuilder run web linux_a linux_b
```

Replace aliases with your own. Dry runs query availability without starting clients. Idle compatible machines take independent jobs in parallel, one per worker. With one worker both jobs run sequentially. The Godot example requires editor and C# glue preparation on each worker first (`dbuilder run editors linux_a`, then repeat for the other worker). Use a dedicated checkout for each worker. The project file is optional. Existing build commands continue to work.

## Distributed builds and GitHub Actions

Run the same client on your workstation or a [GitHub Actions self-hosted runner](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners). One controller can distribute independent builds, run tests on different platforms and collect verified packages for deployment.

The [manual workflow](https://github.com/joygram/deuk-builder/blob/main/examples/github-actions.yml) targets Godot Enhanced. Copy it into that project's `.github/workflows/`. Use a dedicated trusted Linux runner labeled `deuk-builder` with Node, Python 3 and two idle Linux x64 Godot workers in its registry. Both must have access to the commit and SDKs. Run it on trusted main only.

1. Discover two idle workers and pin both jobs to the workflow SHA.
2. Prepare each editor and its C# bindings, then build debug and release web templates concurrently.
3. Check both archives, embedded revisions and loaders before uploading the workflow artifact. A protected deployment job can depend on `templates` and consume that artifact. The example never publishes a release.

## Trust boundary

Only use dedicated accounts and trusted code on a private encrypted network. The service uses bearer authentication over plain HTTP. Anyone holding the token can execute code as the worker account. The worker is not a sandbox. Keep untrusted pull requests, personal credentials and production secrets away from it. Do not expose worker ports to the public internet. Never commit registries, tokens, job directories, or logs. See [GitLab's self-hosted runner security guidance](https://docs.gitlab.com/runner/security/) for risks of sharing long-lived workers.

## Development

Run `node --test` and `node examples/local-demo.mjs`. To update Godot's pinned snapshot, commit the worker changes, run `node export-godot.mjs ../godot-enhanced`, then repeat with `--check` and commit the snapshot in Godot. The integration owns SDK provisioning, template builds and release policy.

## Related projects from DeukLab

| Project | When to use it |
| --- | --- |
| [Agent Flow · DeukAgentFlow](https://github.com/joygram/DeukAgentFlow) | Give AI coding agents a ticket, scope and verification checklist. Record the worker job IDs and build results in the ticket. |
| [DeukPack](https://github.com/joygram/DeukPack) | Generate typed data contracts from one schema and check generated code across languages. Its optional Linux compile gate uses the worker registry. |
| [DeukOffice · VS Code extension (VSIX)](https://marketplace.visualstudio.com/items?itemName=deuklab.deukoffice-offline) | Edit HWP, HWPX, DOCX, XLSX and PPTX documents offline in VS Code. Extension ID `deuklab.deukoffice-offline`. |
| [Godot Enhanced (GE)](https://github.com/joygram/godot-enhanced) | See a working distributed build integration for Godot, C#, WebAssembly and export templates. |

Agent Flow and DeukOffice are companion tools. Neither is required for a build.

### npm publishing

The [publish workflow](https://github.com/joygram/deuk-builder/blob/main/.github/workflows/publish.yml) checks that a pushed `vX.Y.Z` tag matches the package version, runs the tests and demo, then publishes through npm Trusted Publishing. For validation only, select `dry_run` when starting the workflow manually. GitHub release attachments are managed separately.

## Built with AI

The maintainer and OpenAI Codex developed DeukBuilder together, from distributed build design and implementation to tests, the coding skill and bilingual documentation. The mascot artwork was adapted from Deuki with AI image generation.

[License](https://github.com/joygram/deuk-builder/blob/main/LICENSE.txt)
