<div align="center">

<img src="docs/logo/neo-wordmark.svg" alt="Shimmy-Browser" width="96" />

<h1>Shimmy-Browser</h1>

<h3>The agent-native secondary browser for humans and AI agents.</h3>

Free · Open source · Local-first · Hardened security · Built-in Rust/WASM Adblocker

<a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-585c09" alt="AGPL-3.0" /></a>
<a href="https://github.com/Karthikprasadm/Shimmy-Browser"><img src="https://img.shields.io/badge/repo-Shimmy--Browser-585c09?logo=github" alt="GitHub" /></a>

</div>

---

**Shimmy-Browser** is an open-source, local-first companion browser built on Chromium for working side-by-side with AI agents. Run interactive tasks in vertical tabs, block ads and trackers with a compiled Rust/WASM `adblock-rust` engine, connect frontier or local LLM providers, and optionally offload headless scraping/research tasks to [Obscura](https://github.com/Karthikprasadm/obscura).

---

## Features

- **Shimmy Branding & UI:** Custom olive-green turtle/arch vector logo across extension icons, sidebar branding, auth screens, and docs, paired with a warm beige vertical-tab workspace.
- **Built-in Rust/WASM Adblocker (`brave/adblock-rust`):**
  - Precompiled **EasyList + EasyPrivacy** snapshot (`easylist.rust.bin`) built via `scripts/build/adblock-wasm.ts` for fast cold starts.
  - Network request blocking (`webRequest`), cosmetic CSS hiding (`scripting.insertCSS`), and strict-CSP-safe bundled scriptlet shim (`files: ['adblock/scriptlet-shim.js']`).
  - **Shimmy Shields** sidebar control with live blocked-request count, per-site on/off toggle persisted in `chrome.storage.local`, and 24-hour background list updates via `chrome.alarms`.
- **Hardened Local Security (OWASP Top 10:2025 & API Top 10:2023):**
  - Loopback-only bindings (`127.0.0.1`) and pinned extension origins across both the TypeScript/Hono server (`apps/server`) and Rust/Axum server (`apps/claw-server-rust`).
  - Auto-generated per-session `BROWSEROS_SESSION_TOKEN` verified with `timingSafeEqual` and injected strictly on matching loopback server requests (`installSessionTokenFetch()`).
  - At-rest **AES-256-GCM** encryption for stored provider API keys backed by **Windows DPAPI** / **macOS Keychain** (`secret-box.ts`), with public-projection responses (`PUT /providers/:id` never echoes credentials).
  - Input length bounds on `POST /refine-prompt`, loopback-only `mcpUrl` validation on `/mcp-manager`, protected `/credits`, `/oauth`, `/klavis`, and loader-env blocklist on `POST /acpx/probe`.
  - Strict production MV3 CSP (`script-src 'self' 'wasm-unsafe-eval'; object-src 'self';`) and JSX-safe rendering in `SchemaDisplayPath`.
- **Optional Obscura Headless CDP Backend:**
  - Connect a running [Obscura](https://github.com/Karthikprasadm/obscura) instance via `BROWSEROS_OBSCURA_CDP_URL=http://127.0.0.1:9222` (loopback-validated).
  - Check health via `GET /obscura/status`; defaults cleanly to BrowserOS Chromium when unconfigured.
- **Shared Onboarding & Monorepo Hygiene:**
  - Single shared onboarding bridge, API contract, and mock import sources under `@browseros/shared/onboarding/*`.

---

## Architecture

```text
Shimmy-Browser/
├── packages/
│   ├── browseros/                    # Custom Chromium fork build system & patches
│   └── browseros-agent/
│       ├── apps/
│       │   ├── app/                  # WXT MV3 extension UI, Shields, adblock-rust WASM
│       │   ├── app-onboard/          # Onboarding Vite app
│       │   ├── claw-app/             # Companion Claw extension UI
│       │   ├── claw-onboard/         # Claw onboarding app
│       │   ├── server/               # Bun + Hono local API, LLM/MCP orchestration, SQLite
│       │   └── claw-server-rust/     # Axum/Rust MCP & replay server
│       ├── crates/
│       │   ├── shimmy-adblock-wasm/  # Rust/WASM wrapper over brave/adblock-rust (v0.13)
│       │   ├── browseros-core/       # Core CDP/observer Rust crate
│       │   └── browseros-mcp/        # MCP server Rust crate
│       ├── packages/shared/          # Shared schemas, constants, and onboarding bridge
│       └── scripts/
│           ├── build/adblock-wasm.ts # Builds WASM glue + easylist.rust.bin snapshot
│           └── dev/stack.ts          # Dev launcher (WXT + Chromium + server + session token)
├── eval_harness/                     # Evaluation driver & benchmark harness
├── paper/                            # Research paper drafts, figures, and build artifacts
└── docs/                             # Documentation and vector branding assets
```

---

## Local Development

### Prerequisites
- [Bun](https://bun.sh/) `1.4+`
- Rust toolchain with `wasm32-unknown-unknown` target + `wasm-bindgen-cli 0.2.126` (for rebuilding `shimmy-adblock-wasm`)
- Installed custom **BrowserOS Chromium** binary (point `BROWSEROS_BINARY` in `packages/browseros-agent/apps/app/.env.development` to its `chrome.exe` / executable)

### Run the browser
```powershell
bun run dev
```

### Build the adblocker WASM + `easylist.rust.bin`
```powershell
cd packages/browseros-agent
bun run --filter @browseros/app build:adblock-wasm
```

### Full production extension build
```powershell
cd packages/browseros-agent
bun run --filter @browseros/app build
```

### Optional: enable Obscura headless backend
Set in `packages/browseros-agent/apps/server/.env.development`:
```env
BROWSEROS_OBSCURA_CDP_URL=http://127.0.0.1:9222
```

---

## Verification

```powershell
cd packages/browseros-agent
cargo test -p shimmy-adblock-wasm
bun run --filter @browseros/shared --filter @browseros/server --filter @browseros/app --filter @browseros/claw-app --filter @browseros/app-onboard --filter @browseros/claw-onboard typecheck
bun test apps/app/lib/adblock/shimmy-adblock.test.ts apps/app/lib/rpc/session-token.test.ts apps/server/tests/api/request-auth.test.ts apps/server/tests/api/routes/index.test.ts apps/server/tests/api/routes/acpx-probe.test.ts apps/server/tests/api/services/obscura.test.ts apps/server/tests/lib/providers/secret-box.test.ts
```

---

## License & Attribution

Shimmy-Browser is built on top of the open-source [BrowserOS](https://github.com/browseros-ai/BrowserOS) project and incorporates [brave/adblock-rust](https://github.com/brave/adblock-rust) and optional integration with [Obscura](https://github.com/Karthikprasadm/obscura).

Licensed under **[AGPL-3.0-or-later](LICENSE)**.
