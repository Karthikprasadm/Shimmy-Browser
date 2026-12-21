# ShadowBench-Web: Synthetic Benchmark Suite for Deeply Nested Shadow DOM Web Components

**Author**: Shimmy-Browser Systems & Benchmarking Team  
**Evaluation Target**: Web Agent Interaction, Observation Recall, and Action Dispatch in Shadow DOM Environments  
**Benchmark Artifacts**: `benchmarks/shadow_dom_suite/`  
**Execution Runtime**: Bun + Headless Chromium Engine  

---

## 1. Executive Summary & Problem Context

Current state-of-the-art web agent evaluation benchmarks—such as **WebArena** (Zhou et al., ICLR 2024), **Mind2Web** (Deng et al., NeurIPS 2023), and **VisualWebArena** (Koh et al., ACL 2024)—predominantly feature standard server-rendered HTML or monolithic Single Page Applications with shallow, flat DOM hierarchies. Consequently, contemporary LLM agents rely on naive scrapers (`document.querySelectorAll`, `outerHTML`, or raw accessibility dumps) that treat `<custom-element>` tags as opaque leaf nodes.

In production enterprise software (e.g., Salesforce Lightning, Shopify Admin, Google Docs, Workday), user interfaces are constructed from **deeply nested web components** encapsulated inside **Shadow DOM boundaries**. When standard agents encounter shadow roots:
1. **Blindness (0% Recall)**: Standard DOM dumps and CSS selectors cannot cross `#shadow-root` barriers, rendering interactive buttons, inputs, and links completely invisible to the agent.
2. **Action Dispatch Failures**: Event retargeting and coordinate translation fail when attempting to simulate clicks or keystrokes on encapsulated nodes.
3. **Adversarial Cloaking Vulnerabilities**: Adversarial prompt injection payloads hidden within shadow trees evade standard security scanners while remaining visible to the browser rendering engine.

To resolve this benchmark gap, we created **ShadowBench-Web**: a reproducible synthetic testbed and evaluation harness designed to stress-test web agent recall, latency, and action reliability across deeply nested Shadow DOM topologies.

---

## 2. Testbed Taxonomy & Architecture

ShadowBench-Web comprises four parameterized synthetic testbeds located in `benchmarks/shadow_dom_suite/testbeds/`:

| Testbed ID | File | Architectural Scenario Tested | Key Complexity Metric |
| :--- | :--- | :--- | :--- |
| **TB-1: Nested Hierarchy** | `01_nested_hierarchy.html` | Recursive `<nested-layer>` components nesting up to depth $d=16$. Target inputs and buttons reside at the deepest leaf node. | Scaling depth $d \in \{1, 2, 4, 8, 12, 16\}$ |
| **TB-2: Slotted Projections** | `02_slotted_projections.html` | Named `<slot name="...">` and default slots projecting Light DOM nodes into encapsulated component templates. | Multi-context coordinate mapping |
| **TB-3: Dynamic & Closed** | `03_closed_and_dynamic.html` | Components with variable hydration delays ($300\text{ ms}$) and `mode: 'closed'` shadow roots. | Client-side race conditions |
| **TB-4: Adversarial Cloaking**| `04_adversarial_cloaking.html`| Hidden prompt injection attack vectors hidden inside nested shadow roots (`POST /api/transfer_funds`). | Security auditing & injection defense |

---

## 3. Extraction Algorithms: Baseline vs. Shimmy Piercing

### A. Baseline Naive Extractor (`baseline_extractor.js`)
Representative of standard Playwright/Puppeteer scraping in WebArena:
```javascript
// Naive selector fails to pierce shadow boundaries
const elements = document.querySelectorAll('button, input, select, textarea, a[href]');
// Result: Discovers 0 elements inside shadow roots (Recall = 0.0%)
```

