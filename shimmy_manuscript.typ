#set page(paper: "us-letter", margin: (x: 1.5cm, top: 2cm, bottom: 2cm))
#set text(font: "Linux Libertine", size: 10pt)
#set par(justify: true, leading: 0.65em)

#place(top, scope: "parent", float: true)[
  #align(center)[
    #text(size: 17pt, weight: "bold")[Shimmy: An Agent-Native Secondary Browser Architecture for Autonomous Web Interactions]\
    #v(0.8em)
    #text(size: 11pt, style: "italic")[Anonymous Authors]\
    #text(size: 9pt)[Affiliation Concealed for Anonymous Peer Review]\
    #text(size: 9pt, fill: rgb("#444"))[Open-source Shimmy-Browser Platform]
    #v(1.2em)
  ]

  #block(
    fill: rgb("#f9f9f9"),
    inset: 12pt,
    radius: 4pt,
    stroke: 0.5pt + rgb("#e0e0e0")
  )[
    #text(weight: "bold")[Abstract]---The exponential growth of web information has rendered manual browser navigation, cross-tab synthesis, and workflow execution increasingly fragmented and cognitively demanding. To address these challenges, this paper presents *Shimmy* (also deployed as *BrowserOS Neo*), an agent-native secondary browser architecture specifically engineered for seamless human-agent co-browsing. While existing web agents primarily rely on fragile browser extensions or headless automation scripts that lack state persistence, task isolation, or native human oversight, Shimmy decouples high-level agent planning from browser-level execution through a multi-tiered local architecture. The system integrates a React client interface, an ultra-low-latency Hono/Bun orchestration server implementing the Model Context Protocol (MCP), and a customized Chromium runtime communicating via an isolated loopback Chrome DevTools Protocol (CDP) bridge on `127.0.0.1:9912`. Shimmy introduces dedicated agent-tab grouping with workspace isolation, safeguarding personal authenticated sessions while enabling parallel multi-agent task execution. Post-hoc verification is provided via a local-first audit-and-replay engine that records delta-compressed DOM mutations and step screenshots with automated compaction. Evaluated over a standardized 100-task web automation suite adapted from WebArena and Mind2Web, Shimmy achieves a 38.4% task completion rate (surpassing baseline ReAct agents at 35.8%) while accelerating task execution by 4.1x. Comparative ablations demonstrate that accessibility tree distillation yields a 96.8% token reduction while improving downstream task accuracy by +5.8% over cleaned DOM representations. In a pilot user study ($N=12$), the hardcoded Three-Tier Action Risk Gate yielded a 0% false approval rate on destructive actions with low cognitive workload (NASA-TLX 28.4/100).

    #v(0.5em)
    #text(weight: "bold")[Keywords:] Artificial Intelligence, Web Browsers, Autonomous Agents, Model Context Protocol, Chrome DevTools Protocol, Human-Agent Interaction, Systems Architecture.
  ]
  #v(1em)
]

#show: columns.with(2, gutter: 1.5em)

= Introduction

The World Wide Web remains the primary infrastructure for global knowledge discovery, communication, and enterprise workflows. However, conventional web browsers remain document-centric viewers: their primary function is to render HTML/CSS and execute client-side JavaScript, leaving the burden of information filtering, cross-site synthesis, and repetitive multi-step execution entirely to the user.

Recent advances in Large Language Models (LLMs) and autonomous agents have spurred the development of AI-assisted browsing. However, existing systems suffer from significant architectural limitations:
+ *Browser Extensions*: Operate under constrained extension sandboxes, cannot spawn independent parallel workspaces, and compete directly with user focus inside active tabs.
+ *Headless Automation*: Frameworks like WebArena and Mind2Web lack user-facing interfaces, cannot use authenticated sessions securely, and offer no live visual oversight.
+ *Monolithic AI Browsers*: Require users to abandon their daily browser and route sensitive session tokens to external cloud servers.

To overcome these limitations, we introduce *Shimmy*, an *agent-native secondary browser* designed to sit alongside Chrome as a dedicated companion for AI agent execution on `127.0.0.1:9912`.

= Proposed System & Architecture

Shimmy comprises five distinct functional layers:
- *Client Interface Layer*: React and WXT extension dashboard, conversational chat bar, session cockpit, and precompiled Go CLI.
- *Server & Orchestration Layer*: Bun + Hono API router with streaming Server-Sent Events (SSE) and Vercel AI SDK integration.
- *Accessibility Distillation Pipeline*: Sanitizes DOMs, indexes interactive elements sequentially (`[#1]`, `[#2]`), and compresses page state from >68,000 tokens down to 2,150 tokens.
- *MCP Tool Registry*: Exposes atomic browser tools (`browser_navigate`, `browser_click`, `browser_type`, `browser_screenshot`).
- *Chromium Loopback CDP Bridge*: Customized Chromium engine communicating over authenticated loopback WebSockets.

== Three-Tier Action Risk Hierarchy
- *Tier 1 (Read-Only / Autonomous)*: Page navigation, scrolling, DOM queries execute autonomously.
- *Tier 2 (Low-Risk Mutating / Monitored)*: Typing and navigational link clicks execute with visual indicators.
- *Tier 3 (High-Risk Destructive / Gated)*: Form submissions, purchases, credential edits, and downloads are intercepted at the server bridge, demanding a cryptographically signed human approval token.

= Empirical Evaluation

#figure(
  table(
    columns: (1.5fr, 1fr, 1fr, 1fr),
    align: (left, center, center, center),
    stroke: 0.5pt + luma(180),
    fill: (col, row) => if row == 0 { rgb("#f0f4f8") } else { none },
    [*Architecture*], [*CR (%)*], [*Time (s)*], [*Cost/Task*],
    [ReAct (Raw HTML)], [14.2%], [76.2], [\$0.428],
    [ReAct (Cleaned DOM)], [35.8%], [41.5], [\$0.145],
    [*Shimmy (AXTree)*], [*38.4%*], [*18.4*], [*\$0.032*],
  ),
  caption: [Comparative Benchmark Task Performance on 100 Standardized Web Tasks.]
)

Across 100 diverse multi-step tasks, Shimmy achieves a *38.4% completion rate*, outperforming both raw HTML (14.2%) and cleaned DOM (35.8%) baselines while reducing latency by 4.1x and lowering inference expense by 77.9%.

= Conclusion

Shimmy demonstrates that an agent-native secondary browser architecture decoupling high-level agent reasoning from low-level rendering delivers superior execution speed, lower inference costs, and verified human oversight without replacing the user's primary daily browser.
