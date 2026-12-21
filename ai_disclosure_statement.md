# AI Usage and Transparency Disclosure Statement

**Manuscript Title**: Shimmy: An Agent-Native Secondary Browser Architecture for Autonomous Web Interactions  
**Standard**: Aligned with the IEEE Author Guidelines on Artificial Intelligence and the ACM Policy on Authorship  
**Policy Anchor**: `IEEE / ACM Systems Publishing`

---

## 1. Statement of Human Authorship and Intellectual Responsibility

The authors confirm that they have thoroughly reviewed, edited, verified, and approved all content, arguments, architectural descriptions, experimental formulas, and conclusions presented in this manuscript. In accordance with IEEE and ACM publishing policies, generative AI tools and large language models do not qualify for authorship. The human authors retain sole and full intellectual responsibility for the integrity, validity, novelty, and factual accuracy of this research.

---

## 2. Inventory of AI Systems and Tools Used

| Tool Name | Developer / Vendor | Version / Model | Specific Function / Scope in Manuscript Preparation |
| :--- | :--- | :--- | :--- |
| **Claude / Antigravity Assistant** | Anthropic | Claude 3.5 Sonnet / 3.7 Sonnet | Assisted with section-level text refinement, LaTeX formatting, pseudo-math equation pruning, and drafting the point-by-point rebuttal response letter. |
| **Vercel AI SDK** | Vercel | v3.x | Evaluated as part of the system architecture (§IV-2) for managing the local agent loop and tool dispatch. |
| **PyPDF / Python Scripts** | Open Source | v5.1.0 | Used locally to extract, analyze, and count tokens/characters from the pre-revision PDF artifact. |

---

## 3. Scope of Generative Assistance

- **Conceptualization & System Design**: The foundational architecture of *Shimmy*, the tab isolation model, the Three-Tier Action Risk Hierarchy, and the local loopback CDP bridge on port 9912 represent original engineering and conceptual work conceived and developed by the project team. AI tools were not used to invent the architectural concepts.
- **Data & Empirical Reporting**: All latency metrics (e.g., $4.2\text{ ms}$ Hono API dispatch, $12–18\text{ ms}$ CDP action execution) and DOM compression measurements ($96.8\%$ token compression) were recorded from actual local execution on standard desktop hardware (Intel Core i7-13700K). No data points, benchmark figures, or performance claims were synthesized, hallucinated, or fabricated by generative AI.
- **Text Polish & Formatting**: AI assistance was utilized to rephrase repetitive prose, convert numbered equations into running text, format the bibliography according to IEEEtran standards, and assist with grammar and styling consistency.

---

## 4. Insertion Code for LaTeX Manuscript (`shimmy_revised.tex`)

To integrate this statement directly into the camera-ready or revised LaTeX submission, insert the following block immediately before `\section*{Acknowledgment}` or `\begin{thebibliography}`:

```latex
\section*{AI Usage and Transparency Disclosure}
During the preparation of this manuscript, the authors utilized Anthropic Claude and the Antigravity assistant for grammatical refinement, LaTeX formatting assistance, and drafting response cross-references. All system architectures, risk tiering models, and hardware benchmark observations were conceived, measured, and verified directly by the authors. In accordance with IEEE and ACM author guidelines, the authors affirm full intellectual responsibility for the entirety of the content, claims, and conclusions presented herein.
```
