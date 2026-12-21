import unittest
from copy import deepcopy
import json
import registry as reg
import test_reconcile


class Registry(unittest.TestCase):
    def setUp(self):
        fixture = test_reconcile.Governance()
        fixture.setUp()
        self.data = dict(schema="rose-002/1", records=fixture.join(), metadata={"a": [1]})
        self.doc = reg.migrate(self.data)

    def test_roundtrip(self):
        self.assertEqual(reg.migrate(json.loads(reg.encode(self.doc))), self.doc)
        self.assertEqual(self.doc["data"], self.data)
        self.data["metadata"]["a"].clear()
        self.assertEqual(self.doc["data"]["metadata"]["a"], [1])

    def test_orders(self):
        for size in [2**i for i in range(10)]:
            self.assertEqual(len(reg.ranked(self.doc, "teaching", size)), size)
        for name, n in [("candidate", 1042), ("ucf12", 796)]:
            rows = reg.ranked(self.doc, name)
            ranks = [r["source"]["rank"] if name == "candidate" else r["ucf12_rank"]
                     for r in rows]
            self.assertEqual(ranks, list(range(1, n + 1)))
            self.assertEqual(reg.ranked(self.doc, name, 8), rows[:8])
        for name, bound in [("bad", 1), ("candidate", True), ("ucf12", 797)]:
            with self.assertRaises(ValueError):
                reg.ranked(self.doc, name, bound)

    def test_lifecycle(self):
        uid = "UCF-R002-001"
        nxt = reg.retire(self.doc, uid)
        self.assertTrue(reg.compatible(self.doc, nxt))
        self.assertFalse(reg.compatible(nxt, self.doc))
        for name in reg.ORDERS:
            self.assertEqual(reg.ranked(nxt, name),
                             [r for r in reg.ranked(self.doc, name) if r["id"] != uid])
        for bad in ["RV-001", "unknown", uid]:
            with self.assertRaises(ValueError):
                reg.retire(nxt, bad)

    def test_corruption(self):
        for change in [dict(schema="future"), dict(revision=True), dict(retired=["RV-001"]),
                       dict(baseline=""), dict(extra=1)]:
            with self.assertRaises(ValueError):
                reg.migrate({**self.doc, **change})
        for change in [dict(teaching_rank=True), dict(ucf12_rank=0), dict(id="RV-002")]:
            bad = deepcopy(self.data)
            bad["records"][0].update(change)
            with self.assertRaises(ValueError):
                reg.migrate(bad)
        self.doc["data"]["records"][0]["source"]["word"] = "changed"
        with self.assertRaises(ValueError):
            reg.validate(self.doc)
        self.doc["baseline"] = reg.fingerprint(self.doc["data"]["records"])
        self.assertFalse(reg.compatible(reg.migrate(self.data), self.doc))


if __name__ == "__main__":
    unittest.main()
