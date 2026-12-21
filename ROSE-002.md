# ROSE-002 · Teaching and ranking crosswalk

This proposal preserves three independent orders. The frozen map in
tools/rose-002.csv joins each identity to its candidate rank and optional
UCF 0.12 rank. Blank means absent from that earlier list. Both rankings
use power-of-two ceilings with a minimum of 64. Keep the source stage
and audit_previous_rank intact. Neither determines lesson membership.

Only RV-001 through RV-512 have teaching ranks in this revision.
Each lesson includes ranks 1 through its ceiling. Use teaching(rows, 8)
for be, not, to, or, i, you, it, is. The numeric demo IDs are display
aliases. Extensions never fill teaching slots. The audit candidate moves
511 ranks and 396 stages relative to teaching. All original stages agree.

Keep the 512 RV and 251 existing extension IDs. For the 279 remaining
entries, allocate UCF-R002-001 through UCF-R002-279 once in ascending
ASCII root order. Freeze these assignments. Never regenerate them from
later spelling or rank changes. A new revision needs a reviewed migration
by ID, explicit new allocations, retired IDs reserved and updated tests.
A lexical ID does not assign ownership of an AnthroSoftware operation.

## Reproduction

From the repository root with Python 3.11 or later, use the original
byte streams. Input digests are pinned in tools/reconcile.py. The candidate
also matches jonesydotexe/anthrosoftware at d381c2feb9e0db76d96ba7419bd4e25fa8ac5e5d
under apps/think/core/rose/vocabulary.json.

```sh
python3 -B tools/test_reconcile.py -v
python3 -B tools/reconcile.py rose_u_512_ordered.csv rose-reconciled-candidate.json rose-ucf-v12.json > /tmp/rose-local.json
```

The third input is optional for consumers using the frozen earlier ranks.
Output schema rose-002/1 wraps each unmodified source record with id,
teaching_rank, teaching_stage and ucf12_rank. Original metadata describes
the input, including the historical missing ID count. Use the wrapper id
for lookups. Keep generated output private pending vocabulary licence review.

CI exercises the real crosswalk with synthetic words. Local replay checks
the actual words and source files. Do not publish raw inputs or generated
outputs with Pages. Think and CELS still need separate consumer migrations.
