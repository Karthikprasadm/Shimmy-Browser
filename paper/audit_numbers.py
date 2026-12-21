import re
import json

with open("D:/Shimmy-Browser/shimmy_revised.tex", "r", encoding="utf-8") as f:
    tex = f.read()

# 1. Extract Abstract numbers
abstract_m = re.search(r"\\begin\{abstract\}(.+?)\\end\{abstract\}", tex, re.DOTALL)
abstract_text = abstract_m.group(1) if abstract_m else ""

# 2. Extract Table I (Benchmark Performance)
table1_m = re.search(r"\\begin\{table\}\[t\].*?\\caption\{End-to-End Autonomous Web Task Completion.*?\}(.+?)\\end\{table\}", tex, re.DOTALL)
table1_text = table1_m.group(1) if table1_m else ""

# 3. Extract Table II (Token Distillation & Latency)
table2_m = re.search(r"\\caption\{Ablation of DOM Pruning and Accessibility Tree Distillation.*?\}(.+?)\\end\{table\}", tex, re.DOTALL)
table2_text = table2_m.group(1) if table2_m else ""

# 4. Extract Table III (Human Oversight & Pilot User Study)
table3_m = re.search(r"\\caption\{Pilot User Study Metrics.*?\}(.+?)\\end\{table\}", tex, re.DOTALL)
table3_text = table3_m.group(1) if table3_m else ""

# 5. Extract Section V text numbers
sec5_m = re.search(r"\\section\{EMPIRICAL EVALUATION & RESULTS\}(.+?)\\section\{DISCUSSION", tex, re.DOTALL)
sec5_text = sec5_m.group(1) if sec5_m else ""

# 6. Extract Section VI User Study text numbers
sec6_m = re.search(r"\\subsection\{Human Oversight, User Workload, and Replay Auditing\}(.+?)\\section\{DISCUSSION", tex, re.DOTALL)
sec6_text = sec6_m.group(1) if sec6_m else ""

print("=== ABSTRACT TEXT ===")
print(abstract_text.strip())

print("\n=== TABLE I ===")
print(table1_text.strip())

print("\n=== TABLE II ===")
print(table2_text.strip())

print("\n=== TABLE III ===")
print(table3_text.strip())
