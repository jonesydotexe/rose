"""Versioned ROSE registry. All operations return independent snapshots."""
from copy import deepcopy
from hashlib import sha256
import json
import sys

from reconcile import reconcile, teaching, verify

VERSION = "rose-registry/1"
ORDERS = ("teaching", "candidate", "ucf12")


def encode(obj):
    return json.dumps(obj, allow_nan=False, sort_keys=True, separators=(",", ":"))


def fingerprint(records):
    return sha256(encode(records).encode()).hexdigest()


def check_legacy(data):
    verify(isinstance(data, dict) and set(data) == {"schema", "records", "metadata"}
           and data["schema"] == "rose-002/1" and isinstance(data["metadata"], dict),
           "unsupported reconciliation")
    rows = data["records"]
    verify(isinstance(rows, list) and len(rows) == 1042, "incomplete registry")
    try:
        seq = [dict(id=r["id"], word=r["source"]["word"], stage=str(r["teaching_stage"]))
               for r in teaching(rows, 512)]
        expected = reconcile(seq, [r["source"] for r in rows])
        verify(encode(expected) == encode(rows), "crosswalk mismatch")
    except (KeyError, TypeError, AttributeError) as exc:
        raise ValueError("malformed record") from exc


def validate(doc):
    verify(isinstance(doc, dict) and set(doc) ==
           {"schema", "revision", "baseline", "retired", "data"}
           and doc["schema"] == VERSION, "unsupported registry")
    check_legacy(doc["data"])
    rows = doc["data"]["records"]
    verify(doc["baseline"] == fingerprint(rows), "record integrity failure")
    retired = doc["retired"]
    extensions = {r["id"] for r in rows if r["teaching_rank"] is None}
    verify(isinstance(retired, list) and all(isinstance(i, str) and i in extensions
           for i in retired) and retired == sorted(set(retired)), "invalid retirement")
    verify(type(doc["revision"]) is int and doc["revision"] == 1 + len(retired),
           "revision mismatch")


def migrate(data):
    if isinstance(data, dict) and data.get("schema") == VERSION:
        validate(data)
        return deepcopy(data)
    check_legacy(data)
    return dict(schema=VERSION, revision=1, baseline=fingerprint(data["records"]),
                retired=[], data=deepcopy(data))


def compatible(old, new):
    validate(old)
    validate(new)
    return (encode(old["data"]) == encode(new["data"]) and
            set(old["retired"]) <= set(new["retired"]))


def retire(doc, uid):
    validate(doc)
    verify(isinstance(uid, str) and uid not in doc["retired"], "invalid or retired ID")
    result = deepcopy(doc)
    result["retired"] = sorted(result["retired"] + [uid])
    result["revision"] += 1
    validate(result)
    return result


def ranked(doc, order, ceiling=None):
    validate(doc)
    verify(order in ORDERS, "unknown ranking")
    rows = doc["data"]["records"]
    if order == "teaching":
        return deepcopy(teaching(rows, 512 if ceiling is None else ceiling))
    key = (lambda r: r["source"]["rank"]) if order == "candidate" else (
        lambda r: r["ucf12_rank"])
    limit = 1042 if order == "candidate" else 796
    if ceiling is not None:
        verify(type(ceiling) is int and 1 <= ceiling <= limit, "invalid rank bound")
        limit = ceiling
    retired = set(doc["retired"])
    return deepcopy(sorted((r for r in rows if r["id"] not in retired and
                            key(r) is not None and key(r) <= limit), key=key))


if __name__ == "__main__":
    print(encode(migrate(json.load(sys.stdin))))
