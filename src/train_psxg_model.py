"""
Train PSxG (Post-Shot Expected Goals) Model
Generates synthetic training data from the physics-based calculation and trains
an XGBoost model to learn/surrogate the same function, producing:

  • psxg_model.pkl      — trained XGBClassifier
  • psxg_scaler.pkl     — StandardScaler
  • psxg_features.pkl   — ordered feature-name list (must match calculate_psxg._prepare_features)
"""
import pickle
import numpy as np
import xgboost as xgb
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, roc_auc_score, classification_report, r2_score
import warnings
warnings.filterwarnings('ignore')

import os
import sys
import shutil
import argparse

# Use the same GOAL constants as calculate_psxg.py
GOAL_WIDTH = 7.32
GOAL_HEIGHT = 2.44
GOAL_CENTER_X = GOAL_WIDTH / 2
GOAL_CENTER_Y = GOAL_HEIGHT / 2

# Folder that holds this script + sibling modules
APP_DIR = os.path.dirname(os.path.abspath(__file__))
PKL_FILES = ['psxg_model.pkl', 'psxg_scaler.pkl', 'psxg_features.pkl']


# ── Helper: mirror calculate_psxg._calculate_ball_travel_time ──
def _ball_travel_time(shot_speed_kmh, distance):
    shot_speed_ms = shot_speed_kmh / 3.6
    avg_speed = shot_speed_ms * 0.95  # 5% deceleration
    return distance / avg_speed


# ── Helper: mirror calculate_psxg._calculate_gk_reach_time ──
def _gk_reach_time(gk_x, gk_y, shot_end_x, shot_end_y):
    horizontal_dist = abs(shot_end_x - gk_x)
    GK_ARM_REACH = 0.75
    GK_STANDING_REACH = 2.30
    GK_DIVE_SPEED_HORIZONTAL = 4.0
    GK_DIVE_SPEED_VERTICAL = 2.5

    if shot_end_y <= GK_STANDING_REACH and horizontal_dist < 0.5:
        vertical_dist = 0
    else:
        vertical_dist = max(0, shot_end_y - GK_STANDING_REACH) if shot_end_y > 1.0 else max(0, 0.5 - shot_end_y)

    if horizontal_dist <= GK_ARM_REACH:
        horizontal_time = 0.05
    else:
        horizontal_time = (horizontal_dist - GK_ARM_REACH) / GK_DIVE_SPEED_HORIZONTAL

    vertical_time = vertical_dist / GK_DIVE_SPEED_VERTICAL
    diagonal_penalty = 1.1 if horizontal_dist > 1.0 and vertical_dist > 0.3 else 1.0
    return max(horizontal_time, vertical_time) * diagonal_penalty


# ── Physics-based PSxG (mirrors calculate_psxg._calculate_physics_based) ──
def _physics_psxg(shot_end_x, shot_end_y, shot_speed, gk_x, gk_y, shot_distance):
    GK_REACTION_TIME = 0.15

    ball_travel_time = _ball_travel_time(shot_speed, shot_distance)
    gk_reach_time = _gk_reach_time(gk_x, gk_y, shot_end_x, shot_end_y)
    total_gk_time = GK_REACTION_TIME + gk_reach_time
    time_margin = ball_travel_time - total_gk_time

    # Timing save probability
    if time_margin > 0.15:
        timing_save_prob = 0.95
    elif time_margin > 0.05:
        timing_save_prob = 0.80
    elif time_margin > 0:
        timing_save_prob = 0.60
    elif time_margin > -0.05:
        timing_save_prob = 0.35
    elif time_margin > -0.10:
        timing_save_prob = 0.15
    elif time_margin > -0.15:
        timing_save_prob = 0.08
    else:
        timing_save_prob = 0.02

    # Corner penalty
    corner_penalty = 1.0
    if shot_end_y > 2.0:
        if shot_end_x < 1.5 or shot_end_x > 5.82:
            corner_penalty = 0.4
        else:
            corner_penalty = 0.6
    elif shot_end_y < 0.4:
        if shot_end_x < 1.0 or shot_end_x > 6.32:
            corner_penalty = 0.5
        else:
            corner_penalty = 0.7
    elif shot_end_x < 1.5 or shot_end_x > 5.82:
        corner_penalty = 0.75

    save_prob = timing_save_prob * corner_penalty
    psxg = 1 - save_prob
    return float(max(0.01, min(0.99, psxg)))


