# Retraining the xG Model

This guide explains how to retrain the **Ultimate xG (Expected Goals) model** from scratch and generate fresh `.pkl` model files.

---

## Overview

The xG system uses **two trained models**, each serialized as a set of `.pkl` (pickle) files:

| Model | Files | Description | Training Script |
|-------|-------|-------------|----------------|
| **Ultimate xG** | `ultimate_xg_model.pkl`<br>`ultimate_xg_scaler.pkl`<br>`ultimate_xg_features.pkl` | XGBoost classifier trained on ~500k Premier League shots. Predicts goal probability before the shot is taken. | `src/train_ultimate_model.py` |
| **PSxG** | `psxg_model.pkl`<br>`psxg_scaler.pkl`<br>`psxg_features.pkl` | XGBoost model for **Post-Shot Expected Goals** — probability of a goal *after* the shot is taken (accounts for placement, speed, GK positioning). Uses synthetic training data generated from the physics engine. | `src/train_psxg_model.py` (NEW) |

---

## Prerequisites

### 1. Python Environment

Install the required packages:

```bash
pip install -r requirements.txt
```

The `requirements.txt` includes:

- `fastapi` — API server
- `uvicorn` — ASGI server
- `pydantic` — data validation
- `numpy` — numerical computing
- `pandas` — data manipulation
- `xgboost` — gradient boosting (the model engine)
- `scikit-learn` — scaling, train/test split, evaluation

> **Note:** Pickled model objects are **version-sensitive**. If you get unpickling errors after retraining, make sure the versions of `xgboost` and `scikit-learn` used at inference time match those used during training.

### 2. Training Data

The training script expects a CSV dataset at:

```
data/premier_league_xg_dataset_large_new.csv
```

If the file is compressed (`.csv.gz`), decompress it first:

```bash
# macOS / Linux
gzip -d data/premier_league_xg_dataset_large_new.csv.gz

# or
gunzip data/premier_league_xg_dataset_large_new.csv.gz
```

The dataset should contain ~500k Premier League shots with columns including:

- **Positional:** `x_coord`, `y_coord` (shot location on pitch)
- **Goalkeeper:** `gk_x`, `gk_y` (GK position)
- **Defenders:** `def1_x`–`def8_x`, `def1_y`–`def8_y` (up to 8 defender positions)
- **Shot context:** `shot_power`, `shot_placement`, `first_touch`, `under_pressure`
- **Game state:** `match_score_diff`, `match_minute`, `is_first_half`
- **Categoricals:** `situation`, `previous_action`, `player_position`, `shot_type`, `body_part`
- **Target:** `goal_scored` (True/False)

---

## Retrain via the UI (One-Click)

The dashboard includes a **Retrain Model** button in the bottom-left sidebar.

1. Click **RETRAIN MODEL** in the sidebar.
2. A modal explains that both xG + PSxG models will be retrained and old files backed up.
3. Click **START RETRAINING**.
4. A progress bar + spinner indicate training progress (~3-8 minutes total).
5. On **success**:
   - ✅ All 6 `.pkl` files backed up to `models/backups/{timestamp}/`
   - ✅ New model files placed in `models/` — the server uses them immediately
   - ✅ Both `train_ultimate_model.py` and `train_psxg_model.py` ran successfully
   - ✅ The backup path + training logs displayed in the modal
6. On **failure** at any point: all files are restored from backup.

> Internally: `POST /api/retrain` (Next.js proxy) → `POST /retrain_model` (FastAPI, backs up all → trains xG → trains PSxG → swaps → clears cache).

---

## Retraining via Command Line

The script `src/train_ultimate_model.py` is the single entry point for CLI usage.

### Basic Usage

```bash
python src/train_ultimate_model.py
```

This will:

1. **Prompt for a save folder** — a `tkinter` folder-picker dialog opens asking where to save the new `.pkl` files.
2. **Load & prepare data** — reads the CSV, engineers ~100 features (positional, GK, defender, shot quality, pressure, game state, advanced spatial, etc.).
3. **Train the XGBoost model** — 80/20 train/test split, `max_depth=12`, `learning_rate=0.02`, `n_estimators=800`.
4. **Evaluate** — prints accuracy, ROC-AUC, classification report, and feature importance breakdown.
5. **Save 3 files** to the chosen folder:
   - `ultimate_xg_model.pkl`
   - `ultimate_xg_scaler.pkl`
   - `ultimate_xg_features.pkl`
6. **Ask to update the app copy** — if you saved outside the project, it offers to copy the new `.pkl` files into the `src/` folder so the server picks them up.

### Specifying an Output Directory (non-interactive)

To skip the folder dialog (useful for scripts/headless environments):

