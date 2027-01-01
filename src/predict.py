"""Run a sample prediction using the trained Employee Performance model."""

from __future__ import annotations

import argparse
from pathlib import Path

import joblib
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT_DIR / "models" / "performance_model.joblib"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Predict employee performance rating.")
    parser.add_argument("--department", default="Engineering")
    parser.add_argument("--age", type=int, default=30)
    parser.add_argument("--experience-years", type=int, default=6)
    parser.add_argument("--education-level", default="Bachelor")
    parser.add_argument("--projects-completed", type=int, default=12)
    parser.add_argument("--training-hours", type=int, default=48)
    parser.add_argument("--attendance-pct", type=float, default=94.0)
    parser.add_argument("--overtime-hours", type=int, default=10)
    parser.add_argument("--job-satisfaction", type=int, choices=[1, 2, 3, 4, 5], default=4)
    parser.add_argument("--work-life-balance", type=int, choices=[1, 2, 3, 4, 5], default=4)
    return parser.parse_args()


def main() -> None:
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model not found at {MODEL_PATH}. Run 'python src/train.py' first."
        )

    args = parse_args()
    sample = pd.DataFrame(
        [
            {
                "department": args.department,
                "age": args.age,
                "experience_years": args.experience_years,
                "education_level": args.education_level,
                "projects_completed": args.projects_completed,
                "training_hours": args.training_hours,
                "attendance_pct": args.attendance_pct,
                "overtime_hours": args.overtime_hours,
                "job_satisfaction": args.job_satisfaction,
                "work_life_balance": args.work_life_balance,
            }
        ]
    )

    model = joblib.load(MODEL_PATH)
    prediction = model.predict(sample)[0]
    probabilities = model.predict_proba(sample)[0]
    classes = list(model.classes_)

    print(f"Predicted Performance Rating: {prediction}")
    print("Class Probabilities:")
    for label, prob in sorted(zip(classes, probabilities), key=lambda x: -x[1]):
        print(f"  {label}: {prob:.2%}")


if __name__ == "__main__":
    main()
