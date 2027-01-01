"""Streamlit web app for Employee Performance Prediction."""

from __future__ import annotations

from pathlib import Path

import joblib
import pandas as pd
import streamlit as st

ROOT_DIR = Path(__file__).resolve().parent
MODEL_PATH = ROOT_DIR / "models" / "performance_model.joblib"

DEPARTMENTS = ["Engineering", "Sales", "Marketing", "HR", "Finance", "Operations"]
EDUCATION_LEVELS = ["Diploma", "Bachelor", "Master", "PhD"]


def main() -> None:
    st.set_page_config(page_title="Employee Performance Prediction", layout="centered")
    st.title("Employee Performance Prediction")
    st.write("Predict an employee's performance rating (`Low`, `Medium`, or `High`).")

    if not MODEL_PATH.exists():
        st.error(
            "Trained model not found. Run `python src/train.py` first to generate "
            "`models/performance_model.joblib`."
        )
        return

    model = joblib.load(MODEL_PATH)

    with st.form("prediction_form"):
        col1, col2 = st.columns(2)
        with col1:
            department = st.selectbox("Department", DEPARTMENTS)
            age = st.number_input("Age", min_value=18, max_value=70, value=30)
            experience_years = st.number_input("Experience (Years)", min_value=0, max_value=50, value=6)
            education_level = st.selectbox("Education Level", EDUCATION_LEVELS, index=1)
            projects_completed = st.number_input("Projects Completed", min_value=0, max_value=100, value=12)

        with col2:
            training_hours = st.number_input("Training Hours", min_value=0, max_value=500, value=48)
            attendance_pct = st.slider("Attendance (%)", min_value=50.0, max_value=100.0, value=94.0, step=0.5)
            overtime_hours = st.number_input("Overtime Hours / Month", min_value=0, max_value=120, value=10)
            job_satisfaction = st.slider("Job Satisfaction (1-5)", min_value=1, max_value=5, value=4)
            work_life_balance = st.slider("Work-Life Balance (1-5)", min_value=1, max_value=5, value=4)

        submitted = st.form_submit_button("Predict Performance")

    if submitted:
        input_df = pd.DataFrame(
            [
                {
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
                }
            ]
        )
        prediction = model.predict(input_df)[0]
        probabilities = model.predict_proba(input_df)[0]

        st.subheader(f"Predicted Rating: **{prediction}**")
        prob_df = pd.DataFrame(
            {"Rating": model.classes_, "Probability": probabilities}
        ).sort_values("Probability", ascending=False)
        st.bar_chart(prob_df.set_index("Rating"))


if __name__ == "__main__":
    main()
