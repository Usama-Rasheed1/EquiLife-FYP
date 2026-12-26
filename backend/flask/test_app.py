"""Run with: python -W ignore -m unittest (from backend/flask)"""
import unittest

from app import FEATURES, app


class PredictTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_returns_a_known_trend(self):
        res = self.client.post("/predict", json={name: 3 for name in FEATURES})
        self.assertEqual(res.status_code, 200)
        self.assertIn(res.get_json()["trend"], ["Improving", "Stable", "Worsening"])

    def test_refuses_missing_wrong_and_out_of_range_scores(self):
        good = {name: 3 for name in FEATURES}
        for bad in [{}, [], {**good, "gad_w1": None}, {**good, "ghq_w1": 13}, {**good, "phq_w1": "5"}]:
            self.assertEqual(self.client.post("/predict", json=bad).status_code, 400)


if __name__ == "__main__":
    unittest.main()
