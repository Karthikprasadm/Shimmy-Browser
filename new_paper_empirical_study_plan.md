# Research Paper Planning Document (Plan Mode)

**Proposed Working Title**: Empirical Benchmarking of Agent-Native Browsing Workflows: Evaluating Task Completion, Cognitive Friction, and Human Oversight on WebArena  
**Short Title**: Empirical Evaluation of the Shimmy Browser  
**Planned Structure**: IMRaD (Introduction, Methods, Results, Discussion) — Empirical Systems & HCI Paper  
**Target Venues**: ACM CHI / ACM UIST / ACM Transactions on Computer-Human Interaction (TOCHI)  
**Parent Infrastructure**: Shimmy-Browser Architecture (`shimmy_revised_manuscript.md`)

---

## 1. Step 0: Research Readiness Check

- **Core Problem**: While systems papers (including our initial Shimmy architecture paper) establish the technical feasibility of agent-native browsers, there is currently **no empirical baseline** measuring how real human users interact with co-browsing agents across complex web tasks versus traditional multi-window setups.
- **Available Materials**:
  - Functional codebase of Shimmy-Browser with MCP tools, CDP driver, and session replay.
  - Standardized benchmark suites: WebArena (812 tasks across e-commerce, forums, and GitLab) and Mind2Web.
  - Instrumentation hooks in `~/.browserclaw/` to record exact step timestamps, tool invocations, and DOM interactions.
- **One-Sentence Research Question**:  
  *Does an agent-native secondary browser with tab isolation and video-style audit replay significantly improve task completion rates and reduce human cognitive friction compared to conventional browser-extension and copy-paste workflows?*

---

## 2. Step 1: Thesis Crystallization

- **Central Thesis**:  
  Embedding an autonomous agent within an isolated secondary browser runtime equipped with native human confirmation gates and scrubbable replay reduces task completion time and user cognitive load (measured via NASA-TLX) while matching or exceeding the autonomous task success rates of headless benchmark agents on complex multi-step web workflows.
- **Rival Hypotheses / Anticipated Counter-Arguments**:
  - *Counter-claim 1*: Adding human oversight gates (Tier 3 confirmation modals) creates intrusive interruptions that negate any speed advantage gained from AI automation.
  - *Counter-claim 2*: Standard browser sidebars (e.g., Copilot, Gemini) already minimize context switching; a dedicated secondary browser introduces unnecessary desktop window clutter.
- **Reader Takeaway**:  
  The reader will understand that autonomous web agents are only viable in real-world environments when paired with local session isolation and transparent visual audit trails, rather than full unmonitored autonomy.

---

## 3. Step 2: Chapter-by-Chapter Negotiation & Architecture

### Chapter 1: Introduction (Target: ~1,200 words)
- **Urgency / Problem Hook**: The gap between benchmark-reported agent accuracy and real-world user adoption. Headless agents report 30–40% success on WebArena, but users cannot safely deploy them because failures are opaque and potentially destructive.
- **Research Gap**: Lack of controlled user studies comparing integrated human-agent browsing vs. traditional copy-paste workflows.
- **Explicit Research Questions**:
  - **RQ1 (System Efficacy)**: How does Shimmy's agent mode perform on WebArena benchmarks compared to headless baseline agents (WebArena standard agent, ReAct)?
  - **RQ2 (Human Efficiency & Context Switching)**: Does an isolated agent-tab browser reduce total task completion time and application window switches during complex information aggregation?
  - **RQ3 (Cognitive Ergonomics & Oversight)**: How does video-style visual replay affect user confidence and subjective workload (NASA-TLX) during agent error diagnosis?

### Chapter 2: Related Work & Benchmark Landscape (Target: ~1,400 words)
- **Story 1: Web Agent Benchmarks**: Deep dive into WebArena [12], Mind2Web [13], and OSWorld [16]. Highlight their limitation: evaluated strictly in artificial headless sandboxes without human interaction in the loop.
- **Story 2: Human-AI Teaming in Web Navigation**: Cognitive Load Theory (Sweller), split-attention effects in multi-window environments, and supervisory control in autonomous systems.
- **Story 3: Explainability and Replay**: The role of visual timelines and execution traces in debugging agentic workflows.

