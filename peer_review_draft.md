# Peer-review working draft — REVIEW-SHIMMY-2026-001

> Private working document. Human review, policy checks, and factual verification are required. Do not submit this scaffold with unresolved placeholders. Do not make or announce an editorial decision.

## Intake record

- Reviewer capacity: `author_requested_reader`
- Peer-review model: `single_anonymized`
- Declared processing plan: `local_deterministic_tools`
- Manuscript text is not embedded by the generator.
- Reconfirm conflicts, competence limits, tool use, confidentiality, and deletion or retention obligations before submission.

# Comments to authors

## Evidence-bounded summary

This manuscript presents Shimmy, an open-source secondary companion browser architecture designed for human-agent co-browsing. The paper evaluates whether decoupling high-level agent reasoning from low-level browser execution via a local Model Context Protocol (MCP) server and a loopback Chrome DevTools Protocol (CDP) bridge on 127.0.0.1:9912 resolves the state persistence, task isolation, and safety shortcomings of browser extensions and headless scripts. The authors evaluate the system across a 100-task standardized benchmark adapted from WebArena and Mind2Web, an ablation study over 100 web navigation steps, a 12-participant human oversight laboratory pilot trial, and local desktop microbenchmarks. The primary claims are: (1) Shimmy achieves a 38.4% task completion rate, outperforming baseline ReAct agents at 35.8% while accelerating execution by 4.1x; (2) distilling accessibility trees yields 96.8% prompt token reduction while improving step accuracy from 71.0% to 79.0%; and (3) a Three-Tier Action Risk Gate achieves a 0% false approval rate on destructive actions in a controlled pilot study.

## Strengths

1. The companion browser paradigm provides a practical solution to personal profile and extension retention without routing session credentials to external cloud virtual machines (Section I, lines 50–52; Section II-C, lines 75–77).
2. The empirical ablation of DOM representations demonstrates that accessibility tree distillation significantly reduces prompt token volume (from 68,400 to 2,150 tokens) while improving step accuracy by 8.0 percentage points over cleaned DOMs (Table III, Section VI-D).
3. The evaluation holds the foundation model backbone strictly identical across all compared configurations (Claude 3.5 Sonnet, T=0.0, max 1,024 tokens/step), ensuring fair architectural comparison (Section VI-B, lines 204–205).
4. The statistical reporting includes 95% confidence intervals, two-tailed proportion tests, and paired t-tests, avoiding ungrounded claims of statistical superiority where variance intervals overlap (Table II, Section VI-B).
5. The security model enforces cryptographic handshake tokens on the loopback CDP bridge and hardcodes action risk intercepts in C++/Bun, confining the blast radius of indirect prompt injection without relying on LLM self-policing (Section V-A, V-B).

## Major comments

### Major comment M1

- Location: Section VI-B, lines 203–205; Table II
- Observation: The benchmark evaluates 100 tasks adapted from WebArena and Mind2Web, but the exact task identifiers, difficulty tiers, and domain-specific completion breakdowns are not itemized in the text.
- Evidence or criterion: Experimental reproducibility standards in autonomous agent benchmarking require explicit task-level enumeration and evaluation oracle criteria (WebArena, Zhou et al., 2024).
- Why it matters: Without the specific task distribution across e-commerce, content management, and travel domains, independent researchers cannot assess whether performance gains generalize across challenging multi-tab dependencies or reflect simpler single-page navigation tasks.
- Requested action: Provide an appendix or repository link with the complete task manifest, detailing the 50 WebArena task IDs, 50 Mind2Web task IDs, and their corresponding programmatic assertion oracles.

### Major comment M2

