# ROSE-003 · Registry v1

Run from the repository root with Python 3.11+. Pipe the output of the
ROSE-002 reconciler into python3 -B tools/registry.py. Save to a fresh
private file and check exit status before replacing an existing snapshot.
The JSON Schema in tools/registry.schema.json describes structure.
registry.validate additionally checks the frozen crosswalk and lifecycle.
Use only verified ROSE-002 inputs for initial migration. The record digest
detects accidental changes after migration. It cannot authenticate a source.

With tools on the Python path, import registry. migrate(data) preserves
the original document under data and accepts a valid v1 snapshot unchanged
by value. Unknown versions fail. ranked(doc, "teaching", 8) returns U8.
For "candidate" or "ucf12" the bound is an inclusive rank. Omitting the
bound returns the entire active order. Results are independent copies.

retire(doc, extension_id) reserves the ID permanently and returns a new
revision. Retired records remain in data for history. No ranks shift.
Require compatible(trusted_previous, proposed) before accepting updates.
Only unchanged data and monotonic retirement are supported. New allocations,
canonical retirement and reranking require a separately reviewed migration.
The caller retains the last accepted revision to prevent rollback.