```bash
python src/train_ultimate_model.py --output-dir /path/to/save/models
```

Or with the short flag:

```bash
python src/train_ultimate_model.py -o models/
```

### Save Location Priority

1. `--output-dir` / `-o` flag (if provided)
2. Folder-picker dialog (if GUI available)
3. Script's own folder (`src/`) — fallback if dialog is cancelled or unavailable

---

## Retraining the PSxG Model

The script `src/train_psxg_model.py` retrains the PSxG model using **synthetic data** generated from the physics engine.

### How it works

Since there's no publicly available dataset of post-shot outcomes (ball destination in goal, speed, GK position, and whether it went in), the training script:

1. **Generates 500K synthetic shots** by uniformly sampling across the feature space:
   - Shot end position (x, y) in the goal — weighted toward edges and corners
   - Shot speed (40-130 km/h)
   - GK position (diving left, center, right)
   - Shot distance (5-40 meters)
2. **Computes the physics-based PSxG** using the same `_calculate_physics_based()` logic from `calculate_psxg.py`
3. **Converts to binary outcomes** via Bernoulli trial (shot is a goal with probability = physics PSxG)
4. **Engineers all 27 features** to match `_prepare_features()` exactly
5. **Trains XGBoost** to learn the physics function (serving as a surrogate model)

### Usage

```bash
python src/train_psxg_model.py
```

Or with a specific output folder:

```bash
python src/train_psxg_model.py -o models/
```

### Why synthetic data?

The physics calculation in `calculate_psxg.py` already serves as a reliable fallback. By training an XGBoost surrogate:
- **Speed**: The ML model is faster at inference than computing physics per request
- **Smoothness**: The model interpolates smoothly between discrete physics rule boundaries
- **Extensibility**: The model can be fine-tuned on real data later if it becomes available

### Fallback

If the `.pkl` files are missing, `calculate_psxg()` falls back to the **physics-based calculation** automatically — the app never breaks, it just runs the slower path.

---

## Understanding the Output `.pkl` Files

### For both xG and PSxG

When you click Retrain, **both** training scripts run in sequence:
1. `train_ultimate_model.py` — trains on real Premier League data
2. `train_psxg_model.py` — generates 500K synthetic shots from the physics engine and trains XGBoost to learn the same function

The backup stores **all 6 files** together in a single timestamped folder, so you can restore both models at once.

---

### `ultimate_xg_model.pkl`

The trained **`xgboost.XGBClassifier`** object. Contains ~100 features including:

- **Positional (5):** `x_coord`, `y_coord`, `distance_to_goal`, `angle_to_goal`, `center_distance`
- **GK (9):** `gk_x`, `gk_y`, `gk_distance`, `gk_off_center`, `gk_advanced`, `gk_to_goal_dist`, `gk_angle_to_shot`, `gk_coverage_angle`, `gk_shot_line_distance`
- **Shot Quality (10):** `shot_power`, `shot_placement`, `normalized_shot_power`, `normalized_shot_placement`, `shot_quality_score`, `power_distance_interaction`, `placement_gk_interaction`, `power_category_weak`, `power_category_strong`, `placement_category_good`
- **Pressure & First Touch (7):** `is_first_touch`, `is_under_pressure`, `first_touch_difficulty`, `pressure_distance_interaction`, `pressure_angle_reduction`, `quality_under_pressure`, `first_touch_quality`
- **Game State (9):** `match_score_diff`, `is_losing`, `is_winning`, `is_drawing`, `desperation_factor`, `score_time_interaction`, `is_second_half`, `half_minute`, `is_first_half`
- **8 Defenders (32):** `def1_x`–`def8_x`, `def1_y`–`def8_y`, `def1_distance`–`def8_distance`, `def1_blocking`–`def8_blocking`
- **Aggregate Defenders (8):** `defenders_very_close`, `defenders_close`, `defenders_blocking`, `closest_defender_dist`, `avg_closest_3_defenders`, `corridor_defenders`, `defensive_compactness`, `second_line_defenders`
- **Shot Characteristics (7):** `is_header`, `distance_angle_interaction`, `is_close_shot`, `is_central`, `clear_path`, `shooting_lane_width`, `effective_goal_size`
- **Mathematical (4):** `log_distance`, `sin_angle`, `cos_angle`, `shot_difficulty`
- **Time (4):** `minute`, `is_late_game`, `is_injury_time`, `fatigue_factor`
- **Combination (4):** `gk_challenge_difficulty`, `desperation_shot`, `gk_defender_interaction`, `gk_distance_shot_difficulty`
- **Context One-Hots (~20):** Situation, previous action, player position, shot type, body part

### `ultimate_xg_scaler.pkl`

