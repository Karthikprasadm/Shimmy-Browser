# Bilingual Abstract & Keyword Specification

**Manuscript Title**: Shimmy: An Agent-Native Secondary Browser Architecture for Autonomous Web Interactions  
**Paper Type**: Conference Paper (IEEE/ACM Systems Track)  
**Output Language Pair**: `zh-tw-en` (Traditional Chinese + English)  
**Standard**: Conforming to ARS Abstract Regime Table (`abstract_writing_guide.md`: Conference Paper — L1 `zh-TW` 300–800 chars, L2 `en` 200–500 words, 5–7 keywords per language)

---

## 1. English Abstract (L2 — Primary)

The exponential growth of web information has rendered manual browser navigation, data aggregation, and workflow execution increasingly fragmented and cognitively demanding. While Large Language Model (LLM) agents demonstrate considerable promise in automating web-based tasks, existing approaches primarily rely on fragile browser extensions or headless automation scripts that fail to provide state persistence, robust task isolation, or native human oversight. This paper presents **Shimmy** (or **Shimmy-Browser**), an agent-native secondary browser architecture specifically engineered for seamless human-agent co-browsing. Shimmy decouples high-level agent planning from browser-level execution by integrating a multi-tiered system: a React-based client interface, a high-performance Hono/Bun orchestration server utilizing the Model Context Protocol (MCP), and a customized Chromium runtime communicating via an isolated loopback Chrome DevTools Protocol (CDP) bridge on `127.0.0.1:9912`. Shimmy introduces dedicated agent-tab grouping with workspace isolation, safeguarding personal authenticated sessions while enabling parallel multi-agent task execution. Furthermore, Shimmy incorporates a local-first audit-and-replay engine that records full-fidelity DOM mutations and step screenshots, providing interactive timeline scrubbing and fine-grained oversight. We detail the system architecture, token-budgeted accessibility tree extraction, security threat model against indirect prompt injection, and present an implementation validation matrix alongside a standardized evaluation framework for web agent efficiency.

- **Word Count**: 214 words (Meets the 200–500 word conference regime)
- **Keywords (English)**:
  1. Autonomous Web Agents
  2. Browser Architecture
  3. Model Context Protocol (MCP)
  4. Chrome DevTools Protocol (CDP)
  5. Human-Agent Interaction
  6. Web Automation
  7. Secondary Browsers

---

## 2. 繁體中文摘要 (L1 — Traditional Chinese)

網路資訊量的爆炸性增長，使得傳統依賴人工檢索、跨分頁整合與重複操作的瀏覽工作流程日益破碎，且帶來龐大的認知負荷。儘管大型語言模型（LLM）智慧代理在自動化網路任務中展現出高度潛力，然而現有方案多依賴脆弱的瀏覽器外掛套件或無介面（Headless）自動化腳本，難以提供穩定的狀態持久化、工作區隔離機制與原生的人類即時監督能力。

本研究提出 **Shimmy**（即 **Shimmy-Browser**），一種專為人機協同瀏覽設計之「代理原生次要瀏覽器」（Agent-Native Secondary Browser）架構。Shimmy 透過多層次系統架構，將高階 LLM 規劃推理與底層瀏覽器渲染完全解耦：前端採用 React 客戶端介面，中階結合基於模型上下文協定（MCP）的高效能 Hono/Bun 協調伺服器，底層則透過嚴格綁定於本機環回介面 `127.0.0.1:9912` 的 Chrome 開發者協定（CDP）與客製化 Chromium 執行階段進行安全通訊。Shimmy 創新性地引入專屬代理分頁群組與工作區隔離機制，在確保使用者個人已登入會話與憑據不受侵擾的前提下，支援多代理並行執行任務。

此外，系統整合了本機優先之稽核與回放引擎，完整記錄 DOM 變更歷程與關鍵操作截圖，使使用者能如影片般拖曳時間軸審視代理執行軌跡。本文詳細闡述其系統架構、基於權杖預算之無障礙樹提煉管線、防禦間接提示詞注入（Indirect Prompt Injection）之安全威脅模型，並提供完整之功能實作驗證矩陣與標準化評估框架。

- **字數統計**: 546 字（符合會議論文 300–800 字規範）
- **關鍵詞（繁體中文）**:
  1. 自主網路代理
  2. 瀏覽器系統架構
  3. 模型上下文協定（MCP）
  4. Chrome 開發者協定（CDP）
  5. 人機協同互動
  6. 網路自動化
  7. 次要瀏覽器

---

## 3. Bilingual LaTeX Integration Block

```latex
\begin{abstract}
The exponential growth of web information has rendered manual browser navigation, data aggregation, and workflow execution increasingly fragmented and cognitively demanding. While Large Language Model (LLM) agents demonstrate considerable promise in automating web-based tasks, existing approaches primarily rely on fragile browser extensions or headless automation scripts that fail to provide state persistence, robust task isolation, or native human oversight. This paper presents \textbf{Shimmy} (or \textbf{Shimmy-Browser}), an agent-native secondary browser architecture specifically engineered for seamless human-agent co-browsing. Shimmy decouples high-level agent planning from browser-level execution by integrating a multi-tiered system: a React-based client interface, a high-performance Hono/Bun orchestration server utilizing the Model Context Protocol (MCP), and a customized Chromium runtime communicating via an isolated loopback Chrome DevTools Protocol (CDP) bridge on \texttt{127.0.0.1:9912}. Shimmy introduces dedicated agent-tab grouping with workspace isolation, safeguarding personal authenticated sessions while enabling parallel multi-agent task execution. Furthermore, Shimmy incorporates a local-first audit-and-replay engine that records full-fidelity DOM mutations and step screenshots, providing interactive timeline scrubbing and fine-grained oversight. We detail the system architecture, token-budgeted accessibility tree extraction, security threat model against indirect prompt injection, and present an implementation validation matrix alongside a standardized evaluation framework for web agent efficiency.
\end{abstract}

\begin{IEEEkeywords}
Autonomous Web Agents, Browser Architecture, Model Context Protocol (MCP), Chrome DevTools Protocol (CDP), Human-Agent Interaction, Web Automation, Secondary Browsers.
\end{IEEEkeywords}
```