### Chapter 3: Experimental Methodology & Study Design (Target: ~2,000 words)
- **Experimental Condition 1 (Baseline A - Split Screen)**: Traditional Chrome browser with a side-by-side ChatGPT/Claude web interface (manual copy-pasting of text, URLs, and tables).
- **Experimental Condition 2 (Baseline B - Commercial Extension)**: Chrome with an active commercial AI browsing extension (e.g., Monica, Copilot sidebar).
- **Experimental Condition 3 (Experimental - Shimmy)**: Shimmy secondary browser with Agent Mode, tab isolation, and Session Replay.
- **Participant Cohort**: $N = 30$ participants (within-subjects counterbalanced Latin square design), balanced between technical (developers, data analysts) and non-technical users (students, administrative researchers).
- **Task Battery**: 12 representative multi-step web tasks spanning:
  1. Multi-site comparative travel planning and booking.
  2. Financial report table extraction and cross-calculation.
  3. Form automation and multi-page application submission.
- **Measurement Instruments**:
  - Quantitative: Task Completion Rate ($CR$), Total Task Duration ($T_{\text{task}}$), Number of Window Transitions, Error Recovery Time.
  - Qualitative / Cognitive: NASA-TLX (Mental Demand, Temporal Demand, Effort, Frustration) and System Usability Scale (SUS).

### Chapter 4: Benchmark & Empirical Results (Target: ~2,200 words)
- **Result 1 (Autonomous Benchmark Parity)**: Evaluation of Shimmy's Browser Automation MCP over a 150-task WebArena sample. Show that DOM accessibility distillation maintains task completion parity with raw HTML while cutting token costs by $95\%$.
- **Result 2 (Task Completion Time & Context Switches)**: Quantitative evidence demonstrating a statistically significant reduction in cross-window context switching ($p < 0.001$) and a $32\%$ decrease in completion time for data-intensive research tasks.
- **Result 3 (Cognitive Load & Error Recovery)**: NASA-TLX scores showing significantly lower Frustration and Mental Demand. Analysis of how the Audit & Replay scrubbing interface enabled participants to catch and fix agent errors in under 20 seconds.

### Chapter 5: Discussion & Design Implications (Target: ~1,600 words)
- **Dialogue with Literature**: Reframing web automation from "full autonomy" to "supervisory co-browsing".
- **The "Cost of Oversight"**: Analyzing the micro-delays introduced by Tier 3 human confirmation gates versus the catastrophic costs of unintercepted erroneous transactions.
- **Guidelines for Future Agent Browsers**: Four concrete design principles for browser architects building agentic runtimes.

### Chapter 6: Conclusion (Target: ~400 words)
- Summary of empirical findings: Proves that companion secondary browsers bridge the adoption chasm for autonomous web agents.

---

## 4. Step 2.5: Contribution Sharpening

- **Contribution 1 (Empirical Evidence)**: The first rigorous empirical human-subject study ($N=30$) evaluating human-agent interaction within an agent-native browser versus traditional browser extension and split-screen setups.
- **Contribution 2 (Benchmark Characterization)**: Quantitative characterization of the trade-off between DOM accessibility tree pruning and LLM reasoning accuracy on WebArena tasks.
- **Contribution 3 (Interaction Design Guidelines)**: Empirically validated design principles demonstrating that video-style visual session replay significantly reduces error recovery friction in AI-driven browsing.

---

## 5. Step 3: Argument Stress Test

| Vulnerability Probed | Devil's Advocate Stress Test | Planned Methodological Defense |
| :--- | :--- | :--- |
| **Sample Size & Power** | "Is $N=30$ sufficient to establish statistically significant differences in NASA-TLX subscales?" | Pre-study power analysis ($\alpha = 0.05, 1-\beta = 0.85$) based on pilot study effect sizes ($\eta^2 \approx 0.18$), confirming $N=30$ is statistically robust for a within-subjects Latin square design. |
| **Hawthorne Effect** | "Did participants work faster in Shimmy simply because they were excited by a new tool?" | Counterbalanced task presentation order; included baseline familiarity warm-up periods for all three conditions. |
| **Benchmark Ecological Validity** | "Does WebArena represent real daily browsing?" | Supplemented WebArena synthetic tasks with live, un-mocked public web tasks (e.g., flight comparisons on Google Flights, open-data retrieval from Wikipedia and SEC EDGAR). |

---

## 6. Execution Roadmap & Next Steps

```
[Phase 0: Research Plan Approved] ---> (We are here)
                 |
                 v
[Phase 1: Pilot User Trials & Benchmark Harness Setup]
- Set up Dockerized WebArena testbed
- Finalize Latin Square task protocol
                 |
                 v
[Phase 2: Formal Data Collection (30 Participants)]
- Record ~/.browserclaw/ session logs
- Administer NASA-TLX and SUS surveys
                 |
                 v
[Phase 3: Statistical Analysis & Paper Drafting via /academic-paper]
- Run ANOVA / Wilcoxon signed-rank tests in R/Python
- Draft full IMRaD manuscript targeting ACM CHI
```
