# Employee Performance Prediction

An Employee Performance Prediction project with both a **live static web app (GitHub Pages ready)** and a **Python / scikit-learn ML pipeline + Streamlit app**.

## Features

- **Interactive Web Demo ([index.html](index.html))**: Zero-backend responsive HTML/CSS/JS app that predicts employee performance score, rating (`Low`, `Medium`, `High`), class probability distribution, factor contributions, and previews `data/employee_performance.csv`.
- **Synthetic Dataset Generator ([src/generate_data.py](src/generate_data.py))**: Reproducible 250-row dataset (`data/employee_performance.csv`) using Python's standard library.
- **Machine Learning Pipeline ([src/train.py](src/train.py))**: `scikit-learn` `ColumnTransformer` + `RandomForestClassifier` with evaluation metrics and `joblib` export.
- **CLI Predictor ([src/predict.py](src/predict.py))**: Predict ratings for a single employee from the terminal.
- **Streamlit App ([app.py](app.py))**: Alternative Python web interface powered by the trained `scikit-learn` model.

## Project Structure

```text
Employee performance prediction/
├── index.html                 # GitHub Pages static web app
├── styles.css                 # Responsive dark UI styles
├── script.js                  # Client-side predictor & CSV preview
├── app.py                     # Streamlit web UI (uses trained ML model)
├── data/
│   └── employee_performance.csv  # Synthetic dataset (250 employees)
├── src/
│   ├── generate_data.py       # Reproducible dataset generator (stdlib only)
│   ├── train.py               # Trains and evaluates the ML pipeline
│   └── predict.py             # CLI script for single-employee predictions
├── requirements.txt
├── .gitignore
└── README.md
```

## GitHub Pages Deployment

1. Push this repository to a **public** GitHub repository (e.g., `employee-performance-prediction`).
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **Deploy from a branch**.
4. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Your live website will be available at:
   `https://<your-username>.github.io/<repo-name>/`

## Local ML Setup (Optional)

1. Create and activate a virtual environment:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
3. Train the model:
   ```powershell
   python src/train.py
   ```
4. Predict via CLI or launch Streamlit:
   ```powershell
   python src/predict.py --department Engineering --projects-completed 14 --attendance-pct 96
   streamlit run app.py
   ```
