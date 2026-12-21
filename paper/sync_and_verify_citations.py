import shutil
import zipfile
import os
import re

# 1. Update Overleaf zip package
zip_path = "D:/Shimmy-Browser/shimmy_overleaf_package.zip"
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
    zipf.write("D:/Shimmy-Browser/shimmy_revised.tex", arcname="main.tex")
    zipf.write("D:/Shimmy-Browser/shimmy_references.bib", arcname="shimmy_references.bib")
    zipf.write("D:/Shimmy-Browser/README.md", arcname="README.txt")

print(f"Updated {zip_path} with synchronized clean references and audited main.tex.")

# 2. Check Word Count of shimmy_revised.tex
with open("D:/Shimmy-Browser/shimmy_revised.tex", "r", encoding="utf-8") as f:
    text = f.read()

non_comment_lines = [line for line in text.splitlines() if not line.strip().startswith("%")]
clean_text = "\n".join(non_comment_lines)
words = [w for w in re.findall(r"\b[A-Za-z0-9_-]+\b", clean_text)]
print(f"shimmy_revised.tex non-comment words: {len(words)} (Budget: 3200-3400 for exact 6 pages)")
