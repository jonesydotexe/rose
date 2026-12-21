"""ROSE-002. Join frozen inputs without changing source records."""
import csv
import hashlib
import json
import re
import sys
from pathlib import Path

MAP = Path(__file__).with_name("rose-002.csv")
LOCK = "08d67c8e3ac259e49fe485b2871abf5ddeb290174b96e7932f042165e4ca77f7"


def stage(rank):
    return 1 << (rank - 1).bit_length()


def verify(condition, reason):
    if not condition:
        raise ValueError(reason)


def crosswalk(path=MAP):
    raw = path.read_bytes()
    verify(hashlib.sha256(raw).hexdigest() == LOCK, "unreviewed crosswalk")
    rows = list(csv.DictReader(raw.decode().splitlines()))
    verify(len(rows) == len({r["id"] for r in rows}) == 1042, "identity collision")
    verify([int(r["candidate"]) for r in rows] == list(range(1, 1043)), "rank gap")
    verify(sorted(int(r["ucf12"]) for r in rows if r["ucf12"]) ==
           list(range(1, 797)), "UCF rank gap")
    return rows


def teaching(rows, ceiling):
    verify(type(ceiling) is int and ceiling in [2**n for n in range(10)], "invalid ceiling")
    by_id = {r["id"]: r for r in rows}
    verify(len(by_id) == len(rows), "duplicate ID")
    return [by_id[f"RV-{i:03}"] for i in range(1, ceiling + 1)]


def reconcile(sequence, candidate, earlier=None):
    index = crosswalk()
    verify(len(sequence) == 512 and len(candidate) == len(index), "incomplete inputs")
    for i, row in enumerate(sequence, 1):
        verify(row["id"] == f"RV-{i:03}" and row["stage"] == str(stage(i)),
               "teaching order or stage changed")
    result, seen = [], set()
    for link in index:
        rank = int(link["candidate"])
        item = candidate[rank - 1]
        word, uid = item["word"], link["id"]
        verify(re.fullmatch("[a-z]+", word) and word not in seen, "invalid or repeated root")
        seen.add(word)
        verify(type(item["rank"]) is int and item["rank"] == rank and
               item["stage"] == max(64, stage(rank)), "candidate rank or stage changed")
        canonical = uid.startswith("RV-")
        assigned = uid.startswith("UCF-R002-")
        verify(item["canonical_id"] == (uid if canonical else None) and
               item.get("extension_id") == (None if canonical or assigned else uid),
               "source identity changed")
        number = int(uid[3:]) if canonical else None
        level = stage(number) if canonical else None
        verify(item["original_stage"] == level, "original stage changed")
        if canonical:
            verify(sequence[number - 1]["word"] == word, "teaching root mismatch")
        old = int(link["ucf12"]) if link["ucf12"] else None
        if earlier is not None and old:
            prior = earlier[old - 1]
            verify(prior["word"] == word and prior["rank"] == old and
                   prior["stage"] == max(64, stage(old)), "UCF ranking changed")
        result.append(dict(id=uid, teaching_rank=number, teaching_stage=level,
                           ucf12_rank=old, source=item))
    return result


def pinned(path, digest):
    raw = Path(path).read_bytes()
    verify(hashlib.sha256(raw).hexdigest() == digest, "unexpected input: " + str(path))
    return raw


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit("Usage: reconcile.py teaching.csv candidate.json [ucf12.json]")
    seq = pinned(sys.argv[1], "1f3349b62acbc6d62ab35cdd540a7e33f94af612554c7d9f9c27fb84d91ef4a0")
    data = json.loads(pinned(sys.argv[2], "83cdbee0c3c48320731876477a9014feb3690279c05bc34aea38348992f596d3"))
    prior = None
    if len(sys.argv) == 4:
        prior = json.loads(pinned(sys.argv[3], "3423c150d3e6e22edcb8838f5770b9fcb9e6387c0806dbecd0700966f8046b8c"))["entries"]
    rows = reconcile(list(csv.DictReader(seq.decode().splitlines())), data["entries"], prior)
    json.dump(dict(schema="rose-002/1", records=rows,
                   metadata={k: v for k, v in data.items() if k != "entries"}), sys.stdout)