# ── Feature engineering — MUST match calculate_psxg._prepare_features exactly ──
def engineer_features(shot_end_x, shot_end_y, shot_speed, gk_x, gk_y, shot_distance):
    """Return a dict with all features in the order expected by the model."""
    feats = {}

    # Raw inputs
    feats['shot_end_x'] = shot_end_x
    feats['shot_end_y'] = shot_end_y
    feats['shot_speed'] = shot_speed
    feats['shot_distance'] = shot_distance
    feats['gk_x'] = gk_x
    feats['gk_y'] = gk_y

    # Calculated
    feats['gk_dive_distance'] = np.sqrt((shot_end_x - gk_x)**2 + (shot_end_y - gk_y)**2)
    feats['ball_travel_time'] = _ball_travel_time(shot_speed, shot_distance)
    feats['dist_from_center'] = np.sqrt((shot_end_x - GOAL_CENTER_X)**2 + (shot_end_y - GOAL_CENTER_Y)**2)
    feats['dist_from_left_post'] = shot_end_x
    feats['dist_from_right_post'] = GOAL_WIDTH - shot_end_x
    feats['dist_from_crossbar'] = GOAL_HEIGHT - shot_end_y
    feats['dist_from_ground'] = shot_end_y

    # Normalized
    feats['shot_end_x_normalized'] = shot_end_x / GOAL_WIDTH
    feats['shot_end_y_normalized'] = shot_end_y / GOAL_HEIGHT
    feats['gk_offset_x'] = shot_end_x - gk_x
    feats['gk_offset_y'] = shot_end_y - gk_y

    # Corner distances
    feats['corner_distance_tl'] = np.sqrt(shot_end_x**2 + (GOAL_HEIGHT - shot_end_y)**2)
    feats['corner_distance_tr'] = np.sqrt((GOAL_WIDTH - shot_end_x)**2 + (GOAL_HEIGHT - shot_end_y)**2)
    feats['corner_distance_bl'] = np.sqrt(shot_end_x**2 + shot_end_y**2)
    feats['corner_distance_br'] = np.sqrt((GOAL_WIDTH - shot_end_x)**2 + shot_end_y**2)

    # Binary flags
    feats['is_top_half'] = 1 if shot_end_y > GOAL_HEIGHT / 2 else 0
    feats['is_left_half'] = 1 if shot_end_x < GOAL_WIDTH / 2 else 0
    min_corner = min(feats['corner_distance_tl'], feats['corner_distance_tr'],
                     feats['corner_distance_bl'], feats['corner_distance_br'])
    feats['is_corner_shot'] = 1 if min_corner < 1.5 else 0

    # Speed category
    if shot_speed < 60:
        feats['speed_category'] = 0
    elif shot_speed < 80:
        feats['speed_category'] = 1
    elif shot_speed < 100:
        feats['speed_category'] = 2
    else:
        feats['speed_category'] = 3

    # GK coverage ratio & time margin
    feats['gk_coverage_ratio'] = feats['gk_dive_distance'] / (feats['ball_travel_time'] * 4 + 0.1)
    gk_reach = feats['gk_dive_distance'] / 4 + 0.15
    feats['time_margin'] = feats['ball_travel_time'] - gk_reach

    return feats


FEATURE_NAMES = [
    'shot_end_x', 'shot_end_y', 'shot_speed', 'shot_distance',
    'gk_x', 'gk_y',
    'gk_dive_distance', 'ball_travel_time', 'dist_from_center',
    'dist_from_left_post', 'dist_from_right_post', 'dist_from_crossbar', 'dist_from_ground',
    'shot_end_x_normalized', 'shot_end_y_normalized', 'gk_offset_x', 'gk_offset_y',
    'corner_distance_tl', 'corner_distance_tr', 'corner_distance_bl', 'corner_distance_br',
    'is_top_half', 'is_left_half', 'is_corner_shot',
    'speed_category',
    'gk_coverage_ratio', 'time_margin',
]


# ── Output directory (same pattern as train_ultimate_model.py) ──
def get_output_dir():
    parser = argparse.ArgumentParser(description='Train the PSxG model.')
    parser.add_argument('--output-dir', '-o', default=None,
                        help='Folder to save the model .pkl files into.')
    args, _ = parser.parse_known_args()

    chosen = args.output_dir
    if not chosen:
        try:
            import tkinter as tk
            from tkinter import filedialog
            root = tk.Tk()
            root.withdraw()
            root.attributes('-topmost', True)
            chosen = filedialog.askdirectory(
                title='Select a folder to save the model (.pkl) files')
            root.destroy()
        except Exception as e:
            print(f'[info] Folder dialog unavailable ({e}); using the script folder.')
            chosen = None

    if not chosen:
        chosen = APP_DIR
    os.makedirs(chosen, exist_ok=True)
    print(f'[info] Model files will be saved to: {chosen}')
    return chosen


