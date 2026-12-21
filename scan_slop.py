import re

with open("D:/Shimmy-Browser/shimmy_revised.tex", "r", encoding="utf-8") as f:
    text = f.read()

checks = {
    "copula_substitutes": ["serves as", "stands as", "represents", "marks a"],
    "promotional_hype": ["groundbreaking", "revolutionary", "pivotal", "transformative", "game-changer", "unprecedented"],
    "banned_vocab": ["additionally", "delve", "tapestry", "vibrant", "meticulous", "landscape", "testament", "underscore", "intricate", "interplay", "garner", "bolster", "foster", "showcase", "crucial", "enhance", "highlighting", "renowned", "profound", "comprehensive", "multifaceted", "leverage", "utilize", "facilitate", "encompasses", "spearhead", "harness", "elevate", "streamline", "seamless", "holistic", "synergy"],
    "participle_chains": ["highlighting", "emphasizing", "contributing to", "reflecting", "showcasing", "cultivating", "underscoring", "fostering"],
    "collaborative_phrases": ["let us", "let's", "we will examine", "as we can see", "as can be seen", "it is worth noting", "it should be noted"],
    "structural_formulas": ["not only", "not just", "paving the way", "at the heart of", "in today's", "in an era where", "a beacon of"]
}

results = {}

for cat, terms in checks.items():
    results[cat] = []
    for term in terms:
        pattern = r"\b" + re.escape(term) + r"\b"
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for m in matches:
            line_no = text[:m.start()].count("\n") + 1
            line = text.splitlines()[line_no - 1].strip()
            if not line.startswith("%"):
                results[cat].append((line_no, term, line))

print("=== SLOP SCAN RESULTS ===")
total_hits = 0
for cat, hits in results.items():
    print(f"\n[{cat}] ({len(hits)} hits):")
    for line_no, term, line in hits:
        print(f"  L{line_no} '{term}': {line[:80]}...")
        total_hits += 1

print(f"\nTotal slop hits across all categories: {total_hits}")
