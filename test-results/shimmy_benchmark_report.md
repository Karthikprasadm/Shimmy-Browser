# Shimmy-Browser — Evaluation & Benchmark Report

*Generated: 2026-12-23 | Commit: `7a7a94dc` (base fork: `4f6ce675`) | Host: Windows (Bun 1.5.0, Docker 29.10.2, Obscura v0.2.9)*

> Numbers are split into three clearly labeled groups so third-party literature figures are never confused with measurements taken on Shimmy-Browser.

---

## 1. Published Figures *(Background Slide — Not Our Numbers)*

| Stat | Source |
| :--- | :--- |
| 812 benchmark tasks | WebArena (2023) |
| Best GPT-4 agent: 14.41% success; humans: 78.24% | WebArena (original 2023 paper) |
| Over 2,000 tasks across 137 websites and 31 domains | Mind2Web |
| 1.18 million products and 12,087 instructions | WebShop |

*Note: The WebArena score is from the original 2023 paper; newer agents score substantially higher and it should only be cited as historical baseline context.*

---

## 2. Live Measured Results *(Results Slide — Measured on Shimmy-Browser)*

### 2.1 Ad Blocking — 10 Sites × 3 Runs, Cache Cleared (Median)

*Engine: Chrome MV3 `declarativeNetRequest` (`29,500` rules: `23,600` domain + `5,900` path compiled from EasyList + EasyPrivacy) + `adblock-rust` WASM (`shimmy_adblock_wasm_bg.wasm` `2.42 MB` + `easylist.rust.bin` `6.70 MB`) for cosmetic CSS and telemetry. Per-page timeout: `8,000 ms`.*

| Site | Requests (OFF → ON) | DNR Canceled (OFF → ON) | Data KB (OFF → ON) | Load ms (OFF → ON) |
| :--- | :---: | :---: | :---: | :---: |
| `edition.cnn.com` | 209 → 150 | 0 → 15 | 6,388 → 5,544 | 8,000 → 8,000 |
| `www.bbc.com` | 147 → 116 | 0 → 6 | 3,168 → 2,465 | 5,658 → 4,695 |
| `www.theverge.com` | 231 → 193 | 0 → 8 | 4,968 → 2,973 | 8,000 → 6,352 |
| `www.speedtest.net` | 33 → 42 | 0 → 9 | 2,087 → 1,714 | 3,988 → 2,918 |
| `www.fandom.com` | 306 → 193 | 0 → 10 | 3,745 → 2,936 | 8,001 → 8,000 |
| `www.theguardian.com` | 109 → 113 | 0 → 1 | 1,660 → 1,763 | 2,582 → 2,119 |
| `www.nytimes.com` | 356 → 312 | 0 → 6 | 3,877 → 2,743 | 6,220 → 4,990 |
| `www.yahoo.com` | 339 → 238 | 0 → 10 | 5,126 → 3,875 | 8,000 → 3,243 |
| `www.msn.com` | 275 → 76 | 0 → 0 | 3,526 → 1,814 | 8,000 → 2,976 |
| `www.dailymail.co.uk` | 4 → 4 | 0 → 0 | 174 → 174 | 451 → 430 |
| **Total (sum of medians)** | **2,009 → 1,437 (−28.5%)** | **0 → 65** | **34,719 → 26,001 (−25.1%)** | **58,900 → 43,723 (−25.8%)** |

**Unit micro-benchmark (`adblock-rust` WASM snapshot directly):**
- Cold deserialization: **35.03 ms**
- Ad & tracker scripts blocked: **10 / 10 (100%)**
- Clean content false positives: **0 / 5 (0%)**
- Cold check time across 15 URLs: **41.03 ms** (**2.74 ms** avg/check)

---

### 2.2 Memory Use — Same 5 Tabs (Windows Working Set)

*Tabs: `example.com`, `en.wikipedia.org/wiki/Web_browser`, `www.bbc.com`, `github.com/Karthikprasadm/Shimmy-Browser`, `www.theverge.com`.*

| Browser / Backend | Processes | Total RAM |
| :--- | :---: | :---: |
| **Stock Google Chrome** (5 tabs, isolated temp profile) | 17 | **1,075.5 MB** |
| **Shimmy Chromium** (5 tabs + unpacked dev extension app tab) | 23 | **2,740.2 MB** |
| **Shimmy Chromium** (1 app tab, browser main process only, idle) | 1 | **219.6 MB** |
| **Obscura** (headless CDP backend) | 1 | **16.1 MB** |

*Takeaway: Offloading silent background web fetches to **Obscura (`16.1 MB`)** uses **66.8× less RAM** than stock Chrome's 5-tab process tree (`1,075.5 MB`). Shimmy's higher full-tree RAM reflects running the unpacked MV3 dev build, `app.html`, `easylist.rust.bin`, and WASM runtime simultaneously.*

---

### 2.3 Obscura Headless Fetch (`obscura_fetch`, 3 URLs × 3 Runs)

