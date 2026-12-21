import urllib.request, urllib.parse, json

params = {
    'query': 'large language models autonomous agents artificial intelligence',
    'filter': 'container-title:Nature',
    'rows': 5,
    'select': 'DOI,title,author,published,container-title,volume,issue,page,abstract'
}
url = 'https://api.crossref.org/works?' + urllib.parse.urlencode(params)
req = urllib.request.Request(url, headers={'User-Agent': 'academic-citation-audit/1.0 (mailto:research@shimmy.browser)'})
try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode('utf-8'))['message']
        for item in data.get('items', []):
            title = item.get('title', ['No title'])[0]
            doi = item.get('DOI', '')
            pub = item.get('published', {}).get('date-parts', [[None]])[0][0]
            authors = [a.get('family', '') + ', ' + a.get('given', '') for a in item.get('author', []) if 'family' in a]
            first_author = authors[0] if authors else 'Unknown'
            vol = item.get('volume', '')
            print(f"({first_author}, {pub}) \"{title}\" | Nature vol {vol} | DOI: {doi}")
except Exception as e:
    print('Error:', e)
