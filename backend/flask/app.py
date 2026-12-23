"""Trend prediction service. Called by the EquiLife backend, not by browsers."""
import os
import pickle

import pandas as pd
from flask import Flask, jsonify, request

HERE = os.path.dirname(os.path.abspath(__file__))
MAX_SCORE = {"gad": 21, "phq": 27, "ghq": 12}

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

# Only load a model file you trust: unpickling can run code.
with open(os.path.join(HERE, "mental_health_model.pkl"), "rb") as f:
    model = pickle.load(f)

FEATURES = [str(name) for name in model.feature_names_in_]


def read_scores(data):
    """Returns the scores in the order the model expects, or raises ValueError."""
    if not isinstance(data, dict):
        raise ValueError("Send a JSON object with the scores.")
    scores = []
    for name in FEATURES:
        value = data.get(name)
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"{name} must be a number.")
        if not 0 <= value <= MAX_SCORE[name[:3]]:
            raise ValueError(f"{name} is out of range.")
        scores.append(value)
    return scores


@app.get("/health")
def health():
    return jsonify({"ok": True})


@app.post("/predict")
def predict():
    try:
        scores = read_scores(request.get_json(silent=True))
    except ValueError as err:
        return jsonify({"ok": False, "code": "VALIDATION_ERROR", "message": str(err)}), 400
    frame = pd.DataFrame([scores], columns=FEATURES)
    probabilities = model.predict_proba(frame)[0]
    return jsonify({
        "ok": True,
        "trend": str(model.predict(frame)[0]),
        "probabilities": {str(c): float(p) for c, p in zip(model.classes_, probabilities)},
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")))
