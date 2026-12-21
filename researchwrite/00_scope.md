# 00_scope.md — Research Proposal Scope & Task Boundary

**Project Title**: Empirical Evaluation of Agent-Native Secondary Browsing: Task Completion, Cognitive Load, and Oversight Safety on Standardized Web Workflows  
**Target Venues**: ACM CHI / ACM UIST (Systems & Empirical HCI Track)  
**Parent System**: Shimmy (Shimmy-Browser)  
**Status**: Formal Research Proposal & Pre-Registration Plan  

---

## 1. Core Problem Statement & Research Question
- **Core Dilemma**: While modern LLM browser agents demonstrate technical feasibility in automated benchmarks, real users face severe cognitive friction, fear of unauthorized actions, and extension-induced tab competition in their daily browsers.
- **Central Research Question**:  
  *Does an agent-native secondary browser architecture (Shimmy) with dedicated tab isolation, hardcoded 3-tier action gating, and video-style audit replay significantly increase task completion rates and reduce human cognitive load compared to traditional browser extensions and manual multi-window co-browsing?*

## 2. In-Scope vs. Out-of-Scope Boundaries
### In-Scope:
1. End-to-end human-subject study ($N=36$, between-subjects factorial design across 3 arms: Shimmy vs. Extension Assistant vs. Manual Co-Browsing).
2. Standardized task execution over 60 complex workflows adapted from WebArena and Mind2Web.
3. NASA-TLX cognitive load index, task completion rate ($CR$), wall-clock duration, and false approval rate on destructive actions.
4. Quantitative analysis of the 3-Tier Action Risk Gate and session replay scrubber.

### Out-of-Scope:
1. Re-training foundation language models from scratch.
2. Replacing Google Chrome as a user's general daily driver.
3. Mobile or touch-screen browser interfaces.
