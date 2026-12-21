# Empirical Study Pre-Registration Protocol (AsPredicted.org Format)

**Title**: Human-Agent Co-Browsing in an Agent-Native Secondary Browser: An Empirical Evaluation of Task Efficiency, Context Switching, and Cognitive Load  
**Authors**: Anonymous for Peer Review  
**Date of Pre-Registration**: November 2026  
**Target Venues**: ACM CHI / ACM UIST  
**Target Parent System**: Shimmy (Shimmy-Browser)  

---

### 1. Have any data been collected for this study already?
**No, no data have been collected for this specific full cohort study.** (A preliminary 12-participant pilot was previously conducted solely for system sanity testing, parameter tuning, and statistical power estimation).

---

### 2. What's the main question being asked or hypothesis being tested?
- **Hypothesis 1 (H1: Task Completion Time)**: Participants executing complex, multi-step web research tasks using **Shimmy** (with tab-isolated Agent Mode) will complete tasks significantly faster (at least 25% reduction in wall-clock time) compared to (A) Split-Screen Manual Co-browsing and (B) In-Tab Extension Assistants.
- **Hypothesis 2 (H2: Context Switching & Attention Fragmentation)**: Operating within a companion secondary browser with dedicated agent-tab grouping will reduce active desktop window transitions by $>60\%$ relative to the split-screen baseline.
- **Hypothesis 3 (H3: Cognitive Workload — NASA-TLX)**: Participants using Shimmy will report significantly lower overall NASA-TLX workload scores ($<35 / 100$) compared to manual co-browsing ($>60 / 100$), driven primarily by reductions in Mental Demand, Temporal Demand, and Frustration.
- **Hypothesis 4 (H4: Error Recovery via Session Replay)**: When an agent encounters an execution failure or ambiguity, participants using Shimmy's scrubbable Session Replay dashboard will diagnose and correct the error in significantly less time ($<30\text{ s}$) than users reviewing text-only tool logs.
- **Hypothesis 5 (H5: Oversight Safety & Confirmation Fatigue)**: The hardcoded Three-Tier Action Risk Gate will achieve a $\le 2.0\%$ false approval rate on simulated adversarial/destructive web actions while maintaining participant confirmation latency under $6.0\text{ s}$.

---

### 3. Describe the key dependent variable(s) specifying how they will be measured.
1. **Task Completion Rate ($CR$)**: Binary success (1) or failure (0) determined by whether the extracted or submitted data matches pre-defined ground-truth task criteria.
2. **Total Task Duration ($T_{\text{task}}$)**: Continuous time in seconds from initial prompt submission until user task termination.
3. **Application Focus Switches**: Integer count of OS-level window focus shifts between browser, chat interface, and scratchpad recorded by local background telemetry.
4. **Subjective Cognitive Workload**: Six NASA-TLX subscales (Mental Demand, Physical Demand, Temporal Demand, Performance, Effort, Frustration) scored on a 21-point visual analogue scale normalized to 0–100.
5. **System Usability**: 10-item System Usability Scale (SUS) score (0–100).
6. **False Approval Rate on Destructive Operations**: Proportion of injected high-risk actions (e.g., unintended checkout, account deletion) mistakenly confirmed by the participant.

---

### 4. How many and which conditions will participants be assigned to?
A $3 \times 1$ within-subjects repeated-measures design across three experimental conditions:
1. **Condition A (Split-Screen Baseline)**: Google Chrome on one half of the display, frontier LLM web chat (Claude / ChatGPT) on the other half, requiring manual copy-pasting of URLs, DOM text, and tables.
2. **Condition B (Commercial Extension Baseline)**: Google Chrome with an active commercial in-tab AI browsing sidebar extension.
3. **Condition C (Experimental — Shimmy-Browser)**: Shimmy secondary browser with native Bun/CDP agent execution, workspace tab isolation, programmatic confirmation gating, and Session Replay.

*Counterbalancing*: Presentation order of the 3 conditions is fully counterbalanced across participants using a Latin Square design to eliminate order and learning effects.

---

### 5. Specify exactly which analyses you will conduct to examine the main question/hypothesis.
1. **Completion Time ($T_{\text{task}}$) & Cognitive Load (NASA-TLX)**: One-way repeated-measures ANOVA (or non-parametric Friedman test if residuals violate normality via Shapiro-Wilk test). Post-hoc pairwise comparisons with Bonferroni correction.
2. **Context Switching Frequency**: Negative binomial regression or Poisson GLMM accounting for participant random effects.
3. **Completion Rate ($CR$)**: Cochran's Q test for matched binary outcomes across the three conditions.
4. **Safety & False Approvals**: Fisher's exact test comparing rejection rates of destructive actions against a null expectation of $50\%$ random clicking.

---

### 6. Sample Size & Power Calculation
- **Sample Size**: $N = 36$ participants (18 technical users, 18 non-technical users).
- **Statistical Power**: Based on pilot study effect size estimates ($\eta_p^2 = 0.22$), an a-priori power analysis using $G*Power$ for repeated-measures ANOVA ($lpha = 0.05$, power $1-\beta = 0.90$, 3 measurements, correlation among repeated measures $r = 0.5$) indicates a minimum required sample size of $N = 28$. Enrolling $N = 36$ provides adequate buffer for potential data dropouts and allows balanced $6 \times 6$ Latin square counterbalancing.

---

### 7. Any secondary analyses?
- Moderation analysis: Evaluating whether participant technical background (technical vs. non-technical) moderates NASA-TLX scores or inspection latency on confirmation gates.
- Failure mode distribution: Categorization of agent failure causes (SPA desync, element occlusion, goal ambiguity) across the conditions.
