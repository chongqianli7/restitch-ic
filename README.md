# Restitch

[Contract](https://explorer-studio.genlayer.com/address/0x7B3a88781aCB45eb830AAC8b9Ae923D28dDf6AD2) · [Signed timeline](evidence.json) · [Source](contract.py)

A rota coordinator and an on-call participant agree on when messages arrived, but a status notification and a demand for immediate action affect a quiet block differently. Restitch freezes the timeline under both signatures, evaluates the meaning of each note and computes the longest defensible uninterrupted interval.

## Example

A [480-minute timeline](https://explorer-studio.genlayer.com/transactions/0x78e1b9d3ded98c58564a40111a74dacf370a7693cb4a49b3b44c5af37330162e) requires a 300-minute block. An urgent call spans minutes 40–80, and active restoration spans 60–100. A message at 175–200 explicitly requires no action. The [assessment](https://explorer-studio.genlayer.com/transactions/0x874b512a297a691c1fb414f09facf146c040707a5d6eea5e5047458e56d5ca89) merges the first two intervals and leaves 100–480 as a 380-minute block. The designated peer [used that clearance](https://explorer-studio.genlayer.com/transactions/0x7dde6605e673f18008f3fa048ca15a8cb6740bd4e190c8e6faeaa09ca5e45477) for Crew42.

If the last message were ambiguous, treating it as active would leave only 280 consecutive minutes at the end. The possible 380 and guaranteed 280 would straddle the target, producing REVIEW.

## Integrate

Deploy `contract.py` with no constructor arguments. [evidence.json](evidence.json) contains exact method arguments and public signers. Keys combine the lowercase proposer address, slash and reference. All methods return strings.

| Call | Effect |
| --- | --- |
| `propose(ref, peer, span, target, timeline)` | Store PROPOSED. Use an alphanumeric reference (1–24), a distinct peer address and integer minute counts with 1 ≤ target ≤ span ≤ 1440. |
| `respond(key, accept)` | Only the peer can sign the exact record or permanently decline. The boolean selects SEALED or DECLINED. |
| `assess(key)` | Anyone can request consensus over a SEALED timeline once. A failed consensus leaves it sealed. |
| `consume(key, rota)` | Only the peer can attach a 1–48 character alphanumeric rota reference to CLEAR. This makes the record USED exactly once. |
| `record(key)` | Read JSON, or an empty string for an unknown key. |

The timeline is a JSON string of 1–10 rows in ascending start order. Each row is `[start, end, note]`, with a positive half-open interval inside the chosen span and a 6–200 character description. Overlap is allowed. No party can edit a proposed record. Revisions use a new reference.

## Decision boundary

Validators receive the note list without the target, timestamps, parties or outcome. Each independently labels every row ACTIVE, PASSIVE or UNCLEAR. Immediate obligations and performed work interrupt the block. Explicitly optional, deferred or informational messages do not. Ambiguous or conflicting wording remains uncertain. Exact agreement on the ordered labels is required even when two label lists would produce the same overall verdict.

Two linear scans merge nested, overlapping and touching intervals. One treats every uncertainty as an interruption. The other treats none of them as interruptions. Each returns the earliest longest gap. If the guaranteed gap meets the target the state is CLEAR. If even the possible gap falls short it is SHORT. All remaining cases go to REVIEW. Only CLEAR is consumable.

The policy is a scheduling convention. It does not establish legal compliance, fitness for duty or the truth of the signed timeline. Correlated model mistakes and missing reports remain possible. Clearance is unique per key, with no global deduplication of shifts. All notes are public. Avoid personal or confidential data.

## Reproduce the checks

Use Node.js 24 and Python 3.12. Run `npm ci`, then `npm test` for local contract tests. The host double supplies two controlled validator outputs, including disagreement cases. `genvm-lint check contract.py` checks the contract with genvm-linter 0.11.0.

Run `npm run verify` for a read-only check against Stable Studionet (61999). It compares source bytes, signers, target, encoded calls, finality, majority decisions, successful execution and the recorded state. Verification depends on the development network retaining this history.
