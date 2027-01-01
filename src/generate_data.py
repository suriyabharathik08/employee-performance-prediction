"""Generate a reproducible synthetic employee performance dataset.

Uses only the Python standard library so it runs without extra packages.
"""

from __future__ import annotations

import csv
import random
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
OUTPUT_PATH = DATA_DIR / "employee_performance.csv"

DEPARTMENTS = ["Engineering", "Sales", "Marketing", "HR", "Finance", "Operations"]
EDUCATION_LEVELS = ["Bachelor", "Master", "PhD", "Diploma"]

FIELDNAMES = [
    "employee_id",
    "department",
    "age",
    "experience_years",
    "education_level",
    "projects_completed",
    "training_hours",
    "attendance_pct",
    "overtime_hours",
    "job_satisfaction",
    "work_life_balance",
    "performance_score",
    "performance_rating",
]


def score_to_rating(score: float) -> str:
    if score >= 82:
        return "High"
    if score >= 62:
        return "Medium"
    return "Low"


def generate_rows(count: int = 250, seed: int = 42) -> list[dict[str, object]]:
    rng = random.Random(seed)
    rows: list[dict[str, object]] = []

    for i in range(1, count + 1):
        department = rng.choice(DEPARTMENTS)
        age = rng.randint(22, 58)
        max_exp = max(0, age - 21)
        experience_years = rng.randint(0, min(max_exp, 30))
        education_level = rng.choices(
            EDUCATION_LEVELS, weights=[50, 30, 8, 12], k=1
        )[0]
        projects_completed = rng.randint(1, 20)
        training_hours = rng.randint(5, 120)
        attendance_pct = round(rng.uniform(72.0, 100.0), 1)
        overtime_hours = rng.randint(0, 40)
        job_satisfaction = rng.randint(1, 5)
        work_life_balance = rng.randint(1, 5)

        edu_bonus = {"Diploma": 0.0, "Bachelor": 2.0, "Master": 4.0, "PhD": 5.0}[
            education_level
        ]
        raw_score = (
            22.0
            + experience_years * 0.9
            + projects_completed * 1.4
            + training_hours * 0.12
            + (attendance_pct - 70.0) * 0.65
            + job_satisfaction * 3.5
            + work_life_balance * 2.0
            + edu_bonus
            - max(0, overtime_hours - 20) * 0.35
            + rng.gauss(0, 5.0)
        )
        performance_score = round(min(100.0, max(25.0, raw_score)), 1)
        performance_rating = score_to_rating(performance_score)

        rows.append(
            {
                "employee_id": f"EMP{i:04d}",
                "department": department,
                "age": age,
                "experience_years": experience_years,
                "education_level": education_level,
                "projects_completed": projects_completed,
                "training_hours": training_hours,
                "attendance_pct": attendance_pct,
                "overtime_hours": overtime_hours,
                "job_satisfaction": job_satisfaction,
                "work_life_balance": work_life_balance,
                "performance_score": performance_score,
                "performance_rating": performance_rating,
            }
        )

    return rows


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    rows = generate_rows()
    with OUTPUT_PATH.open("w", newline="", encoding="utf-8") as csvfile:
        writer = csv.DictWriter(csvfile, fieldnames=FIELDNAMES)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Generated {len(rows)} employee records at {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
