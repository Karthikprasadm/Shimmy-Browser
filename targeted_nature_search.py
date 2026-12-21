import urllib.request
import urllib.parse
import json
import time

searches = [
    {
        "segment_id": "S001",
        "topic": "Cognitive load, attention, and task switching in digital and human-computer workflows",
        "journal": "Nature Human Behaviour",
        "query": "task switching cognitive load digital multitasking attention"
    },
    {
        "segment_id": "S001_alt",
        "topic": "Cognitive fragmentation and digital distraction",
        "journal": "Nature Communications",
        "query": "digital multitasking attention distraction cognitive fatigue"
    },
    {
        "segment_id": "S002",
        "topic": "Autonomous agents, large language models, tool use, and digital environments",
        "journal": "Nature Machine Intelligence",
        "query": "large language models autonomous agents tool decision making"
    },
    {
        "segment_id": "S002_alt",
        "topic": "LLM API tool invocation and dynamic interaction",
        "journal": "Scientific Reports",
        "query": "large language models API calls tools reasoning ReAct"
    },
    {
        "segment_id": "S003",
        "topic": "Human supervisory control, shared autonomy, and human-in-the-loop AI",
        "journal": "Nature Machine Intelligence",
        "query": "human-in-the-loop supervisory control shared autonomy decision making"
    },
    {
        "segment_id": "S003_alt",
        "topic": "Human-AI collaboration, trust, and supervisory workload",
        "journal": "Nature Human Behaviour",
        "query": "human AI collaboration trust oversight decision making"
    },
    {
        "segment_id": "S004",
        "topic": "Semantic parsing, structured distillation, and token efficiency in language models",
        "journal": "Scientific Reports",
        "query": "semantic parsing distillation large language models structure extraction"
    },
    {
        "segment_id": "S005",
        "topic": "Adversarial vulnerability, prompt injection, and security of language models",
        "journal": "Nature Machine Intelligence",
        "query": "adversarial attacks vulnerability large language models security"
    },
    {
        "segment_id": "S005_alt",
        "topic": "Trustworthy, secure, and privacy-preserving machine learning",
        "journal": "Nature Communications",
        "query": "privacy machine learning adversarial vulnerability trustworthy AI"
    },
    {
        "segment_id": "S006",
        "topic": "Explainability, verifiable audit trails, and transparency in artificial intelligence",
        "journal": "Nature Machine Intelligence",
        "query": "explainable AI transparency auditability trust decision making"
    }
]

headers = {
    'User-Agent': 'academic-citation-audit/1.0 (mailto:research@shimmy.browser)'
}

results = []

for s in searches:
    params = {
        'query': s['query'],
        'filter': f"container-title:{s['journal']}",
        'rows': 4,
        'select': 'DOI,title,author,published,container-title,abstract,volume,issue,page'
    }
    url = 'https://api.crossref.org/works?' + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode('utf-8'))['message']
            items = data.get('items', [])
            print(f"=== {s['segment_id']}: {s['topic']} [{s['journal']}] ({len(items)} hits) ===")
            for item in items:
                title = item.get('title', ['No title'])[0]
                doi = item.get('DOI', '')
                pub_parts = item.get('published', {}).get('date-parts', [[None]])[0]
                pub_year = pub_parts[0] if pub_parts else ''
                authors = []
                for a in item.get('author', []):
                    fam = a.get('family', '')
                    giv = a.get('given', '')
                    if fam and giv:
                        authors.append(f"{fam}, {giv}")
                    elif fam:
                        authors.append(fam)
                first_author = authors[0] if authors else 'Unknown'
                journal = item.get('container-title', [s['journal']])[0]
                vol = item.get('volume', '')
                issue = item.get('issue', '')
                page = item.get('page', '')
                abstract = item.get('abstract', '')
                
                print(f"  - ({first_author}, {pub_year}) \"{title}\"")
                print(f"    DOI: https://doi.org/{doi} | {journal} | Vol: {vol}, Issue: {issue}")
                
                results.append({
                    "segment_id": s["segment_id"],
                    "claim_topic": s["topic"],
                    "target_journal": s["journal"],
                    "title": title,
                    "first_author": first_author,
                    "all_authors": authors,
                    "year": str(pub_year),
                    "doi": doi,
                    "journal": journal,
                    "volume": vol,
                    "issue": issue,
                    "page": page,
                    "abstract": abstract
                })
        time.sleep(0.5)
    except Exception as e:
        print(f"Error for {s['segment_id']}: {e}")

with open("D:/Shimmy-Browser/targeted_nature_results.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)

print(f"\nTotal candidate papers captured: {len(results)}")
