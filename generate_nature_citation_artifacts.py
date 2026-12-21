import json
import os
import html

input_json = "D:/Shimmy-Browser/nature_citations/curated_verified_cns.json"
with open(input_json, "r", encoding="utf-8") as f:
    papers = json.load(f)

paper_by_doi = {p["doi"]: p for p in papers}

# Define the 6 Segment-to-Source mappings with conservative support grading
mappings = [
    {
        "segment_id": "S001",
        "section": "Section I (Introduction, para 1)",
        "claim": "The exponential growth of web information has rendered manual browser navigation, cross-tab synthesis, and workflow execution increasingly fragmented and cognitively demanding.",
        "type": "empirical-cognitive",
        "candidates": [
            {
                "doi": "10.1038/s41562-021-01116-6",
                "grade": "strong support",
                "role": "Direct quantitative evidence on sampling overhead",
                "reasoning": "Directly demonstrates and models the intrinsic computational and cognitive cost of active information sampling across visual sources prior to decision-making under uncertainty.",
                "insertion_advice": "Insert after '...cognitively demanding.' in Section I-A to ground the cognitive friction premise."
            },
            {
                "doi": "10.1038/s41467-025-58228-0",
                "grade": "partial support",
                "role": "Neurobiological queuing bottleneck in multitasking",
                "reasoning": "Reveals serial queuing of information processing in human neural circuits during multitasking, supporting why cross-tab context switching creates severe mental fragmentation.",
                "insertion_advice": "Insert in Section I when discussing cross-tab context switching."
            }
        ]
    },
    {
        "segment_id": "S002",
        "section": "Section II-A (Related Work - LLMs and Augmented Agents)",
        "claim": "Augmenting large language models with dynamic tool execution, web search, and digital API integration enables autonomous agents to overcome the limitations of static parametric knowledge.",
        "type": "methodological-foundational",
        "candidates": [
            {
                "doi": "10.1038/s41586-023-06792-0",
                "grade": "strong support",
                "role": "Flagship Nature demonstration of autonomous LLM tool orchestration",
                "reasoning": "Landmark Nature study proving that coupling LLMs with dynamic web search, documentation browsing, and physical/digital API execution enables autonomous multi-step problem solving.",
                "insertion_advice": "Cite in Section II-A alongside ReAct and Toolformer as flagship empirical validation."
            },
            {
                "doi": "10.1038/s41598-026-47696-z",
                "grade": "strong support",
                "role": "Systematic API integration via ReAct agent frameworks",
                "reasoning": "Validates that ReAct-style agent architectures integrating external API calls and structured external memory substantially reduce hallucinations and improve execution accuracy.",
                "insertion_advice": "Cite in Section II-A when discussing the Model Context Protocol (MCP) and tool-calling agents."
            }
        ]
    },
    {
        "segment_id": "S003",
        "section": "Section III-B & Section IV-E (Action Space Partitioning & Supervisory Control)",
        "claim": "Human-in-the-loop oversight and tiered intervention mechanisms balance human agency with autonomous efficiency, mitigating supervisory cognitive fatigue.",
        "type": "interaction-safety",
        "candidates": [
            {
                "doi": "10.1038/s42256-022-00449-9",
                "grade": "strong support",
                "role": "Framework for human autonomy in AI systems",
                "reasoning": "Formalizes the ethical and operational requirements for maintaining meaningful human autonomy and veto capability during delegation to autonomous algorithmic systems.",
                "insertion_advice": "Cite in Section III-B when introducing the Three-Tier Action Risk Gate and cryptographic human approval token."
            },
            {
                "doi": "10.1038/s41562-024-02077-2",
                "grade": "partial support",
                "role": "Impact of feedback loops on human judgement",
                "reasoning": "Empirically shows how continuous AI interaction loops alter human evaluation thresholds and risk complacency unless checked by explicit supervisory gates.",
                "insertion_advice": "Cite in Section VI (User Study) to justify why explicit approval on destructive actions is mandatory."
            }
        ]
    },
    {
        "segment_id": "S004",
        "section": "Section IV-C & Section V-B (Accessibility Tree Distillation & Representation)",
        "claim": "Distilling dense web DOM representations into compact semantic accessibility trees and interactive affordances reduces token consumption while maintaining reasoning fidelity.",
        "type": "structural-parsing",
        "candidates": [
            {
                "doi": "10.1038/s41598-026-55561-2",
                "grade": "partial support",
                "role": "Structural distillation for efficient semantic reasoning",
                "reasoning": "Demonstrates that distilling structural representations into compact semantic parses maintains reasoning fidelity while minimizing token consumption and context bloat.",
                "insertion_advice": "Cite in Section IV-C to contextualize structural semantic compression."
            }
        ]
    },
    {
        "segment_id": "S005",
        "section": "Section IV-E (Security & Threat Model for Browser Agents)",
        "claim": "Autonomous AI agents executing in open web environments face severe adversarial risks including indirect prompt injection and unauthorized state mutation, requiring loopback isolation.",
        "type": "security-robustness",
        "candidates": [
            {
                "doi": "10.1038/s42256-019-0116-2",
                "grade": "background support",
                "role": "Adversarial vulnerability in intelligent systems",
                "reasoning": "Establishes that deep learning architectures are inherently susceptible to adversarial input perturbations, necessitating architectural boundaries.",
                "insertion_advice": "Cite in Section IV-E when framing the browser agent threat model."
            },
            {
                "doi": "10.1038/s41467-021-27577-x",
                "grade": "partial support",
                "role": "Human-AI joint vulnerability under adversarial attacks",
                "reasoning": "Demonstrates that human supervisors fail to detect subtle adversarial perturbations in AI outputs without dedicated automated verification tools.",
                "insertion_advice": "Cite in Section IV-E to motivate why Shimmy uses cryptographic origin checks rather than relying solely on visual user inspection."
            }
        ]
    },
    {
        "segment_id": "S006",
        "section": "Section IV (Local-First Audit & Replay Engine)",
        "claim": "Recording verifiable execution logs and state mutations enables post-hoc auditability, transparency, and human trust in autonomous agent decision-making.",
        "type": "governance-transparency",
        "candidates": [
            {
                "doi": "10.1038/s42256-026-01183-2",
                "grade": "strong support",
                "role": "Multi-agent system transparency imperative",
                "reasoning": "Argues that multi-agent systems interacting with external digital infrastructure require verifiable audit trails and state tracking to maintain safety and user trust.",
                "insertion_advice": "Cite in Section I (Primary Contributions) and Section IV-D when describing the local-first replay engine."
            }
        ]
    }
]

