# Research Topic

## Design and Development of a Dual Expected Goals Framework for Shot Outcome Prediction in Professional Football Using Machine Learning on Premier League Data

**Model:** xG (Expected Goals) + PSxG (Post-Shot Expected Goals)

**Techniques:** XGBoost, Physics-Based Surrogate Modelling, Feature Engineering, StandardScaler

**Dataset:** 500,000 Premier League shots with positional, goalkeeper, defender, game state, and shot context features

**Prediction Pipeline:**
- **xG** — Pre-shot goal probability using ~100 engineered features (position, GK positioning, all 8 defenders, shot power/placement, pressure, game state)
- **PSxG** — Post-shot goal probability using 27 features (ball placement in goal, shot speed, GK dive dynamics) trained as an XGBoost surrogate of a physics engine

---

### Alternative Titles

**Option A** (Hybrid Focus):
> A Hybrid Expected Goals and Post-Shot Expected Goals Model for Quantifying Finishing Quality in Elite Football: A Machine Learning Approach on 500,000 Premier League Shots

**Option B** (Architecture Focus):
> Development and Validation of an Integrated xG–PSxG Prediction System for Football Performance Analysis Using XGBoost and Physics-Based Surrogate Modelling

**Option C** (Short Academic):
> Predicting Goal Outcomes in Football: A Two-Stage Expected Goals Model Combining Pre-Shot Context and Post-Shot Ball Trajectory Analysis
