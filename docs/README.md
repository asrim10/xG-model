# Geometry of Pressure — xG Calculator

A self-contained copy of the Expected Goals (xG) calculator: a FastAPI server
+ browser UI backed by the production XGBoost model (the "ultimate" model).

## Files

**Run the app**
- `api_server.py` — FastAPI server (entry point, serves the UI + `/calculate_xg`)
- `calculate_xg_enhanced.py` — the xG engine (loads the model + modifiers)
- `main.html`, `style.css`, `script.js` — the browser UI
- `ultimate_xg_model.pkl` — trained XGBoost model
- `ultimate_xg_scaler.pkl` — StandardScaler
- `ultimate_xg_features.pkl` — feature-name list
- `shot_parameter_modifiers.json`, `all_filter_modifiers.json` — multiplicative modifiers

**Retrain the model**
- `train_ultimate_model.py` — regenerates the three `ultimate_xg_*.pkl` files
- `premier_league_xg_dataset_large_new.csv.gz` — training data, gzip-compressed (~36 MB).
  Decompress before training: `gzip -d premier_league_xg_dataset_large_new.csv.gz`
  (or `gunzip ...`) to get the ~112 MB `premier_league_xg_dataset_large_new.csv`.

## Setup

```bash
pip install -r requirements.txt
```

## Run

```bash
python api_server.py
```

The server starts on `http://localhost:8000` and opens your browser
automatically. The UI calls `/calculate_xg` for each shot.

## Retrain

```bash
python train_ultimate_model.py
```

When you run it, a **folder-picker dialog** asks where to save the three
`.pkl` files. You can skip the dialog by passing a folder directly:

```bash
python train_ultimate_model.py --output-dir "D:\my models"
```

Save-folder order: `--output-dir` flag → folder dialog → (if cancelled or no
GUI) this script's folder.

If you save the pkls **outside** this folder, the script then asks
*"Also update the app copy?"* — answer `y` to copy the freshly trained
`.pkl` files back into this folder so the running server uses them. After
that, restart the server (or `POST /reload_model`) to pick up the new model.

The training script reads the CSV from this folder regardless of where you
run it from.

## Notes

- Pickled XGBoost / scikit-learn objects can be **version-sensitive**. If the
  model fails to unpickle, install the versions it was trained with — most
  reliably a recent `xgboost` and `scikit-learn`. (`pip install -U xgboost
  scikit-learn` usually works.)
- The UI's "Upload Game Data" button parses a CSV **in the browser**
  (client-side), so no server-side dataset is needed just to score shots.
- `favicon.ico` is optional; the server returns 204 if it's absent.
