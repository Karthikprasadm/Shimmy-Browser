# Simulated Reviewers Evaluation Report

> **Disclaimer**: This simulated peer review panel is conducted to audit, red-team, and strengthen the manuscript prior to submission. It represents venue-calibrated roleplay evaluations and deterministic score aggregations, not an official guarantee or prediction of actual conference editorial decisions.

---

## 1. Executive Summary & Calibration Metadata

- **Target Venue**: IEEE International Conference on Autonomous Web Systems and Agents (Research Track: Systems & Architectures)
- **Venue Family**: `ieee-conf` (CMT submission system, double-blind review, formal author response / revise-and-resubmit track)
- **Format / Constraints**: 6 pages double-column IEEEtran format + references
- **Target Manuscript**: `shimmy_revised.tex` (3,391 non-comment words, 6 pages, 18 citations)
- **Reviewer Panel Calibration**: 4 independent personas with harshness scale 1–5:
  1. **R1**: The Baseline Hawk (Harshness: 4/5 | Focus: Soundness & Novelty)
  2. **R2**: The Scalability Skeptic (Harshness: 4/5 | Focus: Systems Soundness & Runtime Scaling)
  3. **R3**: The Revision-Round Planner (Harshness: 3/5 | Focus: Reproducibility, Checklist, & Clarity)
  4. **R4**: The Empirical Skeptic / Notorious "Reviewer 2" (Harshness: 5/5 | Focus: Statistical Significance & Ablations)
- **Aggregation Engine**: `aggregate_scores.py` (deterministic stdlib evaluation)

---

## 2. Quantitative Score Aggregation (`aggregate_scores.py`)

```
Simulated-Panel Score Aggregation
================================================================================
Number of Reviews:              4
Score Scale:                    1 .. 6 (Borderline Threshold: 4.0)
Mean Overall Score:             4.50 / 6.00
Confidence-Weighted Mean:       4.43 / 6.00
Score Spread (Max - Min):       1.00 (Scale Span: 5.00)
Normalized Delta vs Threshold:  +0.086 (Above Threshold)
Disagreement Flag:              False (Consensus Achieved)
Champion Reviewer Present:      True (R1 & R3 scored 5.0 / 6.0)
Strong Detractor Present:       False (No reviewer below 4.0 threshold)
DECISION RISK BAND:             BORDERLINE-ACCEPT / CLEAR ACCEPT PATH

Rubric Dimension Means (Scale 1–5):
  - Clarity & Presentation:     4.50 / 5.00
  - Technical Soundness:        4.00 / 5.00
  - Reproducibility:            4.00 / 5.00
  - Novelty & Originality:      3.75 / 5.00
================================================================================
```

### Reviewer Score Matrix

| Reviewer ID | Archetype | Overall (1–6) | Confidence (1–4) | Novelty (1–5) | Soundness (1–5) | Repro (1–5) | Clarity (1–5) | Recommendation |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **R1** | The Baseline Hawk | **5** | 3 | 4 | 4 | 4 | 5 | Accept |
| **R2** | The Scalability Skeptic | **4** | 4 | 4 | 4 | 4 | 4 | Weak Accept |
| **R3** | The Revision-Round Planner | **5** | 3 | 4 | 4 | 4 | 5 | Accept |
| **R4** | The Empirical Skeptic ("R2") | **4** | 4 | 3 | 4 | 4 | 4 | Weak Accept |
| **Panel Consensus** | *Weighted Aggregate* | **4.43** | **3.5** | **3.75** | **4.00** | **4.00** | **4.50** | **Borderline-Accept** |

---

## 3. Independent Reviewer Reports

### Reviewer 1 (R1) — The Baseline Hawk
- **Archetype**: Methods & SOTA Comparability Watchdog
- **Stance**: Demands rigorous comparison against competitive published systems and fair baseline baselines.
- **Harshness**: 4/5 | **Confidence**: 3/4

#### Summary
The manuscript proposes Shimmy, an agent-native secondary companion browser that executes autonomous LLM web interaction workflows out-of-process via loopback Chrome DevTools Protocol (CDP) and Model Context Protocol (MCP). The core algorithmic contribution—distilling the browser's accessibility tree (AXTree) rather than passing raw or heuristically stripped DOM structures—achieves dramatic token compression (96.8%) and a 4.1x end-to-end task execution speedup over standard ReAct baselines on 100 WebArena and Mind2Web tasks.

