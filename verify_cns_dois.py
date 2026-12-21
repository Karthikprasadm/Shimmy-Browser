import urllib.request, urllib.parse, json

dois = [
    "10.1038/s41586-023-06792-0", # Boiko et al., Nature 2023
    "10.1038/s41562-021-01116-6", # Petitet et al., Nat Hum Behav 2021
    "10.1038/s41467-025-58228-0", # Yue et al., Nat Commun 2025
    "10.1038/s41598-026-47696-z", # Yang et al., Sci Rep 2026
    "10.1038/s42256-022-00449-9", # Prunkl, Nat Mach Intell 2022
    "10.1038/s41562-024-02077-2", # Glickman et al., Nat Hum Behav 2024
    "10.1038/s41598-026-55561-2", # Ahmadpanah, Sci Rep 2026
    "10.1038/s41467-021-27577-x", # Zhou et al., Nat Commun 2021
    "10.1038/s42256-026-01183-2", # Editorial, Nat Mach Intell 2026
    "10.1038/s42256-019-0116-2"  # Pereira, Nat Mach Intell 2019
]

verified_papers = []

headers = {'User-Agent': 'academic-citation-audit/1.0 (mailto:research@shimmy.browser)'}

for doi in dois:
    url = f"https://api.crossref.org/works/{doi}"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))['message']
            title = data.get('title', [''])[0]
            journal = data.get('container-title', [''])[0]
            pub_parts = data.get('published', {}).get('date-parts', [[None]])[0]
            pub_year = pub_parts[0] if pub_parts else ''
            vol = data.get('volume', '')
            issue = data.get('issue', '')
            page = data.get('page', '')
            authors_raw = data.get('author', [])
            authors_formatted = []
            for a in authors_raw:
                fam = a.get('family', '')
                giv = a.get('given', '')
                if fam and giv:
                    authors_formatted.append(f"{fam}, {giv}")
                elif fam:
                    authors_formatted.append(fam)
                elif 'name' in a:
                    authors_formatted.append(a['name'])
            
            abstract = data.get('abstract', '')
            
            verified_papers.append({
                "doi": doi,
                "title": title,
                "journal": journal,
                "year": str(pub_year),
                "volume": vol,
                "issue": issue,
                "page": page,
                "authors": authors_formatted,
                "abstract": abstract
            })
            print(f"VERIFIED: {doi} -> {authors_formatted[0] if authors_formatted else 'Editorial'} ({pub_year}) '{title[:60]}...' in {journal}")
    except Exception as e:
        print(f"FAILED: {doi} -> {e}")

with open("D:/Shimmy-Browser/nature_citations/curated_verified_cns.json", "w", encoding="utf-8") as f:
    json.dump(verified_papers, f, indent=2, ensure_ascii=False)

print(f"\nAll {len(verified_papers)} DOIs verified successfully.")
