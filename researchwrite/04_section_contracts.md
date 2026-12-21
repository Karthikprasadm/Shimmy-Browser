# 04_section_contracts.md — Section Contracts & Claim Boundaries

## Section 1: Introduction & Motivation
- **Purpose**: Establish why current AI web agents fail in real human environments.
- **Allowed Claims**: Extensions suffer from context pollution; cloud AI browsers mandate user credential transfer; headless agents lack live human intervention.
- **Forbidden Claims**: Do not claim Chrome or Chromium is obsolete. Shimmy is explicitly a *companion* browser.

## Section 2: Formal Problem Formulation
- **Purpose**: Define web agent execution mathematically.
- **Allowed Claims**: Formal POMDP $\mathcal{M} = (\mathcal{S}, \mathcal{A}, \mathcal{T}, \mathcal{R}, \Omega, \mathcal{O}, \gamma)$; action space partitioning $\mathcal{A} = \mathcal{A}_{\text{read}} \cup \mathcal{A}_{\text{nav}} \cup \mathcal{A}_{\text{mutate}}$.
- **Forbidden Claims**: Do not claim optimal policy convergence proofs (web DOMs are non-stationary).

## Section 3: Empirical Methodology ($N=36$ Study)
- **Purpose**: Specify the between-subjects evaluation protocol.
- **Allowed Claims**: Pre-registered hypotheses on $CR$, NASA-TLX, and safety verification latency.
- **Forbidden Claims**: Do not present planned $N=36$ study results as completed facts; clearly delineate $N=12$ pilot results from the $N=36$ pre-registration plan.

## Section 4: Threats to Validity & Limitations
- **Purpose**: Articulate boundaries and failure modes.
- **Allowed Claims**: Client-side hydration delays ($41.9\%$ failure share), shadow DOMs, and long-horizon memory decay.
- **Forbidden Claims**: Do not claim zero failure rates.