# Generate references.ris
ris_lines = []
for p in papers:
    ris_lines.append("TY  - JOUR")
    ris_lines.append(f"TI  - {p['title']}")
    if p["authors"]:
        for a in p["authors"]:
            ris_lines.append(f"AU  - {a}")
    else:
        ris_lines.append("AU  - Nature Machine Intelligence Editorial,")
    ris_lines.append(f"JO  - {p['journal']}")
    ris_lines.append(f"PY  - {p['year']}")
    if p["volume"]:
        ris_lines.append(f"VL  - {p['volume']}")
    if p["issue"]:
        ris_lines.append(f"IS  - {p['issue']}")
    if p["page"]:
        if "-" in p["page"]:
            sp, ep = p["page"].split("-", 1)
            ris_lines.append(f"SP  - {sp.strip()}")
            ris_lines.append(f"EP  - {ep.strip()}")
        else:
            ris_lines.append(f"SP  - {p['page']}")
    ris_lines.append(f"DO  - {p['doi']}")
    ris_lines.append(f"UR  - https://doi.org/{p['doi']}")
    ris_lines.append("ER  -")
    ris_lines.append("")

ris_content = "\n".join(ris_lines)
with open("D:/Shimmy-Browser/nature_citations/references.ris", "w", encoding="utf-8") as f:
    f.write(ris_content)

# Generate references.enw (EndNote)
enw_lines = []
for p in papers:
    enw_lines.append("%0 Journal Article")
    enw_lines.append(f"%T {p['title']}")
    if p["authors"]:
        for a in p["authors"]:
            enw_lines.append(f"%A {a}")
    else:
        enw_lines.append("%A Nature Machine Intelligence Editorial,")
    enw_lines.append(f"%J {p['journal']}")
    enw_lines.append(f"%D {p['year']}")
    if p["volume"]:
        enw_lines.append(f"%V {p['volume']}")
    if p["issue"]:
        enw_lines.append(f"%N {p['issue']}")
    if p["page"]:
        enw_lines.append(f"%P {p['page']}")
    enw_lines.append(f"%R {p['doi']}")
    enw_lines.append(f"%U https://doi.org/{p['doi']}")
    enw_lines.append("")

enw_content = "\n".join(enw_lines)
with open("D:/Shimmy-Browser/nature_citations/references.enw", "w", encoding="utf-8") as f:
    f.write(enw_content)

# Generate references.bib (BibTeX)
bib_entries = []
for p in papers:
    first_author_surname = p["authors"][0].split(",")[0].strip().replace(" ", "") if p["authors"] else "NatureEditorial"
    first_word_title = p["title"].split()[0].strip().lower()
    first_word_title = "".join(c for c in first_word_title if c.isalnum())
    cite_key = f"{first_author_surname}{p['year']}{first_word_title}"
    
    bib_authors = " and ".join(p["authors"]) if p["authors"] else "{Nature Machine Intelligence Editorial}"
    entry = f"""@article{{{cite_key},
  author    = {{{bib_authors}}},
  title     = {{{p['title']}}},
  journal   = {{{p['journal']}}},
  year      = {{{p['year']}}},
  volume    = {{{p['volume']}}},
  number    = {{{p['issue']}}},
  pages     = {{{p['page']}}},
  doi       = {{{p['doi']}}},
  url       = {{https://doi.org/{p['doi']}}}
}}"""
    bib_entries.append(entry)

bib_content = "\n\n".join(bib_entries)
with open("D:/Shimmy-Browser/nature_citations/references.bib", "w", encoding="utf-8") as f:
    f.write(bib_content)

