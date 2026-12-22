"""Exercise the actual contract with a small deterministic host double."""

import json
from types import SimpleNamespace as NS
import sys
import unittest


class Return:
    def __init__(self, data):
        self.calldata = data


def vote(propose, validate):
    answer = propose()
    if not validate(Return(answer)):
        raise ValueError("disagreement")
    return answer


A, B, C, D = ["0x" + s * 40 for s in "abcd"]
gl = NS(
    Contract=object,
    message=NS(sender_address=A),
    public=NS(view=lambda f: f, write=lambda f: f),
    vm=NS(UserError=ValueError, Return=Return, run_nondet_unsafe=vote),
    nondet=NS(web=NS()),
)
sys.modules["genlayer"] = NS(gl=gl, TreeMap=dict)
import contract as c


def answers(a, b=None):
    it = iter([a, a if b is None else b])
    gl.nondet.exec_prompt = lambda *args, **kwargs: next(it)


class ContractTests(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = A
        self.app = c.Restitch()
        self.rows = [[10, 30, "Call now"], [20, 60, "Reply now"], [75, 85, "Status"]]
        self.key = self.app.propose("x", B, 100, 40, json.dumps(self.rows))

    def test_uncertainty(self):
        for target, state in [(40, "REVIEW"), (15, "CLEAR"), (41, "SHORT")]:
            result = c.outcome(100, target, self.rows, ["ACTIVE", "ACTIVE", "UNCLEAR"])
            self.assertEqual(
                result, {"state": state, "guaranteed": [60, 75], "possible": [60, 100]}
            )

    def test_decline(self):
        with self.assertRaises(ValueError):
            self.app.respond(self.key, True)
        gl.message.sender_address = B
        self.app.respond(self.key, False)
        with self.assertRaises(ValueError):
            self.app.respond(self.key, True)
        with self.assertRaises(ValueError):
            self.app.assess(self.key)

    def test_clearance_once(self):
        gl.message.sender_address = B
        self.app.respond(self.key, True)
        answers({"effects": ["ACTIVE", "ACTIVE", "PASSIVE"]})
        self.assertEqual(self.app.assess(self.key), "CLEAR")
        gl.message.sender_address = C
        with self.assertRaises(ValueError):
            self.app.consume(self.key, "r")
        gl.message.sender_address = B
        self.app.consume(self.key, "r")
        with self.assertRaises(ValueError):
            self.app.consume(self.key, "s")

    def test_disagreement(self):
        gl.message.sender_address = B
        self.app.respond(self.key, True)
        answers({"effects": ["ACTIVE"] * 3}, {"effects": ["PASSIVE"] * 3})
        with self.assertRaises(ValueError):
            self.app.assess(self.key)
        self.assertEqual(json.loads(self.app.record(self.key))["state"], "SEALED")

    def test_invalid_time(self):
        with self.assertRaises(ValueError):
            self.app.propose("y", B, 100, 20, json.dumps(self.rows[::-1]))

    def test_nested_and_touching(self):
        self.assertEqual(
            c.longest(
                100, [[0, 50, ""], [25, 30, ""], [50, 100, ""]], ["ACTIVE"] * 3, True
            ),
            [100, 100],
        )
