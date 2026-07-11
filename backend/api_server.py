"""
FastAPI server for xG calculation using the existing Python model
"""
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Tuple, Dict, Any
import os
import webbrowser
import threading

# This file lives in backend/; project root is one level up
_BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
_PROJECT_ROOT = os.path.dirname(_BACKEND_DIR)

app = FastAPI(title="xG Calculator API", version="1.0.0")

# Enable CORS first
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files (CSS, JS, images) - serve from project root
app.mount("/static", StaticFiles(directory=_PROJECT_ROOT, html=True), name="static")

# Model is loaded by calculate_xg_enhanced module
# No global model state needed here

class ShotRequest(BaseModel):
    shot_x: float
    shot_y: float
    gk_x: float
    gk_y: float
    defenders: List[Tuple[float, float]]
    shot_params: Dict[str, Any]
    target_goal: str = 'right'

class XGResponse(BaseModel):
    xg: float
    distance: float
    angle: float
    defender_impact: Dict[str, Any]  # Changed from int to Any to support both int and float
    gk_distance: float
    shot_params_impact: float
    success: bool
    message: str = ""


# ===== PSxG Models =====
class PSxGRequest(BaseModel):
    shot_end_x: float  # Horizontal position in goal (0-7.32m, 0=left post)
    shot_end_y: float  # Vertical position in goal (0-2.44m, 0=ground)
    shot_speed: float  # Shot speed in km/h
    gk_x: float  # GK horizontal position in goal frame
    gk_y: float  # GK vertical position (0=ground)
    shot_distance: float = 15.0  # Distance from which shot was taken


class PSxGResponse(BaseModel):
    psxg: float
    zone: str
    gk_dive_distance: float
    ball_travel_time: float
    gk_reach_time: float
    time_margin: float
    save_difficulty: str
    model_used: str
    shot_speed: float
    dist_from_center: float
    success: bool
    message: str = ""


class ZonePSxGRequest(BaseModel):
    gk_x: float = 3.66
    gk_y: float = 0.0
    shot_speed: float = 80.0
    shot_distance: float = 15.0

def _model_path(filename):
    return os.path.join(_PROJECT_ROOT, 'models', filename)

def check_psxg_model():
    """Check if PSxG model files are available"""
    required_files = ['psxg_model.pkl', 'psxg_scaler.pkl', 'psxg_features.pkl']
    all_exist = all(os.path.exists(_model_path(f)) for f in required_files)
    if all_exist:
        print("[OK] Found PSxG model files")
    else:
        print("[⚠️] PSxG model files not found - run train_psxg_model.py")
    return all_exist


def check_model_files():
    """Check which model files are available"""
    models_priority = [
        ('ultimate_xg_model.pkl', 'ultimate_xg_scaler.pkl', 'ultimate_xg_features.pkl', 'ultimate'),
        ('gk_aware_model.pkl', 'gk_aware_scaler.pkl', 'gk_aware_features.pkl', 'gk_aware'),
        ('defender_aware_model.pkl', 'defender_aware_scaler.pkl', 'defender_aware_features.pkl', 'defender_aware'),
    ]

    for model_file, scaler_file, features_file, name in models_priority:
        if (os.path.exists(_model_path(model_file))
                and os.path.exists(_model_path(scaler_file))
                and os.path.exists(_model_path(features_file))):
            print(f"[OK] Found {name} model files")
            return True, name

    print("[⚠️] No model files found, will attempt to train ultimate model...")
    import subprocess
    import sys
    train_script = os.path.join(_BACKEND_DIR, 'train_ultimate_model.py')
    result = subprocess.run([sys.executable, train_script], capture_output=True, text=True)
    print(result.stdout)
    if result.returncode == 0:
        return check_model_files()  # Recursively check for newly trained model
    else:
        print(f"❌ Training failed: {result.stderr}")
        return False, "training_failed"

# All model training logic removed - use train_ultimate_model.py for training

@app.on_event("startup")
async def startup_event():
    """Check model files on startup"""
    xg_success, xg_status = check_model_files()
    psxg_success = check_psxg_model()

    if xg_success and psxg_success:
        print(f"⚽ xG + PSxG Calculator Ready!")
        print(f"   📐 xG: {xg_status}")
        print(f"   ⚡ PSxG: xgboost")
    elif xg_success:
        print(f"🎯 xG ready ({xg_status}), but PSxG model not available")
        print("🔧 Run train_psxg_model.py to train PSxG model")
    else:
        print(f"⚠️ Models not fully available: {xg_status}")