# Generate Interactive HTML Citation Browser
html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Shimmy - Nature & CNS Citation Evidence Browser</title>
  <style>
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 24px;
      background: #0f172a;
      color: #e2e8f0;
      line-height: 1.5;
    }}
    .container {{
      max-width: 1100px;
      margin: 0 auto;
    }}
    header {{
      border-bottom: 1px solid #334155;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }}
    h1 {{
      font-size: 1.8rem;
      color: #38bdf8;
      margin: 0 0 8px 0;
    }}
    .subtitle {{
      color: #94a3b8;
      font-size: 0.95rem;
    }}
    .badge {{
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      margin-right: 6px;
    }}
    .badge-scope {{ background: #0284c7; color: white; }}
    .badge-strong {{ background: #059669; color: white; }}
    .badge-partial {{ background: #d97706; color: white; }}
    .badge-background {{ background: #475569; color: white; }}
    
    .segment-card {{
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 24px;
    }}
    .segment-header {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      border-bottom: 1px solid #334155;
      padding-bottom: 8px;
    }}
    .segment-id {{
      font-size: 1.1rem;
      font-weight: bold;
      color: #f8fafc;
    }}
    .segment-loc {{
      font-size: 0.85rem;
      color: #94a3b8;
    }}
    .claim-box {{
      background: #0f172a;
      border-left: 4px solid #38bdf8;
      padding: 12px 16px;
      margin-bottom: 16px;
      font-style: italic;
      color: #cbd5e1;
    }}
    .candidate-card {{
      background: #273549;
      border-radius: 6px;
      padding: 14px;
      margin-top: 10px;
      border-left: 3px solid #64748b;
    }}
    .candidate-title {{
      font-size: 1rem;
      font-weight: 600;
      color: #f1f5f9;
      margin-bottom: 4px;
    }}
    .candidate-meta {{
      font-size: 0.85rem;
      color: #94a3b8;
      margin-bottom: 8px;
    }}
    .candidate-reason {{
      font-size: 0.9rem;
      color: #e2e8f0;
      margin-bottom: 6px;
    }}
    .candidate-advice {{
      font-size: 0.85rem;
      color: #38bdf8;
      background: #0f172a;
      padding: 6px 10px;
      border-radius: 4px;
    }}
    .export-bar {{
      margin-top: 24px;
      padding: 16px;
      background: #1e293b;
      border-radius: 8px;
      display: flex;
      gap: 12px;
    }}
    .btn {{
      background: #0284c7;
      color: white;
      text-decoration: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 0.9rem;
    }}
    .btn:hover {{ background: #0369a1; }}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Shimmy: Nature & CNS Citation Evidence Browser</h1>
      <div class="subtitle">
        <span class="badge badge-scope">Scope: Nature Portfolio & CNS (2018–2026)</span>
        Curated Evidence Mapping for <em>Shimmy-Browser</em> Manuscript Claims
      </div>
    </header>

    <div class="export-bar">
      <a class="btn" href="references.ris" download>Download RIS (EndNote / Zotero)</a>
      <a class="btn" href="references.enw" download>Download ENW (EndNote Tagged)</a>
      <a class="btn" href="references.bib" download>Download BibTeX (.bib)</a>
    </div>
"""

for m in mappings:
    html_content += f"""
    <div class="segment-card">
      <div class="segment-header">
        <span class="segment-id">{m['segment_id']}: {m['type']}</span>
        <span class="segment-loc">{m['section']}</span>
      </div>
      <div class="claim-box">
        "{html.escape(m['claim'])}"
      </div>
      <div class="candidates-list">
    """
    for c in m["candidates"]:
        p = paper_by_doi[c["doi"]]
        badge_cls = "badge-strong" if c["grade"] == "strong support" else ("badge-partial" if c["grade"] == "partial support" else "badge-background")
        authors_display = (p["authors"][0] + (" et al." if len(p["authors"]) > 1 else "")) if p["authors"] else "Nature Editorial"
        html_content += f"""
        <div class="candidate-card">
          <div class="candidate-title">
            <span class="badge {badge_cls}">{c['grade']}</span>
            <a href="https://doi.org/{p['doi']}" target="_blank" style="color: #38bdf8; text-decoration: none;">{html.escape(p['title'])}</a>
          </div>
          <div class="candidate-meta">
            {authors_display} ({p['year']}) · <em>{p['journal']}</em> · Vol: {p['volume'] or 'N/A'}, Issue: {p['issue'] or 'N/A'} · DOI: {p['doi']}
          </div>
          <div class="candidate-reason">
            <strong>Evidence Basis & Reasoning:</strong> {html.escape(c['reasoning'])}
          </div>
          <div class="candidate-advice">
            <strong>Insertion Guidance:</strong> {html.escape(c['insertion_advice'])}
          </div>
        </div>
        """
    html_content += """
      </div>
    </div>
    """

html_content += """
  </div>
</body>
</html>
"""

with open("D:/Shimmy-Browser/nature_citations/citation_visualization.html", "w", encoding="utf-8") as f:
    f.write(html_content)

print("Artifact generation completed successfully.")
