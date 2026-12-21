# Phase-by-Phase Research Paper Lifecycle & Skill Map

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                   RESEARCH PAPER END-TO-END WORKFLOW                         │
├───────────────────────────────┬──────────────────────────────────────────────┤
│ 1. Literature & Prior Art     │ Search arXiv/CrossRef/Semantic Scholar       │
│ 2. Ideation & Methodology     │ Formulate hypothesis & experimental design   │
│ 3. Drafting & Writing         │ Structure sections (Abstract → Conclusion)   │
│ 4. Citation & Bibliography    │ Verify DOIs, clean BibTeX, prevent halluc.   │
│ 5. AI Detection & De-Slopping │ Strip robotic cadence, passive voice & fluff │
│ 6. Academic Polish & Re-write │ Journal-level tone, clarity & concise flow   │
│ 7. Simulated Peer Review      │ Rigorous critique & rebuttal prep            │
│ 8. LaTeX, Figures & Delivery  │ IEEE/ACM/Nature formatting, TikZ & plots     │
└───────────────────────────────┴──────────────────────────────────────────────┘
```

---

## 1. Literature Search & Context Grounding

*The foundation: ensure your related work section is comprehensive, up-to-date, and grounded in published peer-reviewed papers and preprints.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **paper-context-resolver** | 504K | Deeply reads and cross-references source literature to prevent out-of-context claims. | `npx skills add lllllllama/rigorpilot-skills@paper-context-resolver -g -y` |
| **firecrawl-research-papers** | 34.3K | Crawls academic preprint servers and extracts PDF text, tables, and references. | `npx skills add firecrawl/firecrawl-workflows@firecrawl-research-papers -g -y` |
| **nature-academic-search** | 17.0K | Searches CrossRef, arXiv, PubMed, and open-access databases for relevant literature. | `npx skills add yuan1z0825/nature-skills@nature-academic-search -g -y` |
| **arxiv-search** | 2.4K | Fetches arXiv preprints, metadata, abstracts, and BibTeX entries directly. | `npx skills add langchain-ai/deepagents@arxiv-search -g -y` |

---

## 2. Drafting, Enhancing & Section Writing

*Transform research findings and outlines into manuscript prose with logical rigor, coherent argumentation, and high-impact structure.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **academic-paper** | 11.8K | Full-framework writing assistant: section outlines, claims-to-evidence mapping, and thesis statements. | `npx skills add imbad0202/academic-research-skills@academic-paper -g -y` |
| **paper-writing-section** | 1.9K | Modular section-by-section drafting (Abstract, Intro, Related Work, Methods, Discussion). | `npx skills add lingzhi227/agent-research-skills@paper-writing-section -g -y` |
| **ml-paper-writing** | 2.6K | Specialized in AI/ML & Computer Science papers (benchmarks, ablations, loss functions). | `npx skills add orchestra-research/ai-research-skills@ml-paper-writing -g -y` |
| **researchwrite** | 13.4K | Guides scientific paper composition with focus on narrative clarity and logical rigor. | `npx skills add yuan1z0825/nature-skills@researchwrite -g -y` |
| **nature-polishing** | 19.4K | Polishes academic prose to meet the editorial standards of high-impact journals (Nature, Science, Cell). | `npx skills add yuan1z0825/nature-skills@nature-polishing -g -y` |

---

## 3. Citation Hygiene & Fact Verification

*Audit references before finalizing text: prevent hallucinated citations, validate DOIs, deduplicate BibTeX keys, and verify claim accuracy against source texts.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **nature-citation** | 17.2K | Validates citations against published registries and cleans references. | `npx skills add yuan1z0825/nature-skills@nature-citation -g -y` |
| **citation-management** | 2.5K | Formats and cleans BibTeX entries, deduplicates sources, and fixes missing fields. | `npx skills add k-dense-ai/scientific-agent-skills@citation-management -g -y` |
| **citation-verification** | 1.6K | Cross-checks citations in text against actual source papers to confirm claim veracity. | `npx skills add galaxy-dawn/claude-scholar@citation-verification -g -y` |
| **ccf-integrity-auditor** | 2.3K | Audits academic submissions for plagiarism risk, missing citations, and integrity red flags. | `npx skills add mikubaka88/ccfa-skills@ccf-integrity-auditor -g -y` |

---

## 4. Checking AI, Detecting AI & De-Slopping ("Humanizing" Academic Prose)

*Audit the draft for robotic cadence: eliminate generic AI filler, cliché transitions ("In conclusion", "Moreover", "Delve", "Tapestry"), monotonous sentence rhythm, and artificial hedging.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **no-ai-slop** *(Built-in / Open)* | 32.1K | Removes generic AI filler, cliché transitions, and passive hedge-words while preserving technical precision. | `npx skills add petergyang/no-ai-slop@no-ai-slop -g -y` |
| **anti-prose-slop** | 79.5K | Strips heavy prose fluff and repetitive AI sentence rhythm. | `npx skills add proseify.xyz@anti-prose-slop -g -y` |
| **humanize-academic-writing** | 2.3K | Specifically tuned for scholarly papers: retains formal academic tone without triggering AI detection patterns. | `npx skills add momo2young/humanize-academic-writing@humanize-academic-writing -g -y` |
| **avoid-ai-writing** | 5.5K | Audits drafts against known LLM phrasing and burstiness markers. | `npx skills add conorbronsdon/avoid-ai-writing@avoid-ai-writing -g -y` |
| **detect-ai** | 1.0K | Scans text blocks for AI probability scores and structural predictability. | `npx skills add humanizerai/agent-skills@detect-ai -g -y` |
| **unslop-academic-writing** | 345 | Academic manuscript de-slopping focused on research literature conventions. | `npx skills add kalarislabs/research-agent-skills@unslop-academic-writing -g -y` |

---

## 5. Peer Review Simulation & Rebuttal

*Stress-test the polished draft before real submission: simulate rigorous, adversarial peer reviewers to expose methodological weaknesses and prepare rebuttal responses.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **nature-reviewer** | 15.5K | Simulates harsh, detailed journal peer reviewers identifying methodological weaknesses. | `npx skills add yuan1z0825/nature-skills@nature-reviewer -g -y` |
| **academic-paper-reviewer** | 10.7K | Evaluates novelty, soundness, empirical rigor, and clarity of presentation. | `npx skills add imbad0202/academic-research-skills@academic-paper-reviewer -g -y` |
| **peer-review** | 2.5K | Standard multi-reviewer rubric evaluation (strengths, weaknesses, suggestions for authors). | `npx skills add k-dense-ai/scientific-agent-skills@peer-review -g -y` |
| **simulate-reviewers** | 107 | Simulates 3 independent reviewers (Reviewer 1, 2, and the notorious Reviewer 3). | `npx skills add shaishavmaisuria/research-paper-lifecycle-skills@simulate-reviewers -g -y` |
| **write-rebuttal** | 101 | Generates structured point-by-point rebuttal letters in response to review critiques. | `npx skills add shaishavmaisuria/research-paper-lifecycle-skills@write-rebuttal -g -y` |

---

## 6. Formatting, LaTeX, Typst & Figures

*The final camera-ready delivery phase: configure target conference/journal templates, typeset with clean math and tables, and produce publication-ready high-DPI figures and diagrams.*

| Skill | Installs | What It Does | Install Command |
| :--- | :--- | :--- | :--- |
| **venue-templates** | 2.2K | Preconfigures templates for IEEE, ACM, NeurIPS, ICML, CVPR, Springer, and Elsevier. | `npx skills add k-dense-ai/scientific-agent-skills@venue-templates -g -y` |
| **latex-paper-en** | 6.3K | Generates and debugs English LaTeX templates, packages, and compilations. | `npx skills add bahayonghang/academic-writing-skills@latex-paper-en -g -y` |
| **typst** | 2.2K | Formats modern scientific papers using Typst (fast, clean LaTeX alternative). | `npx skills add lucifer1004/claude-skill-typst@typst -g -y` |
| **academic-plotting** | 1.4K | Generates high-DPI publication plots (Matplotlib/Seaborn) adhering to style standards. | `npx skills add orchestra-research/ai-research-skills@academic-plotting -g -y` |
| **figure-generation** | 2.3K | Generates TikZ architecture diagrams and research flowcharts. | `npx skills add lingzhi227/agent-research-skills@figure-generation -g -y` |