def maybe_update_app_copy(out_dir, skip_prompt=False):
    if os.path.abspath(out_dir) == os.path.abspath(APP_DIR):
        return

    if skip_prompt:
        print('[info] --output-dir provided; skipping app-copy prompt.')
        return

    try:
        ans = input(f'\nAlso update the app copy in "{APP_DIR}"? [y/N]: ').strip().lower()
    except (EOFError, KeyboardInterrupt):
        ans = 'n'
    if ans in ('y', 'yes'):
        for fn in PKL_FILES:
            src = os.path.join(out_dir, fn)
            if os.path.exists(src):
                shutil.copy2(src, os.path.join(APP_DIR, fn))
        print('[OK] App copy updated.')
    else:
        print('[info] App copy left unchanged.')


OUTPUT_DIR = get_output_dir()

# When --output-dir was provided, skip the interactive prompt (no TTY in subprocess)
_SKIP_PROMPT = any(a.startswith('--output-dir') or a.startswith('-o') for a in sys.argv[1:])

print("=" * 70)
print("TRAINING PSXG MODEL (synthetic data from physics engine)")
print("=" * 70)

# ═══════════════════════════════════════════════════════════════
# 1. Generate synthetic training data
# ═══════════════════════════════════════════════════════════════

# Stratified sampling across the feature space with more samples near interesting
# regions (close to posts, top corners, fast shots, etc.)
np.random.seed(42)

N_SAMPLES = 500_000
print(f"\n[GENERATE] Creating {N_SAMPLES:,} synthetic shots...")

# Each input is one row (vectorised for speed)
rows = []

# Strategy: draw from sensible distributions to cover the feature space densely
# where shots happen in real matches.

# 1. Shot end position (post-shot placement in goal)
# Sample heavily near edges/corners (where interesting placements happen)
shot_end_x = np.clip(np.random.normal(GOAL_CENTER_X, 2.5, N_SAMPLES), 0.01, GOAL_WIDTH - 0.01)
shot_end_y = np.clip(np.random.normal(GOAL_CENTER_Y, 0.9, N_SAMPLES), 0.01, GOAL_HEIGHT - 0.01)

# Add extra stratified samples near goal edges
n_edge = N_SAMPLES // 5
edge_x = np.random.uniform(0, GOAL_WIDTH, n_edge)
edge_y = np.random.uniform(0, GOAL_HEIGHT, n_edge)
# Overwrite some with edge-biased: near posts
edge_biased = np.random.uniform(0, 1, n_edge)
shot_end_x[-n_edge:] = np.where(edge_biased < 0.3, np.random.uniform(0, 1.0, n_edge),
                                np.where(edge_biased < 0.6, np.random.uniform(6.32, GOAL_WIDTH, n_edge), edge_x))
shot_end_y[-n_edge:] = np.where(edge_biased < 0.5, np.random.uniform(2.0, GOAL_HEIGHT, n_edge), edge_y)

# 2. Shot speed (km/h)
shot_speed = np.clip(np.random.normal(80, 20, N_SAMPLES), 40, 130)
# Oversample slow and fast shots
shot_speed[-n_edge:] = np.random.choice([np.random.uniform(40, 60), np.random.uniform(100, 130)],
                                        size=n_edge, p=[0.5, 0.5])

# 3. GK position in goal
gk_x = np.random.uniform(0.5, GOAL_WIDTH - 0.5, N_SAMPLES)
gk_y = np.random.uniform(0, 1.5, N_SAMPLES)
# Oversample GK diving to one side
gk_x[-n_edge:] = np.random.choice([np.random.uniform(0.5, 2.0), np.random.uniform(5.32, GOAL_WIDTH - 0.5)],
                                  size=n_edge, p=[0.5, 0.5])

# 4. Shot distance
shot_distance = np.random.uniform(5, 40, N_SAMPLES)

# 5. Compute physics PSxG for each row
print("   Computing physics-based targets...")
psxg_values = np.array([
    _physics_psxg(shot_end_x[i], shot_end_y[i], shot_speed[i],
                  gk_x[i], gk_y[i], shot_distance[i])
    for i in range(N_SAMPLES)
])

# Convert to binary target (goal = 1) using probability as Bernoulli trial
np.random.seed(42 + 1)
goal_scored = (np.random.random(N_SAMPLES) < psxg_values).astype(int)