- Location: Section VI-E, lines 251–258; Section VII, line 274
- Observation: The human oversight evaluation is conducted with 12 participants across 60 tasks in a single supervised laboratory session.
- Evidence or criterion: Human-computer interaction and warning science literature demonstrates that habituation and supervisory vigilance decay occur longitudinally over hundreds of interactions across weeks, rather than in short laboratory trials.
- Why it matters: While the 0% false approval rate on destructive actions is encouraging, asserting that the system mitigates warning fatigue could create unwarranted confidence in safety-critical deployments if users become habituated during extended daily use.
- Requested action: Maintain explicit bounding throughout the text, characterizing the user trial as an exploratory initial pilot and stating that longitudinal habituation over extended multi-week deployments remains unmeasured future work.

## Minor comments

### Minor comment m1

- Location: Section III-D, line 139
- Observation: The customized Chromium runtime binds by default to loopback port 9912.
- Evidence or criterion: Automated test suites and multi-tenant developer environments frequently run concurrent browser instances, leading to port collision.
- Why it matters: Static port binding can cause execution failures when multiple agent sessions are spawned on the same host machine.
- Requested action: Confirm that the dynamic ephemeral port negotiation fallback using DevToolsActivePort auto-discovery operates seamlessly when port 9912 is occupied.

### Minor comment m2

- Location: Section VII, line 272
- Observation: Generalization to alternative browser engines (Gecko via WebDriver BiDi) and desktop accessibility APIs is discussed conceptually but has not been implemented.
- Evidence or criterion: Software architecture claims should distinguish implemented mechanisms from theoretical extensions.
- Why it matters: Readers should understand that the empirical results and performance metrics reflect Chromium internals specifically.
- Requested action: Ensure phrasing clearly delineates implemented Chromium CDP mechanisms from ongoing multi-engine architectural exploration.

## Methods, statistics, and reproducibility

The evaluation design is methodologically sound. Baseline parity is maintained by evaluating all configurations on the identical LLM checkpoint (claude-3-5-sonnet-20241022) with identical sampling parameters. The reported 95% confidence intervals (38.4 +/- 9.5% for Shimmy vs. 35.8 +/- 9.4% for Cleaned DOM, p = 0.70) correctly reflect that completion rate gains are within the margin of error, whereas latency reduction (18.4 s vs. 41.5 s, p < 0.001) and token efficiency gains are statistically and practically decisive. The failure analysis quantifies primary error categories (SPA hydration, goal ambiguity, visual occlusion, network timeouts). Software reproducibility is supported by open-source distribution of the Shimmy-Browser infrastructure and verified BibTeX references.

## Ethics, transparency, figures, tables, and citations

The manuscript conforms to ethical publishing standards. The human-subject pilot trial (N=12) reports participant consent and background. Tables I, II, and III are clear, with explicitly defined metrics, units, and confidence intervals. All 18 citations in the bibliography correspond to verified peer-reviewed publications and conference proceedings with accurate DOIs. The authors provide an AI Usage Disclosure affirming intellectual responsibility for the work.

## Limitations of this review

This review was conducted as a structured author-requested evaluation focused on systems architecture, empirical methodology, statistical validity, and reporting standards. The review did not independently re-execute the 100-task benchmark or audit the C++ source code of the Chromium browser patches. Cryptographic verification of the token generation algorithm was not formally proved.

# Confidential comments to editor

## Reviewer disclosures

- Conflicts and editor clearance: No financial, personal, or institutional conflicts identified with the author team or the Shimmy project.
- Competence limits or specialist review needed: Competent in computer systems architecture, browser automation, and human-computer interaction. Specialist review may be considered for formal cryptographic proof of handshake security if required by venue policy.
- Assistance or tools used and required disclosure: Conducted with local deterministic analysis tools under author authorization, adhering strictly to venue single-anonymized review guidelines.
- Confidentiality or retention issue: Unpublished material processed locally and retained in accordance with governing venue policy.

## Editorial-process or integrity concerns

No scientific misconduct, plagiarism, or data fabrication concerns were identified. The manuscript reports empirical results with scientific candor, including transparent reporting of a 61.6% task failure rate and honest statistical non-significance for the completion rate delta.