A `sklearn.preprocessing.StandardScaler` fitted on the training data. Used to transform input features before feeding them to the model.

### `ultimate_xg_features.pkl`

A Python **list of strings** — the ordered feature names used during training. The inference code uses this list to construct feature vectors in the exact same order.

---

## Deploying the Retrained Model

When retraining via the **UI button**, deployment is automatic — new files go into `models/` and the server uses them immediately.

### CLI: Save directly into the project

```bash
python src/train_ultimate_model.py -o src/
```

### CLI: Save elsewhere, then copy

```bash
python src/train_ultimate_model.py -o /some/other/folder
# When prompted: answer 'y' to copy files into src/
```

### CLI: Manual copy

```bash
python src/train_ultimate_model.py -o /some/other/folder
cp /some/other/folder/ultimate_xg_model.pkl models/
cp /some/other/folder/ultimate_xg_scaler.pkl models/
cp /some/other/folder/ultimate_xg_features.pkl models/
```

### Activate the New Model

When saving to `models/`, the server picks up the new model **on the next request** (module is re-imported). For `src/`, restart the server:

```bash
python src/api_server.py
```

Or send a reload request:

```bash
curl -X POST http://localhost:8000/reload_model
```

---

## Backup & Recovery

Every retrain via the **UI button** or **API endpoint** automatically creates a timestamped backup:

```
models/
├── ultimate_xg_model.pkl         ← current active model
├── ultimate_xg_scaler.pkl
├── ultimate_xg_features.pkl
└── backups/
    └── 20260712_143022/           ← backup from one retrain
        ├── ultimate_xg_model.pkl
        ├── ultimate_xg_scaler.pkl
        └── ultimate_xg_features.pkl
```

### Restore a backup manually

```bash
cp models/backups/20260712_143022/ultimate_xg_model.pkl models/
cp models/backups/20260712_143022/ultimate_xg_scaler.pkl models/
cp models/backups/20260712_143022/ultimate_xg_features.pkl models/
```

Then reload the model:
```bash
curl -X POST http://localhost:8000/reload_model
```

---

## Full End-to-End Example

```bash
# 1. Decompress data (if needed)
gzip -d data/premier_league_xg_dataset_large_new.csv.gz

# 2. Install dependencies
pip install -r requirements.txt

# 3. Train the model and save directly to the source folder
python src/train_ultimate_model.py -o src/

# 4. Restart the server
python src/api_server.py
```

---

## Troubleshooting

### `ModuleNotFoundError: No module named 'xgboost'`

```bash
pip install xgboost scikit-learn pandas numpy
```

### `FileNotFoundError: [Errno 2] No such file or directory: 'data/premier_league_xg_dataset_large_new.csv'`

Make sure the training data exists at `data/premier_league_xg_dataset_large_new.csv`. If the file is compressed (`.csv.gz`), decompress it first (see [Training Data](#2-training-data)).

### Unpickling error after retraining

The versions of `xgboost` and `scikit-learn` used during training must match the versions used at inference time.

Check your versions:

```bash
python -c "import xgboost; print(xgboost.__version__)"
python -c "import sklearn; print(sklearn.__version__)"
```

Upgrade both:

```bash
pip install -U xgboost scikit-learn
```

### `tkinter.TclError: no display name and no $DISPLAY environment variable`

This happens on headless Linux servers. Use the `--output-dir` flag instead to skip the folder dialog:

```bash
python src/train_ultimate_model.py -o /path/to/save
```

### Poor model performance after retraining

Check the training logs:

- **Goal rate:** Should be ~9-10% (natural Premier League conversion rate). If it's much higher, check for data leakage or synthetic augmentation.
- **ROC-AUC:** Expect ~0.78–0.85 for a well-trained model.
- **Feature importance:** Verify that the top features make physical sense (e.g., distance, angle, shot power should be important).

---

## Training Configuration Reference

Key XGBoost hyperparameters (set in `train_ultimate_model.py`):

| Parameter | Value | Purpose |
|-----------|-------|---------|
| `max_depth` | 12 | Tree depth — deeper = more interactions |
| `learning_rate` | 0.02 | Step size — lower = more robust |
| `n_estimators` | 800 | Number of trees |
| `subsample` | 0.8 | Row sampling — prevents overfitting |
| `colsample_bytree` | 0.6 | Column sampling — feature diversity |
| `gamma` | 2.0 | Min loss reduction for split |
| `reg_alpha` | 0.25 | L1 regularization |
| `reg_lambda` | 2.5 | L2 regularization |
| `min_child_weight` | 35 | Min sum of instance weight in a child |
| `scale_pos_weight` | 1 (omitted) | No class weighting — learns natural distribution |
| `tree_method` | `hist` | Fast histogram-based algorithm |

---