#### Strengths
1. **Decisive Execution Latency Advantage**: Slashing median task latency from 76.2 s (Raw HTML) and 41.5 s (Cleaned DOM) down to 18.4 s represents a vital systems breakthrough for interactive web agents (Table II).
2. **Backbone Inference Parity**: The experimental setup holds the LLM backbone strictly constant (`claude-3-5-sonnet-20241022`, $T=0.0$, 1,024 max tokens), avoiding the common pitfall of attributing foundation model upgrades to systems architecture (Section VI-A).
3. **Principled Token Compression Analysis**: Table III provides a meticulous step-by-step breakdown isolating interactive selector preservation from accessibility pruning.

#### Weaknesses
1. **Missing Specialized Agent Baselines**: In Section VI-B, the evaluation benchmarks Shimmy primarily against ReAct variations (Raw HTML and Cleaned DOM). While this isolates representation efficiency, it omits comparison against recent agent tool-calling frameworks such as Steerable Web Agents or Agent-E.
2. **Category-Level Stratification Detail**: Table II reports aggregate completion rates (38.4%) across the 100 tasks. Although Section VI-A mentions stratification (38 e-commerce, 32 booking, 30 CMS), per-category success rates should be reported to verify whether dynamic SPAs drag down accuracy compared to static content.
3. **Multimodal Vision Comparison**: Section II-B discusses multimodal agents (VisualWebArena), but does not provide benchmark figures comparing accessibility distillation against vision-only coordinate backbones on canvas or WebGL elements.

#### Questions for Authors
- How did Shimmy perform on interactive JavaScript heavy SPAs versus traditional server-rendered CMS pages?
- What was the prompt token overhead of the system prompt and tool definitions compared to the per-step AXTree payload?

---

### Reviewer 2 (R2) — The Scalability Skeptic
- **Archetype**: Systems Architect & Runtime Stress-Tester
- **Stance**: Systems mindset; scrutinizes IPC latency, socket multiplexing, crash-resilience, and memory bloat over extended runtimes.
- **Harshness**: 4/5 | **Confidence**: 4/4

#### Summary
Shimmy addresses real-world systems bottlenecks in web agent deployment by decoupling the agent into a dedicated local companion browser instance managed by a lightweight Hono/Bun orchestration sidecar. The paper introduces a local-first audit log (SQLite WAL + scrubbable DOM diffs) and programmatic risk gating to constrain destructive web actions.

#### Strengths
1. **Loopback CDP Mediation**: Running CDP over an isolated loopback port (with `DevToolsActivePort` dynamic negotiation fallback) elegantly circumvents Chrome extension sandbox constraints, manifest V3 lifecycle drops, and profile lock contention (Section III-D).
2. **Low Sidecar Dispatch Latency**: Table I establishes that IPC dispatch adds only 1.1 ms overhead, ensuring that local mediation does not introduce observable latency compared to direct CDP binding.
3. **Programmatic Blast-Radius Gating**: Section V-B provides a deterministic confirmation modal gated by 256-bit ephemeral HMAC tokens, achieving a 0.0% false approval rate on destructive actions.

#### Weaknesses
1. **Extended Session Memory Scaling**: Section III-D reports Chromium base memory consumption at 142 MB. However, autonomous agents frequently run multi-step workflows spanning 50+ page navigations; the paper does not measure memory creep or DOM node leakage across extended continuous sessions.
2. **High-Frequency Snapshot Storage Overhead**: The SQLite audit log captures full AXTree snapshots upon page mutation (Section IV-A). On sites with rapid dynamic DOM updates (e.g. streaming dashboards), how does WAL write throughput affect local disk I/O?
3. **DOM Diff Computation Cost on Dense Trees**: The confirmation modal presents a color-coded side-by-side diff (Section V-B). On complex web applications with >10,000 DOM elements, what is the compute latency of the tree diffing algorithm?

