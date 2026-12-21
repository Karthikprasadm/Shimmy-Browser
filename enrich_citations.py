import urllib.request, urllib.parse, json

items = [
    ("mialon", "Augmented Language Models: a Survey"),
    ("react", "ReAct: Synergizing Reasoning and Acting in Language Models"),
    ("webgpt", "WebGPT: Browser-assisted question-answering with human feedback"),
    ("webarena", "WebArena: A Realistic Web Environment for Building Autonomous Agents"),
    ("agentbench", "AgentBench: Evaluating LLMs as Agents"),
    ("browsergym", "BrowserGym: An Ecosystem for Web Agent Research"),
    ("osworld", "OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments")
]

headers = {'User-Agent': 'citation-management/2.3 (mailto:research@shimmy.browser)'}

for key, title in items:
    url = f"https://api.crossref.org/works?query.title={urllib.parse.quote(title)}&rows=1"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode('utf-8'))['message']['items']
            if data:
                item = data[0]
                doi = item.get('DOI', '')
                j = item.get('container-title', [''])[0]
                vol = item.get('volume', '')
                page = item.get('page', '')
                pub_year = item.get('published', {}).get('date-parts', [[None]])[0][0]
                print(f"[{key}] Crossref hit:")
                print(f"  Title: {item.get('title', [''])[0]}")
                print(f"  Journal/Venue: {j}")
                print(f"  Year: {pub_year}, Vol: {vol}, Page: {page}, DOI: {doi}")
            else:
                print(f"[{key}] No Crossref hit")
    except Exception as e:
        print(f"[{key}] Error: {e}")