@app.get("/")
async def serve_index():
    """Serve the main HTML file"""
    return FileResponse(os.path.join(_PROJECT_ROOT, 'main.html'))

@app.get("/style.css")
async def serve_css():
    """Serve the CSS file"""
    return FileResponse(os.path.join(_PROJECT_ROOT, 'style.css'), media_type='text/css')

@app.get("/script.js")
async def serve_js():
    """Serve the JavaScript file"""
    return FileResponse(os.path.join(_PROJECT_ROOT, 'script.js'), media_type='application/javascript')

@app.get("/favicon.ico")
async def serve_favicon():
    """Serve favicon (return 204 if not found)"""
    path = os.path.join(_PROJECT_ROOT, 'favicon.ico')
    if os.path.exists(path):
        return FileResponse(path)
    else:
        return Response(status_code=204)  # No content

@app.get("/root")
async def root():
    """Health check endpoint"""
    success, model_type = check_model_files()
    return {
        "message": "xG Calculator API is running",
        "model_available": success,
        "model_type": model_type if success else "none",
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    success, model_type = check_model_files()
    return {
        "status": "healthy",
        "model_available": success,
        "model_type": model_type if success else "none"
    }

@app.post("/calculate_psxg", response_model=PSxGResponse)
async def calculate_psxg_endpoint(request: PSxGRequest):
    """Calculate PSxG (Post-Shot Expected Goals)"""
    try:
        from calculate_psxg import calculate_psxg

        result = calculate_psxg(
            shot_end_x=request.shot_end_x,
            shot_end_y=request.shot_end_y,
            shot_speed=request.shot_speed,
            gk_x=request.gk_x,
            gk_y=request.gk_y,
            shot_distance=request.shot_distance
        )

        return PSxGResponse(
            psxg=result['psxg'],
            zone=result['zone'],
            gk_dive_distance=result['gk_dive_distance'],
            ball_travel_time=result['ball_travel_time'],
            gk_reach_time=result['gk_reach_time'],
            time_margin=result['time_margin'],
            save_difficulty=result['save_difficulty'],
            model_used=result['model_used'],
            shot_speed=result['shot_speed'],
            dist_from_center=result['dist_from_center'],
            success=True,
            message=f"PSxG calculated using {result['model_used']} model"
        )

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Error calculating PSxG: {str(e)}")


@app.get("/psxg_zones")
async def get_psxg_zones():
    """Get base PSxG values for each goal zone"""
    try:
        from calculate_psxg import get_zone_psxg_map
        return {"zones": get_zone_psxg_map(), "goal_width": 7.32, "goal_height": 2.44}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/calculate_zone_psxg")
async def calculate_zone_psxg(request: ZonePSxGRequest):
    """Calculate PSxG for all 12 zones (4x3 grid)"""
    try:
        from calculate_psxg import calculate_psxg

        GOAL_WIDTH = 7.32
        GOAL_HEIGHT = 2.44
        cols, rows = 4, 3
        col_width, row_height = GOAL_WIDTH / cols, GOAL_HEIGHT / rows

        zones = []
        for r in range(rows):
            for c in range(cols):
                cx, cy = (c + 0.5) * col_width, (r + 0.5) * row_height
                res = calculate_psxg(
                    shot_end_x=cx, shot_end_y=cy,
                    shot_speed=request.shot_speed,
                    gk_x=request.gk_x, gk_y=request.gk_y,
                    shot_distance=request.shot_distance
                )
                zones.append({
                    'row': r, 'col': c,
                    'center_x': round(cx, 3), 'center_y': round(cy, 3),
                    'psxg': res['psxg'],
                    'zone_name': res['zone'],
                    'save_difficulty': res['save_difficulty']
                })

        return {
            'zones': zones,
            'gk_position': {'x': request.gk_x, 'y': request.gk_y},
            'shot_speed': request.shot_speed,
            'shot_distance': request.shot_distance,
            'grid': {'cols': cols, 'rows': rows},
            'goal': {'width': GOAL_WIDTH, 'height': GOAL_HEIGHT},
            'success': True
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/calculate_xg", response_model=XGResponse)
async def calculate_xg_endpoint(request: ShotRequest):
    """Calculate xG for a given shot scenario"""
    try:
        # Import calculate_xg_enhanced module
        try:
            from calculate_xg_enhanced import calculate_xg_enhanced
        except ImportError as e:
            raise HTTPException(
                status_code=500,
                detail=f"calculate_xg_enhanced module not found: {str(e)}"
            )

        # Calculate xG
        result = calculate_xg_enhanced(
            shot_x=request.shot_x,
            shot_y=request.shot_y,
            gk_x=request.gk_x,
            gk_y=request.gk_y,
            defenders=request.defenders,
            shot_params=request.shot_params,
            target_goal=request.target_goal
        )

        return XGResponse(
            xg=result['xg'],
            distance=result['distance'],
            angle=result['angle'],
            defender_impact=result['defender_impact'],
            gk_distance=result['gk_distance'],
            shot_params_impact=result['shot_params_impact'],
            success=True,
            message=f"xG calculated successfully using {result.get('model_used', 'unknown')} model"
        )

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"❌ Error calculating xG: {error_details}")
        raise HTTPException(status_code=500, detail=f"Error calculating xG: {str(e)}")

@app.get("/model_info")
async def model_info():
    """Get information about which models are available"""
    import os
    import datetime

    models = {
        'gk_aware': {
            'file': 'gk_aware_model.pkl',
            'exists': os.path.exists(_model_path('gk_aware_model.pkl')),
            'priority': 1,
            'description': 'GK-aware model with augmented training (BEST)'
        },
        'defender_aware': {
            'file': 'defender_aware_model.pkl',
            'exists': os.path.exists(_model_path('defender_aware_model.pkl')),
            'priority': 2,
            'description': 'Defender-aware model with individual positions'
        },
        'hybrid': {
            'file': 'hybrid_xgboost_model.pkl',
            'exists': os.path.exists(_model_path('hybrid_xgboost_model.pkl')),
            'priority': 3,
            'description': 'Hybrid XGBoost model'
        }
    }

    # Add file info for existing models
    for key, info in models.items():
        if info['exists']:
            fpath = _model_path(info['file'])
            stat = os.stat(fpath)
            info['size_mb'] = round(stat.st_size / (1024*1024), 2)
            info['modified'] = datetime.datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M:%S')

    # Determine which model is currently in use
    active_model = "unknown"
    if os.path.exists(_model_path('gk_aware_model.pkl')):
        active_model = "gk_aware"
    elif os.path.exists(_model_path('defender_aware_model.pkl')):
        active_model = "defender_aware"
    elif os.path.exists(_model_path('hybrid_xgboost_model.pkl')):
        active_model = "hybrid"

    return {
        "active_model": active_model,
        "available_models": models
    }

@app.post("/reload_model")
async def reload_model():
    """Reload the model from pickle files (for calculate_xg_enhanced hot-reload)"""
    # Force Python to reload the module
    import importlib
    import sys

    # Remove cached module
    if 'calculate_xg_enhanced' in sys.modules:
        del sys.modules['calculate_xg_enhanced']

    # Check what model will be loaded
    import os
    model_to_load = "unknown"
    if os.path.exists(_model_path('gk_aware_model.pkl')):
        model_to_load = "gk_aware"
    elif os.path.exists(_model_path('defender_aware_model.pkl')):
        model_to_load = "defender_aware"
    else:
        model_to_load = "fallback"

    return {
        "message": f"Module cache cleared, will use {model_to_load} model on next request",
        "success": True,
        "model_to_load": model_to_load
    }

@app.post("/retrain_model")
async def retrain_model_endpoint():
    """Retrain the model from scratch - delegates to train_ultimate_model.py"""
    try:
        import subprocess
        import sys
        print("🔄 Retraining model requested via API...")
        train_script = os.path.join(_BACKEND_DIR, 'train_ultimate_model.py')
        result = subprocess.run([sys.executable, train_script], capture_output=True, text=True)

        if result.returncode == 0:
            print(result.stdout)
            return {"message": "Model retrained successfully", "success": True, "output": result.stdout}
        else:
            print(f"❌ Training failed: {result.stderr}")
            raise HTTPException(status_code=500, detail=f"Training failed: {result.stderr}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error during retraining: {str(e)}")

@app.get("/dataset_shots")
async def dataset_shots(page: int = 1, page_size: int = 25, match_id: int = 0):
    """
    Read shots from the Premier League dataset CSV and calculate xG for each.
    Returns paginated results with total counts.
    """
    import pandas as pd
    import numpy as np
    import os
    import traceback
    csv_path = os.path.join(_PROJECT_ROOT, 'data', 'premier_league_xg_dataset_large_new.csv')
    if not os.path.exists(csv_path):
        raise HTTPException(status_code=404,
                            detail="Dataset CSV not found. Run gzip -d premier_league_xg_dataset_large_new.csv.gz first.")

    try:
        from calculate_xg_enhanced import calculate_xg_enhanced
    except ImportError as e:
        raise HTTPException(status_code=500,
                            detail=f"calculate_xg_enhanced module not found: {str(e)}")

    # Read the CSV (only needed columns + pagination)
    usecols = [
        'shot_id', 'match_id', 'x_coord', 'y_coord', 'body_part', 'shot_type',
        'situation', 'previous_action', 'player_position', 'first_touch',
        'under_pressure', 'shot_power', 'shot_placement', 'match_minute',
        'match_score_diff', 'goal_scored', 'gk_x', 'gk_y',
        'def1_x', 'def1_y', 'def2_x', 'def2_y', 'def3_x', 'def3_y',
        'def4_x', 'def4_y', 'def5_x', 'def5_y', 'def6_x', 'def6_y',
        'def7_x', 'def7_y', 'def8_x', 'def8_y'
    ]

    try:
        df = pd.read_csv(csv_path, usecols=usecols)
    except Exception as e:
        # Fallback: read all columns
        df = pd.read_csv(csv_path)

    total_shots = len(df)

    # Filter by match_id if specified
    if match_id > 0:
        df = df[df['match_id'] == match_id]

    total_filtered = len(df)
    total_pages = max(1, (total_filtered + page_size - 1) // page_size)

    # Get the page of data
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    page_df = df.iloc[start_idx:end_idx].copy()

    shots = []
    for _, row in page_df.iterrows():
        try:
            # Build defenders list
            defenders = []
            for i in range(1, 9):
                dx = row.get(f'def{i}_x')
                dy = row.get(f'def{i}_y')
                if pd.notna(dx) and pd.notna(dy):
                    defenders.append((float(dx), float(dy)))

            # Build shot params
            shot_params = {
                'bodyPart': str(row.get('body_part', 'Right Foot')),
                'shotType': str(row.get('shot_type', 'Shot')),
                'situation': str(row.get('situation', 'Open Play')),
                'previousAction': str(row.get('previous_action', 'Pass')),
                'playerPosition': str(row.get('player_position', 'Forward')),
                'firstTouch': bool(row.get('first_touch', False)),
                'underPressure': bool(row.get('under_pressure', False)),
                'shotPower': float(row.get('shot_power', 75)),
                'shotPlacement': float(row.get('shot_placement', 5)),
                'matchTime': float(row.get('match_minute', 45)),
                'scoresDiff': float(row.get('match_score_diff', 0)),
            }

            # Determine target goal based on x_coord
            target_goal = 'right' if row['x_coord'] >= 52.5 else 'left'

            # Calculate xG
            result = calculate_xg_enhanced(
                shot_x=float(row['x_coord']),
                shot_y=float(row['y_coord']),
                gk_x=float(row['gk_x']),
                gk_y=float(row['gk_y']),
                defenders=defenders,
                shot_params=shot_params,
                target_goal=target_goal
            )

            shots.append({
                'shot_id': int(row['shot_id']),
                'match_id': int(row['match_id']),
                'x_coord': float(row['x_coord']),
                'y_coord': float(row['y_coord']),
                'body_part': str(row.get('body_part', '')),
                'shot_type': str(row.get('shot_type', '')),
                'situation': str(row.get('situation', '')),
                'goal_scored': bool(row.get('goal_scored', False)),
                'xg': round(float(result['xg']), 4),
                'distance': round(float(result['distance']), 2),
                'angle': round(float(result['angle']), 2),
                'gk_distance': round(float(result['gk_distance']), 2),
            })
        except Exception as e:
            shots.append({
                'shot_id': int(row.get('shot_id', 0)),
                'match_id': int(row.get('match_id', 0)),
                'x_coord': float(row.get('x_coord', 0)),
                'y_coord': float(row.get('y_coord', 0)),
                'body_part': str(row.get('body_part', '')),
                'shot_type': str(row.get('shot_type', '')),
                'situation': str(row.get('situation', '')),
                'goal_scored': bool(row.get('goal_scored', False)),
                'xg': 0,
                'distance': 0,
                'angle': 0,
                'gk_distance': 0,
                'error': str(e)[:100],
            })

    # Get unique match IDs for the filter dropdown
    match_ids = sorted(df['match_id'].unique().tolist())[:200]

    return {
        'shots': shots,
        'page': page,
        'page_size': page_size,
        'total_shots': total_shots,
        'total_filtered': total_filtered,
        'total_pages': total_pages,
        'match_ids': match_ids,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
