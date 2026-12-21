import re

banned_stems = [
    "delv", "foster", "leverag", "utiliz", "facilitat", "empower",
    "streamlin", "robust", "cutting-edge", "paradigm", "game changer",
    "tapestry", "realm", "beacon", "multifaceted", "meticul", "intricate",
    "paramount", "transform", "elevat", "embark", "supercharg", "harness",
    "ever-evolving"
]

files = [
    ("TEX", "D:/Shimmy-Browser/shimmy_revised.tex"),
    ("MD", "D:/Shimmy-Browser/shimmy_revised_manuscript.md")
]

for label, path in files:
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()
    print(f"=== {label} ({path}) ===")
    for stem in banned_stems:
        matches = re.finditer(r"\b" + re.escape(stem) + r"\w*", text, re.IGNORECASE)
        for m in matches:
            line_no = text[:m.start()].count("\n") + 1
            line = text.splitlines()[line_no - 1].strip()
            if not line.startswith("%"):
                print(f"  L{line_no} [{m.group(0)}]: {line[:75]}...")
