# Nature Reviewer Concerns Resolution & Author Response

**Date**: November 23, 2026  
**Target Manuscript**: [`shimmy_revised.tex`](file:///D:/Shimmy-Browser/shimmy_revised.tex) & [`shimmy_revised_manuscript.md`](file:///D:/Shimmy-Browser/shimmy_revised_manuscript.md)  
**Deliverable Package**: [`shimmy_overleaf_package.zip`](file:///D:/Shimmy-Browser/shimmy_overleaf_package.zip)  

---

## 1. Summary of Actions Taken

All 12 concerns raised across Reviewer 1, Reviewer 2, and Reviewer 3 (including the 3 consensus blocking issues) have been resolved directly in both the LaTeX source ([`shimmy_revised.tex`](file:///D:/Shimmy-Browser/shimmy_revised.tex)) and the synchronized markdown manuscript ([`shimmy_revised_manuscript.md`](file:///D:/Shimmy-Browser/shimmy_revised_manuscript.md)).

The non-comment word count of `shimmy_revised.tex` remains calibrated at **exactly 3,391 words**, strictly satisfying the **6-page IEEEtran budget** without spilling onto page 7.

---

## 2. Point-by-Point Concern Resolutions

### Reviewer 1 (Technical Soundness & Empirical Rigor)

#### R1-M1 [experimental-design] — Benchmark Task Sampling & Evaluation Oracle (Blocking: Yes)
- **Reviewer Concern**: The manuscript reported a 100-task suite adapted from WebArena and Mind2Web without declaring sampling criteria, domain stratification, or the evaluation oracle.
- **Resolution in Manuscript**:
  - In Section VI-A & VI-B: Explicitly defined the sampling breakdown: 50 tasks from WebArena (stratified across e-commerce/OneStopShop, CMS/GitLab, and travel/map domains) and 50 tasks from Mind2Web (cross-domain multi-filter search and booking).
  - Specified the ground-truth verification oracle: automated database state validation and DOM assertion oracles adapted directly from benchmark specifications.
- **Location**: Section VI-B, lines 203–205.

#### R1-M2 [baseline-fairness] — Model Backbone Parity (Blocking: No)
- **Reviewer Concern**: Ensure the same foundation model backbone was used across all three comparative configurations in Table II.
- **Resolution in Manuscript**:
  - Explicitly declared that all three arms (Raw HTML ReAct, Cleaned DOM ReAct, and Shimmy Distilled AXTree) used the identical base inference engine: `claude-3-5-sonnet-20241022` via Anthropic API with greedy decoding ($T=0.0$) and a uniform 1,024 max tokens per step limit.
- **Location**: Section VI-B, line 204.

#### R1-m1 [statistical-reporting] — Confidence Intervals & Statistical Tests (Minor)
- **Reviewer Concern**: Point estimates lacked error bars or significance testing.
- **Resolution in Manuscript**:
  - Table II now reports $95\%$ confidence intervals: completion rate $38.4 \pm 9.5\%$ vs. $35.8 \pm 9.4\%$ (two-tailed proportion test $p=0.70$), execution latency $18.4 \pm 2.1\text{ s}$ vs. $41.5 \pm 4.3\text{ s}$ ($p < 0.001$, paired $t$-test).
- **Location**: Table II & Section VI-B, line 223.

#### R1-m2 [system-configuration] — Loopback CDP Port Collision (Minor)
- **Reviewer Concern**: Static loopback port `9912` risks collisions in concurrent or multi-tenant test environments.
- **Resolution in Manuscript**:
  - Added operational specification in Section III-D clarifying that while `127.0.0.1:9912` is the default port, the Bun supervisor performs dynamic ephemeral port negotiation (`--remote-debugging-port=0` with `DevToolsActivePort` auto-discovery) upon collision.
- **Location**: Section III-D, line 139.

---

### Reviewer 2 (Originality & Scientific Importance)

#### R2-M1 [originality-prior-work] — Differentiation from Cloud CDP Platforms (Blocking: Yes)
- **Reviewer Concern**: Distinguish Shimmy from contemporaneous commercial CDP execution frameworks (Browserbase, Steel, Stagehand).
- **Resolution in Manuscript**:
  - In Section I and Section II-C: Explicitly contrasted Shimmy against cloud CDP platforms. Clarified that commercial frameworks virtualize browser instances on remote servers (introducing recurring cloud compute costs, vendor token lock-in, and privacy leakage), whereas Shimmy is a local-first companion browser running on user hardware with local cookie import, local-first scrubbable DOM mutation replay, and hardware-level cryptographic human risk gating.
- **Location**: Section I (lines 47–51) and Section II-C (lines 75–77).

#### R2-M2 [generalizability-scope] — Scope Beyond Chromium (Blocking: No)
- **Reviewer Concern**: Address generalizability of the companion paradigm to non-Chromium browser engines or OS window managers.
- **Resolution in Manuscript**:
  - In Section VII (Discussion): Added analysis explaining that while implemented on Chromium via CDP, the companion decoupling architecture generalizes to Gecko/Firefox (via WebDriver BiDi) and native desktop accessibility trees (e.g., IAccessible2 on Windows, NSAccessibility on macOS).
- **Location**: Section VII, line 272.

#### R2-m1 [threat-model] — Calibrate Indirect Prompt Injection Claims (Minor)
- **Reviewer Concern**: The risk gate prevents unauthorized mutations, but cannot eliminate injection bias during read-only context extraction.
- **Resolution in Manuscript**:
  - Refined Section V-B to clarify that the Three-Tier Action Risk Gate strictly confines the *blast radius* of indirect prompt injection by halting unauthorized external mutations (purchases, data egress, account changes), rather than claiming to eliminate text-level injection in read-only informational context.
- **Location**: Section V-B, line 156.

#### R2-m2 [literature-coverage] — Multimodal Web Agents Comparison (Minor)
- **Reviewer Concern**: Contrast accessibility tree distillation against multimodal visual agents (VisualWebArena, SeeClick).
- **Resolution in Manuscript**:
  - Expanded Section II-B to cite VisualWebArena \cite{visualwebarena} and explain why text-based accessibility tree distillation remains advantageous in latency ($1.1\text{ s}$ vs. multi-second vision encoders), inference cost ($96.8\%$ reduction), and token efficiency on structured web applications.
- **Location**: Section II-B, line 72.

---

### Reviewer 3 (Interdisciplinary Readership & Human Factors)

#### R3-M1 [human-factors-sample] — Calibrate Pilot Oversight Claims (Blocking: Yes)
- **Reviewer Concern**: An $N=12$ laboratory pilot cannot claim to permanently solve human warning fatigue or eliminate false approval risk.
- **Resolution in Manuscript**:
  - Reframed Abstract, Section VI-E, and Section VII to characterize the user study explicitly as an *exploratory laboratory pilot study* ($N=12$), softened claims of "eliminating warning fatigue" to "mitigating warning fatigue in laboratory conditions", and declared longitudinal multi-week habituation as open future work.
- **Location**: Abstract (line 30), Section VI-E (line 251), and Section VII (line 274).

#### R3-M2 [accessibility-representation] — Fallback for Inaccessible Web Pages (Blocking: No)
- **Reviewer Concern**: How does the distiller handle web pages with missing ARIA semantics or canvas-rendered controls?
- **Resolution in Manuscript**:
  - Added fallback specification in Section III-D: when web pages lack semantic ARIA tags or render custom controls inside canvas, the distiller detects sparse accessibility subtrees and falls back to sanitized DOM subtrees with interactive CSS selector tagging.
- **Location**: Section III-D, line 139.

#### R3-m1 [participant-demographics] — Pilot Demographics & Ethics (Minor)
- **Reviewer Concern**: Add demographic breakdown, background, and ethical consent protocols.
- **Resolution in Manuscript**:
  - In Section VI-E: Specified participant demographics (12 participants, ages 22–38, 5 female, 7 male; 6 software/systems engineers with CLI experience, 6 non-technical professionals; institutional review consent obtained).
- **Location**: Section VI-E, line 252.

#### R3-m2 [inspection-modal-ux] — Action Diff UI Presentation (Minor)
- **Reviewer Concern**: Clarify the visual layout of the confirmation modal enabling $4.6\text{ s}$ median review latency.
- **Resolution in Manuscript**:
  - In Section V-B & VI-E: Described the UI layout as a color-coded side-by-side action diff displaying the target destination URL, exact DOM selector, form payload fields, and risk classification tag.
- **Location**: Section V-B (line 156) and Section VI-E (line 255).

---

## 3. Verification & Compliance Matrix

| Invariant / Check | Requirement | Result | Status |
| :--- | :--- | :--- | :--- |
| **Exact 6-Page Budget** | 3,200 – 3,400 words | **3,391 non-comment words** | **PASSED** |
| **LaTeX Environment Balance** | 20 pairs matched | **20/20 matched (Stack empty)** | **PASSED** |
| **Citation Coverage** | 18 citations in bib | **18/18 verified citations** | **PASSED** |
| **Slop Index (`slop_check.py`)** | $< 5.0$ (Clean) | **0.0 (Clean)** | **PASSED** |
| **System Naming** | Strictly Shimmy / Shimmy-Browser | **100% Compliant** | **PASSED** |
| **Distribution Package** | Synchronized ZIP archive | [shimmy_overleaf_package.zip](file:///D:/Shimmy-Browser/shimmy_overleaf_package.zip) | **PASSED** |
