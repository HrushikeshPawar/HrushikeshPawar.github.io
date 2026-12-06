---
title: "Notes from the Lean Refactor Arena"
subtitle: "Building a team of language-model agents that make Lean proofs cheaper"
date: 2026-11-28
weight: 0
status: in-progress
track: B/code-intelligence
cap: 12000
artifact: "workshop paper, run data and version history from a closed-track entry"
claim: "When agents refactor proofs, the harness should do all the measuring: models decide what to try, Lean decides what counts."
---

This series is the longer story behind the paper *The Harness Measures, the Agents Refactor: A System for Lean Proof Refactoring*, written for the VeriCodeGen workshop at NeurIPS 2026.

The Lean Refactor Arena gave 60 problems, each with a working Lean 4 proof, and asked for a cheaper proof: fewer tokens, fewer heartbeats, and still compiling on every listed Lean toolchain. My closed-track entry ran a team of language-model agents inside a harness built on one rule: the harness measures, and the agents refactor.

The paper covers the system. This series covers the rest, in two parts.

## Posts

1. [**Don't Let the Agent Guess (Building the harness).**](/essays/dont-let-the-agent-guess/) What the arena asks for, what I built, how the harness changed from version to version, and which ideas worked and which didn't.
2. **Looking back.** What other teams did, where my entry fell short, and what I would do differently next time. *(coming soon)*

*This page will link each post as it goes up.*