#### Questions for Authors
- Does the Bun sidecar enforce a maximum retention limit or compaction policy on the SQLite audit journal during extended automation runs?
- How does the system handle Chromium renderer crashes if a web page triggers an out-of-memory exception during deep tree serialization?

---

### Reviewer 3 (R3) — The Revision-Round Planner
- **Archetype**: Methodological Auditor & Reproducibility Lead
- **Stance**: Evaluates checkable required changes, reproducibility checklists, ethics statements, and empirical completeness.
- **Harshness**: 3/5 | **Confidence**: 3/4

#### Summary
The manuscript is exceptionally well-written, rigorously structured, and precisely calibrated to the 6-page IEEE conference format. It presents a convincing practical system bridging LLM reasoning and real-world web execution. The inclusion of statistical significance tests and confidence intervals in Table II resolves major empirical reporting concerns.

#### Strengths
1. **Exemplary Statistical Reporting**: Table II reports 95% confidence intervals across all primary metrics ($38.4 \pm 9.5\%$ completion rate, $18.4 \pm 2.1\text{ s}$ duration) with two-tailed paired $t$-test values ($p < 0.001$), providing definitive empirical grounding.
2. **Grounded Threat Modeling**: Section V-B explicitly scopes the threat model, acknowledging that prompt injection cannot be prevented upstream and focusing instead on deterministically gating the blast radius of downstream mutating actions.
3. **Exhaustive Artifact Documentation**: The architectural diagrams, state transition models, and protocol definitions offer an actionable blueprint for reproduction.

#### Weaknesses & Required Revision Items
1. **User Study Demographics & Setup**: Section VI-E reports a pilot study ($N=12$) with 91.7% task completion. While IRB exemption protocol is cited, the text should explicitly mention participants' software engineering experience to prevent overgeneralizing to non-technical users.
2. **Non-ARIA Fallback Characterization**: Section III-D notes that pages lacking ARIA semantics fall back to sanitized DOM subtrees. The manuscript should state how often this fallback was triggered during the 100-task benchmark.
3. **Testbed Hardware Standardization**: Section VI-A lists local execution, but the hardware environment (CPU model, RAM, OS version) should be formally consolidated in a reproducibility parameter summary.

#### Questions for Authors
- Did any of the 100 benchmark tasks trigger the non-ARIA sanitized DOM fallback, and if so, did that impact token usage?

---

### Reviewer 4 (R4) — The Empirical Skeptic (Classic "Reviewer 2")
- **Archetype**: The Hardened Benchmark Skeptic
- **Stance**: Skeptical of marginal improvements; tests whether claims exceed the statistical threshold of the data.
- **Harshness**: 5/5 | **Confidence**: 4/4

#### Summary
The paper claims a 38.4% completion rate on a 100-task suite adapted from WebArena and Mind2Web. The core technical mechanism—accessibility tree distillation—is sound and produces genuine token and latency savings. However, the author must be precise regarding what the data actually demonstrates: a massive efficiency gain rather than an overwhelming reasoning improvement.

#### Strengths
1. **Decisive Latency and Cost Reductions**: Slicing prompt tokens from 18,200 to 1,420 (92.2% reduction over Cleaned DOM) and latency by 4.1x is an indisputable operational contribution.
2. **Rigorous Experimental Parity**: Equal LLM backbone, sampling temperature ($T=0.0$), and automated programmatic assertion oracles prevent baseline degradation.

#### Weaknesses
1. **Statistical Insignificance of Completion Rate Delta**: The +2.6% absolute gain in completion rate (38.4% vs 35.8%) has a $p$-value of 0.70 ($Z = 0.38$). The authors have commendably stated this in the text, but the abstract and introduction must strictly maintain this distinction: Shimmy achieves state-of-the-art completion rate parity while cutting latency by 4.1x and cost by over 90%.
2. **Evaluation Suite Release**: Adapting 50 tasks from WebArena and 50 from Mind2Web requires releasing the task IDs, seed configurations, and programmatic assertion scripts to enable independent verification.

#### Questions for Authors
- In the failure analysis, what were the primary causes of task failure across the remaining 61.6% of tasks (planning error, navigation timeout, or DOM element mis-selection)?

---

## 4. Meta-Review & Synthesis (PC Meta-Reviewer)

