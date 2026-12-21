import re

with open("D:/Shimmy-Browser/shimmy_revised.tex", "r", encoding="utf-8") as f:
    text = f.read()

# Categorized patterns from no-ai-slop
banned_words = [
    "delve", "foster", "leverage", "utilize", "facilitate", "empower",
    "streamline", "robust", "cutting-edge", "paradigm shift", "game changer",
    "this is huge", "this changes everything", "tapestry", "realm", "beacon",
    "multifaceted", "meticulous", "intricate", "paramount", "transformative",
    "elevate", "embark", "supercharge", "harness", "ever-evolving"
]

empty_adverbs = [
    "literally", "honestly", "actually", "truly",
    "fundamentally", "importantly", "crucially", "inherently", "inevitably"
]

empty_phrases = [
    "it's worth noting", "it's important to note", "it is worth noting",
    "it is important to note", "at the end of the day", "when it comes to",
    "at its core", "in today's world", "in the age of", "in the world of",
    "the reality is", "the truth is", "in terms of", "with regard to",
    "in order to", "going forward", "in this article", "let's dive in"
]

patterns = [
    (r"\bnot just\b.*?\bbut\b", "binary contrast (not just X but Y)"),
    (r"\bnot only\b.*?\bbut\b", "binary contrast (not only X but also Y)"),
    (r"\bstands as a testament\b", "importance puffery"),
    (r"\bmarks a pivotal\b", "importance puffery"),
    (r"\bplays a vital role\b", "importance puffery"),
    (r"\bexperts agree\b", "weasel attribution"),
    (r"\bindustry reports suggest\b", "weasel attribution"),
    (r"\bstudies show\b", "weasel attribution"),
    (r"\bwhat if I told you\b", "rhetorical setup"),
    (r"\bthink about it:\b", "rhetorical setup"),
    (r"\bplot twist:\b", "rhetorical setup")
]

lines = text.splitlines()
findings = []

for idx, line in enumerate(lines, 1):
    clean_line = line.strip()
    if clean_line.startswith("%"):
        continue
    
    # Check banned words
    for bw in banned_words:
        if re.search(r"\b" + re.escape(bw) + r"\b", clean_line, re.I):
            findings.append((idx, "Banned word", bw, clean_line))
            
    # Check empty adverbs
    for ea in empty_adverbs:
        if re.search(r"\b" + re.escape(ea) + r"\b", clean_line, re.I):
            findings.append((idx, "Often-empty adverb", ea, clean_line))
            
    # Check empty phrases
    for ep in empty_phrases:
        if re.search(r"\b" + re.escape(ep) + r"\b", clean_line, re.I):
            findings.append((idx, "Often-empty phrase", ep, clean_line))
            
    # Check structural patterns
    for pat, desc in patterns:
        if re.search(pat, clean_line, re.I):
            findings.append((idx, "Pattern to cut", desc, clean_line))

print(f"Total findings: {len(findings)}")
for idx, cat, match, line in findings:
    print(f"L{idx} [{cat}: '{match}'] -> {line[:80]}...")