print(f"   Samples generated: {N_SAMPLES:,}")
print(f"   Goal rate: {goal_scored.mean():.4f}")
print(f"   Mean PSxG: {psxg_values.mean():.4f}")
print(f"   PSxG range: [{psxg_values.min():.4f}, {psxg_values.max():.4f}]")

# ═══════════════════════════════════════════════════════════════
# 2. Engineer features (vectorised)
# ═══════════════════════════════════════════════════════════════

print("\n[CONFIG] Engineering features (matching _prepare_features)...")

dist_from_left_post = shot_end_x
dist_from_right_post = GOAL_WIDTH - shot_end_x
dist_from_crossbar = GOAL_HEIGHT - shot_end_y
dist_from_ground = shot_end_y

gk_dive_distance = np.sqrt((shot_end_x - gk_x)**2 + (shot_end_y - gk_y)**2)
ball_travel_time = _ball_travel_time(shot_speed, shot_distance)
dist_from_center = np.sqrt((shot_end_x - GOAL_CENTER_X)**2 + (shot_end_y - GOAL_CENTER_Y)**2)

shot_end_x_normalized = shot_end_x / GOAL_WIDTH
shot_end_y_normalized = shot_end_y / GOAL_HEIGHT
gk_offset_x = shot_end_x - gk_x
gk_offset_y = shot_end_y - gk_y

corner_distance_tl = np.sqrt(shot_end_x**2 + (GOAL_HEIGHT - shot_end_y)**2)
corner_distance_tr = np.sqrt((GOAL_WIDTH - shot_end_x)**2 + (GOAL_HEIGHT - shot_end_y)**2)
corner_distance_bl = np.sqrt(shot_end_x**2 + shot_end_y**2)
corner_distance_br = np.sqrt((GOAL_WIDTH - shot_end_x)**2 + shot_end_y**2)

is_top_half = (shot_end_y > GOAL_HEIGHT / 2).astype(int)
is_left_half = (shot_end_x < GOAL_WIDTH / 2).astype(int)
min_corner = np.minimum(np.minimum(corner_distance_tl, corner_distance_tr),
                         np.minimum(corner_distance_bl, corner_distance_br))
is_corner_shot = (min_corner < 1.5).astype(int)

speed_category = np.zeros(N_SAMPLES, dtype=int)
speed_category[(shot_speed >= 60) & (shot_speed < 80)] = 1
speed_category[(shot_speed >= 80) & (shot_speed < 100)] = 2
speed_category[shot_speed >= 100] = 3

gk_coverage_ratio = gk_dive_distance / (ball_travel_time * 4 + 0.1)
gk_reach_vec = gk_dive_distance / 4 + 0.15
time_margin = ball_travel_time - gk_reach_vec

# Build feature matrix in FEATURE_NAMES order
feature_map = {
    'shot_end_x': shot_end_x,
    'shot_end_y': shot_end_y,
    'shot_speed': shot_speed,
    'shot_distance': shot_distance,
    'gk_x': gk_x,
    'gk_y': gk_y,
    'gk_dive_distance': gk_dive_distance,
    'ball_travel_time': ball_travel_time,
    'dist_from_center': dist_from_center,
    'dist_from_left_post': dist_from_left_post,
    'dist_from_right_post': dist_from_right_post,
    'dist_from_crossbar': dist_from_crossbar,
    'dist_from_ground': dist_from_ground,
    'shot_end_x_normalized': shot_end_x_normalized,
    'shot_end_y_normalized': shot_end_y_normalized,
    'gk_offset_x': gk_offset_x,
    'gk_offset_y': gk_offset_y,
    'corner_distance_tl': corner_distance_tl,
    'corner_distance_tr': corner_distance_tr,
    'corner_distance_bl': corner_distance_bl,
    'corner_distance_br': corner_distance_br,
    'is_top_half': is_top_half,
    'is_left_half': is_left_half,
    'is_corner_shot': is_corner_shot,
    'speed_category': speed_category,
    'gk_coverage_ratio': gk_coverage_ratio,
    'time_margin': time_margin,
}

X = np.column_stack([feature_map[f] for f in FEATURE_NAMES])
y = goal_scored
physics_targets = psxg_values  # keep aligned with X for validation

print(f"   Features: {X.shape[1]}")
print(f"   Feature names: {FEATURE_NAMES}")

# ═══════════════════════════════════════════════════════════════
# 3. Train / Test split
# ═══════════════════════════════════════════════════════════════

