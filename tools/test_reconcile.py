import copy
import unittest
from reconcile import crosswalk, reconcile, stage, teaching


class Governance(unittest.TestCase):
    def setUp(self):
        self.links = crosswalk()
        self.seq, self.data, self.old = [], [], [None] * 796
        for i in range(1, 513):
            self.seq.append(dict(id=f"RV-{i:03}", stage=str(stage(i))))
        for i, link in enumerate(self.links, 1):
            uid = link["id"]
            word = "root" + "".join(chr(97 + int(d)) for d in str(i))
            item = dict(word=word, canonical_id=None, original_stage=None,
                        rank=i, stage=max(64, stage(i)))
            if uid.startswith("RV-"):
                n = int(uid[3:])
                self.seq[n - 1]["word"] = word
                item.update(canonical_id=uid, original_stage=stage(n))
            elif not uid.startswith("UCF-R002-"):
                item["extension_id"] = uid
            if link["ucf12"]:
                j = int(link["ucf12"])
                self.old[j - 1] = dict(word=word, rank=j, stage=max(64, stage(j)))
            self.data.append(item)

    def join(self):
        return reconcile(self.seq, self.data, self.old)

    def test_progression(self):
        rows = self.join()
        for k in range(10):
            seq = teaching(rows, 2**k)
            self.assertEqual([r["teaching_rank"] for r in seq], list(range(1, 2**k + 1)))
            self.assertEqual(seq[-1]["teaching_stage"], 2**k)
        self.assertEqual(seq[0]["source"]["stage"], 64)
        self.assertEqual(sum(r["source"]["stage"] != r["teaching_stage"] for r in seq), 396)
        self.assertEqual(sum(r["source"]["rank"] != r["teaching_rank"] for r in seq), 511)
        for bad in (0, 3, True, 1024):
            with self.assertRaises(ValueError):
                teaching(rows, bad)

    def test_identity_and_preservation(self):
        before = copy.deepcopy(self.data)
        rows = self.join()
        self.assertEqual([r["source"] for r in rows], before)
        self.assertEqual(len({r["id"] for r in rows}), 1042)
        self.assertEqual({r["id"] for r in rows if r["id"].startswith("UCF-R002-")},
                         {f"UCF-R002-{i:03}" for i in range(1, 280)})
        self.assertEqual(sum(r["teaching_stage"] is None for r in rows), 530)
        self.assertEqual(sum(r["ucf12_rank"] is not None for r in rows), 796)
        self.assertEqual(rows, self.join())

    def test_reject_drift(self):
        for record, field, value in [
            (self.seq[0], "stage", "64"), (self.seq[1], "word", "changed"),
            (self.data[0], "canonical_id", "RV-002"), (self.data[0], "rank", 2),
            (self.data[0], "original_stage", 64), (self.data[0], "stage", 1),
            (self.data[9], "word", self.data[0]["word"]), (self.old[0], "rank", 2),
            (next(x for x in self.data if x.get("extension_id")), "extension_id", "RV-001")
        ]:
            with self.subTest(field=field, value=value):
                prev = record[field]
                record[field] = value
                with self.assertRaises(ValueError):
                    self.join()
                record[field] = prev
        self.data.pop()
        with self.assertRaises(ValueError):
            self.join()


if __name__ == "__main__":
    unittest.main()
