import re
import json

with open("D:/Shimmy-Browser/shimmy_revised.tex", "r", encoding="utf-8") as f:
    tex = f.read()

# Map bib entries
bib_entries = {}
with open("D:/Shimmy-Browser/shimmy_references.bib", "r", encoding="utf-8") as f:
    bib_text = f.read()

# Extract bib items
raw_entries = re.findall(r"@(\w+)\s*\{\s*([^,]+),([^@]+)", bib_text)
for etype, key, body in raw_entries:
    key = key.strip()
    title_m = re.search(r"title\s*=\s*[\{](.+?)[\}]", body, re.IGNORECASE | re.DOTALL)
    author_m = re.search(r"author\s*=\s*[\{](.+?)[\}]", body, re.IGNORECASE | re.DOTALL)
    year_m = re.search(r"year\s*=\s*[\{]?(\d{4})[\}]?", body, re.IGNORECASE)
    venue_m = re.search(r"(?:booktitle|journal|howpublished)\s*=\s*[\{](.+?)[\}]", body, re.IGNORECASE | re.DOTALL)
    doi_m = re.search(r"doi\s*=\s*[\{](.+?)[\}]", body, re.IGNORECASE)
    url_m = re.search(r"url\s*=\s*[\{](.+?)[\}]", body, re.IGNORECASE)
    
    bib_entries[key] = {
        "type": etype,
        "title": title_m.group(1).replace("\n", " ").strip() if title_m else "",
        "author": author_m.group(1).replace("\n", " ").strip() if author_m else "",
        "year": year_m.group(1) if year_m else "",
        "venue": venue_m.group(1).replace("\n", " ").strip() if venue_m else "",
        "doi": doi_m.group(1).strip() if doi_m else "",
        "url": url_m.group(1).strip() if url_m else ""
    }

# Find all \cite occurrences with context
sentences = re.split(r"(?<=[.!?])\s+", tex)
citation_contexts = []

for s in sentences:
    cites = re.findall(r"\\cite\{([^}]+)\}", s)
    if cites:
        clean_s = re.sub(r"\s+", " ", s).strip()
        for c_group in cites:
            keys = [k.strip() for k in c_group.split(",")]
            for k in keys:
                citation_contexts.append({
                    "key": k,
                    "sentence": clean_s,
                    "bib": bib_entries.get(k, {})
                })

print(f"Extracted {len(citation_contexts)} citation contexts across {len(bib_entries)} unique references.")

with open("D:/Shimmy-Browser/citation_claim_contexts.json", "w", encoding="utf-8") as f:
    json.dump(citation_contexts, f, indent=2, ensure_ascii=False)