print(f"\n[DATA] Generating {N_SAMPLES:,} total samples...")
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
# Keep physics targets aligned by recording test indices
_, test_idx, _, _ = train_test_split(
    np.arange(N_SAMPLES), y, test_size=0.2, random_state=42, stratify=y
)
print(f"   Train: {len(X_train):,}  Test: {len(X_test):,}")

# ═══════════════════════════════════════════════════════════════
# 4. Scale & Train
# ═══════════════════════════════════════════════════════════════

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

print("\n[TRAIN] Training PSxG XGBoost model...")

# Lighter hyperparameters than the xG model — PSxG has fewer features
# and a simpler decision boundary (physics is mostly a piecewise function).
xgb_params = {
    'objective': 'binary:logistic',
    'eval_metric': 'logloss',
    'max_depth': 8,
    'learning_rate': 0.05,
    'n_estimators': 400,
    'subsample': 0.8,
    'colsample_bytree': 0.7,
    'gamma': 1.0,
    'reg_alpha': 0.1,
    'reg_lambda': 1.0,
    'min_child_weight': 10,
    'random_state': 42,
    'n_jobs': -1,
    'tree_method': 'hist',
}

model = xgb.XGBClassifier(**xgb_params)
eval_set = [(X_train_scaled, y_train), (X_test_scaled, y_test)]
model.fit(X_train_scaled, y_train, eval_set=eval_set, verbose=False)

# ═══════════════════════════════════════════════════════════════
# 5. Evaluate
# ═══════════════════════════════════════════════════════════════

y_pred = model.predict(X_test_scaled)
y_pred_proba = model.predict_proba(X_test_scaled)[:, 1]

accuracy = accuracy_score(y_test, y_pred)
roc_auc = roc_auc_score(y_test, y_pred_proba)
r2 = r2_score(y_test, y_pred_proba)

print(f"\n[STATS] PSxG Model Performance (on synthetic test set):")
print(f"   Accuracy:   {accuracy:.4f}")
print(f"   ROC-AUC:    {roc_auc:.4f}")
print(f"   R² (proba): {r2:.4f}")

print("\n[LIST] Classification Report:")
print(classification_report(y_test, y_pred, target_names=['Miss', 'Goal'], digits=3))

# Compare model probabilities vs physics on a sample
print("\n[VALIDATE] Model vs Physics (100 random test samples):")
sample_idx = np.random.choice(len(X_test), 100, replace=False)
physics_vs_model = np.column_stack([
    y_pred_proba[sample_idx],
    physics_targets[test_idx][sample_idx],  # aligned via test_idx
])
# Mean absolute error
mae = np.abs(physics_vs_model[:, 0] - physics_vs_model[:, 1]).mean()
print(f"   Mean Absolute Error (model vs physics): {mae:.4f}")

# Feature importance
print("\n[SEARCH] Feature Importance:")
importance = model.feature_importances_
indices = np.argsort(importance)[::-1]
for i, idx in enumerate(indices[:15]):
    print(f"   {i+1:2}. {FEATURE_NAMES[idx]:30s}: {importance[idx]:.4f}")

# ═══════════════════════════════════════════════════════════════
# 6. Save
# ═══════════════════════════════════════════════════════════════

print("\n[SAVE] Saving PSxG model...")
with open(os.path.join(OUTPUT_DIR, 'psxg_model.pkl'), 'wb') as f:
    pickle.dump(model, f)
with open(os.path.join(OUTPUT_DIR, 'psxg_scaler.pkl'), 'wb') as f:
    pickle.dump(scaler, f)
with open(os.path.join(OUTPUT_DIR, 'psxg_features.pkl'), 'wb') as f:
    pickle.dump(FEATURE_NAMES, f)

print("[OK] PSxG model saved successfully!")
print(f"   • psxg_model.pkl")
print(f"   • psxg_scaler.pkl")
print(f"   • psxg_features.pkl")
print(f'   saved in: {OUTPUT_DIR}')
maybe_update_app_copy(OUTPUT_DIR, skip_prompt=_SKIP_PROMPT)

print(f"\n[STAR] PSxG Model Summary:")
print(f"   [OK] Features: {len(FEATURE_NAMES)} (mirrors _prepare_features)")
print(f"   [OK] Training data: {N_SAMPLES:,} synthetic shots from physics engine")
print(f"   [OK] ROC-AUC: {roc_auc:.4f}")
print(f"   [OK] Model vs Physics MAE: {mae:.4f}")
print(f"   [OK] Fallback: physics-based model if .pkl files are missing")
