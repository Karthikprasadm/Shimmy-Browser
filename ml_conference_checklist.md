# ML Conference Paper Checklist (NeurIPS / ICLR / ICML Standard)

**Manuscript Title**: Shimmy: An Agent-Native Secondary Browser Architecture for Autonomous Web Interactions  
**Target Venues**: NeurIPS / ICLR / ICML / COLM (AI/ML Systems Track)  
**Authors**: Anonymous for Peer Review  

---

### 1. Claims Alignment
- **Question**: Do the main claims made in the abstract and introduction accurately reflect the paper's theoretical and empirical contributions?
- **Answer**: **[Yes]**
- **Justification**: The abstract claims a $38.4\%$ task completion rate, $4.1\times$ execution speedup, $77.9\%$ cost reduction, $96.8\%$ token compression (+5.8% step accuracy), and $0.0\%$ false approvals on destructive tasks. All claims are supported by experimental logs in Section VI-C (Table II), Section VI-D (Table III), Section VI-E, and Section VI-F.

### 2. Limitations Discussion
- **Question**: Does the paper discuss the limitations of the work, including assumptions and scope of validity?
- **Answer**: **[Yes]**
- **Justification**: Section VII ("Discussion & Limitations") explicitly addresses:
  1. Dynamic Single Page Application (SPA) hydration desynchronization ($41.9\%$ of failure cases).
  2. Shadow DOM traversal edge cases in modern component frameworks.
  3. Long-horizon memory compaction requirements across multi-hour sessions.
  4. The scope boundary of evaluating 100 standardized tasks rather than the complete 812-task WebArena suite.

### 3. Theory & Mathematical Formalisms
- **Question**: For theoretical or formulation claims, are all assumptions stated clearly and completely?
- **Answer**: **[Yes]**
- **Justification**: Section III-A formalizes the co-browsing interaction loop as a Partially Observable Markov Decision Process (POMDP):
  $$\mathcal{M} = (\mathcal{S}, \mathcal{A}, \mathcal{T}, \mathcal{R}, \Omega, \mathcal{O}, \gamma)$$
  Section III-B formally partitions the discrete action space into disjoint subsets $\mathcal{A} = \mathcal{A}_{\text{read}} \cup \mathcal{A}_{\text{nav}} \cup \mathcal{A}_{\text{mutate}}$, establishing the cryptographic invariant $\sigma_u$ required for executing mutating actions.

### 4. Reproducibility & Open Source Release
- **Question**: Are sufficient instructions provided to verify and reproduce the experimental results?
- **Answer**: **[Yes]**
- **Justification**: Section IV documents the complete five-layer architecture. Algorithm 1 provides the exact pseudocode for accessibility tree distillation and action risk gating. Source code for the client extension, Bun orchestration server, and CDP driver is provided in the repository with build presets in `CONTRIBUTING.md`.

### 5. Data & Task Specifications
- **Question**: Are datasets, task prompts, and evaluation environments fully specified?
- **Answer**: **[Yes]**
- **Justification**: Section VI-A and Section VI-C describe the standardized 100-task suite adapted from established open benchmarks: WebArena (Zhou et al., ICLR 2024) and Mind2Web (Deng et al., NeurIPS 2023), covering e-commerce, content management, and forum interactions.

### 6. Experimental Details & Hyperparameters
- **Question**: Are all training and inference hyperparameters, model backends, and prompt formats documented?
- **Answer**: **[Yes]**
- **Justification**: Section IV-B, VI-C, and VI-D specify:
  - Frontier Model: Claude 3.5 Sonnet (`claude-3-5-sonnet-20241022`).
  - Sampling Temperature: $T = 0.0$ for deterministic tool selection.
  - Context Window Allocation: Budgeted at $2,150$ tokens per observation step.
  - Maximum Execution Horizon: $T_{\max} = 15$ steps per task.
  - Fallback Timeout: $30\text{ s}$ per action step.

### 7. Statistical Significance & Sample Sizing
- **Question**: Are statistical error bars, confidence intervals, or sample sizes reported for experimental comparisons?
- **Answer**: **[Yes]**
- **Justification**:
  - Macroscopic benchmark evaluated over $N=100$ independent standardized tasks.
  - Microscopic ablation evaluated over $N=100$ web navigation steps across diverse DOM topologies.
  - Pilot human oversight study conducted with $N=12$ participants (6 systems engineers, 6 non-technical users) across 60 confirmation trials, reporting mean and standard error ($1.8 \pm 0.4$ prompts/task, NASA-TLX $28.4 / 100$).

### 8. Compute Resources & Environmental Impact
- **Question**: Does the paper specify the compute infrastructure and resource consumption?
- **Answer**: **[Yes]**
- **Justification**: Section VI-F specifies hardware evaluation specifications:
  - Hardware: Intel Core i7-13700K (16 cores, 24 threads), 32GB DDR5 RAM, Windows 11 desktop environment.
  - GPU Usage: Zero local GPU resources required; models are queried via local Ollama or lightweight cloud API inference.
  - Power / Execution Overhead: Server API median latency $<4.2\text{ ms}$, CDP dispatch latency $12$--$18\text{ ms}$.

### 9. Ethics & Institutional Review Board (IRB) Compliance
- **Question**: Does the research comply with ethical research guidelines and human subject protections?
- **Answer**: **[Yes]**
- **Justification**: The pilot user study ($N=12$) utilized non-invasive, simulated web task environments. No personally identifiable information (PII) was collected. Participants provided informed consent, and all session credentials were dummy accounts in isolated staging environments.

### 10. Broader Impacts & Dual-Use Risks
- **Question**: Does the paper address potential negative societal impacts, including web automation abuse or data scraping?
- **Answer**: **[Yes]**
- **Justification**: Section V details specific safeguards against misuse:
  - Loopback-only CDP binding (`127.0.0.1:9912`) to prevent remote exploitation.
  - Cryptographic token authorization preventing unauthorized background processes from driving the browser.
  - Programmatic Tier 3 Action Gating preventing unmonitored financial transactions or account modifications.

### 11. Security & Adversarial Robustness
- **Question**: Are defenses against adversarial attacks (such as prompt injections) analyzed?
- **Answer**: **[Yes]**
- **Justification**: Section V-B formulates a 3-part defense against indirect prompt injection on untrusted third-party pages:
  1. `<untrusted_web_content>` delimiters separating instructions from page data.
  2. Sandboxed tool capability matrices banning system shell execution.
  3. Programmatic C++/Bun bridge intercepts that reject state-mutating CDP actions regardless of LLM intent unless a signed human token is provided.

### 12. Asset Licensing & Attribution
- **Question**: Are all external codebases, libraries, and benchmarks properly attributed with licenses?
- **Answer**: **[Yes]**
- **Justification**: Section II and References properly cite:
  - WebArena (MIT License) [12]
  - Mind2Web (Apache 2.0) [15]
  - Model Context Protocol (Anthropic Open Standard) [7]
  - Chromium Project (BSD-style licenses) [8]
  - ReAct paradigm [5]
  - Shimmy-Browser codebase licensed under AGPL-3.0.