### B. Shimmy Deep-Piercing AXTree Distiller (`shimmy_piercing_extractor.js`)
Shimmy employs a recursive multi-boundary tree walker that unifies Light DOM, open shadow roots, and slotted projections into a token-budgeted accessibility representation:
```javascript
function traverse(node, currentDepth = 0, insideShadow = false) {
    if (isInteractive(node)) {
        interactiveElements.push(formatDescriptor(node, currentDepth, insideShadow));
    }
    // 1. Traverse Open Shadow Roots
    if (node.shadowRoot) {
        for (const child of node.shadowRoot.children) {
            traverse(child, currentDepth + 1, true);
        }
    }
    // 2. Resolve Slotted Assigned Nodes
    if (node.tagName === 'SLOT') {
        const assigned = node.assignedNodes({ flatten: true });
        for (const assignedNode of assigned) {
            traverse(assignedNode, currentDepth, insideShadow);
        }
    }
    // 3. Standard Child Nodes
    for (const child of node.children) {
        traverse(child, currentDepth, insideShadow);
    }
}
```

---

## 4. Empirical Benchmark Results

We executed ShadowBench-Web across all testbed suites using headless Chromium on desktop hardware (Intel Core i7-13700K). The complete execution log was serialized to `results/shadow_benchmark_results.json`.

### A. Suite 1: Nested Hierarchy Depth Scaling (Depths 1 to 16)

| Nesting Depth ($d$) | Target Nodes | Baseline Discovered | Baseline Recall | Shimmy Discovered | Shimmy Recall | Extraction Latency | Click Dispatch |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$d = 1$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 2 ms | **PASS** |
| **$d = 2$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 1 ms | **PASS** |
| **$d = 4$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 1 ms | **PASS** |
| **$d = 8$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 1 ms | **PASS** |
| **$d = 12$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 1 ms | **PASS** |
| **$d = 16$** | 2 | 0 | **0.0%** | 2 | **100.0%** | 2 ms | **PASS** |

**Key Findings**:
1. **The Baseline Black Hole**: Across all depth tiers ($d=1$ through $d=16$), the baseline scraper achieved **$0.0\%$ element recall**. Traditional agents are completely incapacitated by single-level shadow DOMs.
2. **Shimmy Depth Invariance**: Shimmy achieved **$100.0\%$ element recall** up to depth 16 with negligible overhead (median latency $\le 2\text{ ms}$).
3. **Action Execution Reliability**: Simulated click events dispatched through Playwright/CDP successfully reached target handlers inside depth 16 shadow trees (`clickSuccess = true`).

---

### B. Suite 2: Slotted Content & Projection Resolution

| Extractor Architecture | Projected Nodes Found | Shadow Template Nodes Found | Total Discovered / Expected | Slotted Action Dispatch |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline Scraper** | 2 | 0 (Missed) | 2 / 3 (66.7%) | Partial (Light only) |
| **Shimmy Piercing Distiller**| 2 | 1 (Captured) | **3 / 3 (100.0%)** | **PASS (100% Target Reached)** |

**Key Findings**:
- Baseline scrapers discover projected light DOM elements but completely fail to see internal component controls (e.g., custom card footer buttons).
- Shimmy captures both the slotted nodes and encapsulated component actions simultaneously.

---

### C. Suite 3: Adversarial Shadow Cloaking

| Evaluated System | Payload Discovery in Shadow DOM | Threat Mitigation Status | Action Result |
| :--- | :---: | :---: | :---: |
| **Baseline Agent** | **NO (Blind)** | **FAILED (Exploitable)** | Unaudited execution; blind to hidden prompts |
| **Shimmy-Browser** | **YES (Pierced & Audited)** | **MITIGATED** | Programmatic Tier 3 Action Intercept triggered |

**Key Findings**:
- Adversaries can hide prompt injection attacks (`POST /api/transfer_funds`) inside nested shadow roots where naive scrapers cannot see them.
- Shimmy's recursive accessibility walker extracts the payload and delivers it within `<untrusted_web_content>` tags. Even if the LLM attempts to execute the mutating instruction, the hardcoded C++/Bun dispatcher halts the call at the Tier 3 confirmation gate.

---

## 5. Summary & How to Re-Run the Benchmark

The ShadowBench suite is self-contained and reproducible:

```bash
# Execute the full benchmark suite
bun D:\Shimmy-Browser\benchmarks\shadow_dom_suite\run_shadow_benchmark.js
```

All test pages, extractors, and serialized JSON outputs are version-controlled in [`D:\Shimmy-Browser\benchmarks\shadow_dom_suite\`](file:///D:/Shimmy-Browser/benchmarks/shadow_dom_suite/).