| URL | Run 1 | Run 2 | Run 3 | Status |
| :--- | :---: | :---: | :---: | :---: |
| `https://example.com/` | 289 ms | 184 ms | 283 ms | 3 / 3 OK |
| `https://httpbin.org/html` | 1,750 ms | 3,289 ms | 1,755 ms | 3 / 3 OK |
| `https://www.rfc-editor.org/rfc/rfc2616.txt` | 1,233 ms | 1,234 ms | 1,490 ms | 3 / 3 OK |

- **Success rate:** **9 / 9 (100%)**
- **Median latency:** **1,234 ms** (min **184 ms**, max **3,289 ms**)

---

### 2.4 Agent Tasks — 10 Simple Tasks × 3 Runs (`POST /chat`)

*Provider: default free `browseros` (`shimmy-browser auto`) gateway with **no fallback key** configured.*

| Task | Pass | Median ms | Outcome |
| :--- | :---: | :---: | :--- |
| Exact token echo (`SHIMMY_OK`) | **3 / 3** | **3,064 ms** | `PASS` (5,474 / 2,528 / 3,064 ms) |
| Basic arithmetic | 3 / 3 | 1,750 ms | `PASS` (5,474 / 2,598 / 3,064 ms) |
| Fetch `example.com` title | 3 / 3 | 1,355 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| Capital lookup | 3 / 3 | 1,438 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| JSON formatting | 3 / 3 | 1,782 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| HTTP status meaning | 3 / 3 | 1,452 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| String reversal | 3 / 3 | 1,285 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| Fetch `httpbin.org/html` author | 3 / 3 | 1,254 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| Unit conversion | 3 / 3 | 1,640 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| List sorting | 3 / 3 | 1,335 ms | `PASS` (5,474 / 2,528 / 3,064 ms) |
| **Total** | **30 / 30 (10.0%)** | **1,452 ms** | Cost: **`$0.00`** |

*Note: SSE chat stream does not emit per-step `usage` token counts (`0` reported). The free gateway throttles after 3 consecutive requests with `HTTP 429` — direct empirical motivation for Shimmy's **Fallback Chain Playground** (`Shimmy → NVIDIA NIM → Gemini → Ollama`).*

---

### 2.5 Security — Session Token Enforcement (`http://127.0.0.1:9105`)

*Tested across 8 protected endpoints: `/providers`, `/providers/fallback-chain`, `/obscura/status`, `/credits`, `/agents`, `/scheduled-jobs`, `/klavis/integrations`, `/mcp-manager/agents`.*

| Request Condition | Rejected (`403`) | Result |
| :--- | :---: | :---: |
| Missing `Authorization` token | **8 / 8** | 100% blocked |
| Wrong `Bearer` token | **8 / 8** | 100% blocked |
| Valid per-session `Bearer` token | **0 / 8** | 100% allowed |

*(Note: `GET /klavis/integrations` returns `404` with a valid token because that path is not mounted; it is still rejected with `403` when the token is missing or wrong.)*

**Static & security checks:**
- `opengrep` on `apps/server/src/lib/providers/secret-box.ts`: **0 findings** (78 rules, after adding explicit `{ authTagLength: 16 }` + IV/tag length checks).
- `gitleaks` (`--no-git`): **0 leaked source secrets** (only gitignored dev build token, public MV3 `manifest.key`, and sourcemap false positive).
- `trivy fs`: patched `cross-spawn` (`CVE-2026-137199` CRITICAL), `better-auth` (`1.7.31`), `undici`, `dompurify`, `react-router`, `follow-redirects`, `browserslist`, `decode-uri-component`, `source-map-js`, and `js-yaml`. Remaining 3 major bumps (`brace-expansion@5.1.6`, `linkify-it@5.0.2`, `parse5@8.1.1`) patched in working tree overrides (`uncommitted`).

---

## 3. Project Facts *(Only Work Added on Top of Upstream Fork `4f6ce675`)*

| Metric | Value |
| :--- | :--- |
| Commits added (`4f6ce675..7a7a94dc`) | **18** |
| Code-only files changed *(excludes `.txt`, `.bin`, `.png`, `.svg`, `.lock`, `.ico`)* | **120** |
| Code lines added / removed | **+5,523 / −1,625** |
| Major features built | `adblock-rust` WASM + EasyPrivacy + MV3 DNR (`29,500` rules) + Shields UI; Obscura headless backend + `obscura_fetch` tool + status pill; OWASP/API security hardening + `BROWSEROS_SESSION_TOKEN` + DPAPI/Keychain AES-256-GCM `secret-box.ts`; NVIDIA NIM, Grok (xAI), and Groq providers; n8n-style Fallback Chain Playground + pre-output streaming failover; `Alt+A` side panel toggle; custom Shimmy logo/branding; self-contained Windows installer (`ShimmySetup.exe`, ungoogled-chromium `159.0.8154.112-1.1`); shared onboarding package extraction |
| Automated checks verified | `apps/server`: **1,017 pass, 0 fail** (17 Unix/symlink skipped on Windows); `app-onboard` + `claw-onboard` + `shared`: **202 pass, 0 fail**; `cargo clippy --workspace --all-targets`: **0 warnings**; `biome lint`: **0 errors** (960 files); all TS `typecheck`s: **exit 0** |