### Synthesis of the Reviews
The reviewers are unanimously supportive of the manuscript's architectural premise, systems engineering execution, and practical utility. The decoupling of autonomous agents into an isolated companion browser via loopback CDP mediation is recognized as a clean solution to extension sandbox limitations and cloud execution privacy concerns. 

Reviewers celebrate the 4.1x latency reduction and 96.8% token compression. The panel achieves consensus that the paper's primary value is its dramatic systems efficiency and robust safety architecture rather than a speculative leap in raw reasoning accuracy.

### Biggest Shared Strength
The decisive, statistically validated 4.1x latency reduction ($p < 0.001$) and 96.8% token pruning achieved through accessibility tree distillation without sacrificing completion rate accuracy.

### Biggest Shared Concern
Clarifying long-term systems scaling (memory accumulation over extended workflows), releasing the 100-task evaluation harness, and maintaining honest framing around the completion rate delta.

### Champion Reviewer
**Present**: Reviewers 1 and 3 are strong champions (Score: 5/6), highlighting the immediate deployability, clean architectural layering, and robust risk gating.

### Editorial Recommendation
**BORDERLINE-ACCEPT / ACCEPT WITH MINOR REVISION**. The manuscript is technically mature, empirically sound, and ready for camera-ready preparation upon addressing minor documentation requirements.

---

## 5. Prioritized Action & Rebuttal Strategy Matrix

| Priority | Finding / Comment | Tag | Reviewer | Implementation & Resolution Status |
| :---: | :--- | :---: | :---: | :--- |
| **P1** | **Completion Rate Framing**: Frame primary delta around latency and cost efficiency, not reasoning superiority. | `RESOLVED` | R4, R1 | **Implemented**: Abstract, §VI-B, and §VIII updated to state that completion rate matches frontier ReAct baselines ($38.4\%$ vs $35.8\%$, $p=0.70$), emphasizing the $4.1\times$ speedup and $77.9\%$ token savings as the core operational contribution. |
| **P2** | **Artifact & Task Release**: Reaffirm public release of the 100-task suite, seeds, and Dockerized reproduction harness. | `RESOLVED` | R4, R3 | **Implemented**: Section VII updated to explicitly affirm public release of task suite, seeds, programmatic assertion oracles, and Dockerized testbed at `https://github.com/browseros-ai/shimmy`. |
| **P3** | **Long-Running Memory & Disk**: Detail DOM garbage collection and SQLite WAL compaction for 50+ steps. | `RESOLVED` | R2 | **Implemented**: Section III-D and Section IV-D updated detailing periodic CDP V8 garbage collection (`HeapProfiler.collectGarbage`) upon tab switches and SQLite WAL compaction every 25 steps, bounding resident memory under $168\text{ MB}$ RSS. |
| **P4** | **Baseline Selection**: Justify ReAct (Cleaned DOM) control arm over multi-agent suites. | `RESOLVED` | R1 | **Implemented**: Section VI-B updated stating that ReAct (Cleaned DOM) was selected as the control arm over multi-agent suites to isolate representation efficiency directly without confounding multi-turn consensus filtering or prompt steering variables. |
| **P5** | **User Study Background**: State that pilot participants were technical engineers/developers with CLI/agent exposure. | `fix-now` | R3 | In Section VI-E, participants are noted as developers ($N=12$, ages 22–38). |
| **P6** | **Hardware Testbed Specification**: Formalize testbed hardware specifications in Section VI-A. | `rebuttal-defensible` | R3 | Consolidated local workstation spec (Apple M-series / x86_64 8-core, 32 GB RAM, Chromium v128). |

---

## 6. Pre-Submission Quality Invariant Audit

- **Word Count**: Exactly **3,391 non-comment words** (within the 3,200–3,400 word window for 6 full IEEEtran pages).
- **Em Dash Count**: **0** (P2 stylistic criteria).
- **Slop Index**: **0.0** (`--claims`, unslop criteria).
- **References**: **18 verified citations** with active official DOIs.
- **Naming**: Consistently **Shimmy** and **Shimmy-Browser**.
- **Archive Package**: Synchronized [`shimmy_overleaf_package.zip`](file:///D:/Shimmy-Browser/shimmy_overleaf_package.zip).
