# PSxG (Post-Shot Expected Goals) Integration Guide

> **Bridge the gap between *opportunity* (xG) and *execution* (PSxG)**

This guide explains how to integrate the PSxG model from the `PSxG Model/` directory into the existing `xG-model/` frontend (Next.js + FastAPI backend).

---

## Table of Contents

1. [What is PSxG?](#1-what-is-psxg)
2. [Overview of the Two Projects](#2-overview-of-the-two-projects)
3. [Step 1: Copy PSxG Model Artifacts](#3-step-1-copy-psxg-model-artifacts)
4. [Step 2: Integrate the Backend (api_server.py)](#4-step-2-integrate-the-backend-api_serverpy)
5. [Step 3: Add Frontend Types](#5-step-3-add-frontend-types)
6. [Step 4: Create the PSxG API Route](#6-step-4-create-the-psxg-api-route)
7. [Step 5: Add a GoalFrame UI Component](#7-step-5-add-a-goalframe-ui-component)
8. [Step 6: Update ShotForm with PSxG Inputs](#8-step-6-update-shotform-with-psxg-inputs)
9. [Step 7: Update ResultsPanel with PSxG Output](#9-step-7-update-resultspanel-with-psxg-output)
10. [Step 8: Wire Everything Together in page.tsx](#10-step-8-wire-everything-together-in-pagetsx)
11. [Running the Integrated App](#11-running-the-integrated-app)
12. [Architecture Diagram](#12-architecture-diagram)

---

## 1. What is PSxG?

**PSxG (Post-Shot Expected Goals)** measures the quality of the shot *execution itself* — it answers:

> *"Given where the ball is heading in the goal, how fast it's traveling, and where the goalkeeper is positioned, what's the probability of a goal?"*

Whereas **xG** tells you the probability of scoring *before* the shot is taken (based on position, defenders, game context), **PSxG** tells you the probability *after* the shot is struck (based on placement, speed, and GK reaction).

| Metric | Question Answered | Inputs |
|--------|------------------|--------|
| **xG** | "How good was the *chance*?" | Pitch position, GK pos, defenders, game context, shot params |
| **PSxG** | "How good was the *execution*?" | Ball target in goal, shot speed, GK position in goal frame |

**Combined formula:** `Shot Quality = PSxG - xG` (positive = well executed relative to chance quality)

### PSxG Factors

- **Shot placement** in goal frame (top corners = harder to save)
- **Shot speed** (faster = less reaction time for GK)
- **Goalkeeper position** (is the GK in the right spot?)
- **GK biomechanics** (dive speed, reaction time, reach)

---

## 2. Overview of the Two Projects

### Source: `PSxG Model/` Directory

```
PSxG Model/
├── calculate_psxg.py          ← PSxG engine (physics + XGBoost)
├── psxg_model.pkl             ← Trained XGBoost model
├── psxg_scaler.pkl            ← StandardScaler
├── psxg_features.pkl           ← Feature names list
├── train_psxg_model.py        ← Training script
├── generate_psxg_synthetic_data.py  ← 1M sample generator
├── calibration_factors.json   ← Calibration factors
├── main.html / script.js / style.css  ← Standalone UI
├── api_server.py              ← Standalone server (has PSxG endpoints)
└── calculate_xg_enhanced.py   ← xG engine (shared copy)
```

### Destination: `xG-Model/` (Next.js + FastAPI)

```
xG-Model/
├── api_server.py              ← Your FastAPI backend (needs PSxG endpoints)
├── calculate_xg_enhanced.py   ← Your xG engine
├── frontend/
│   ├── app/
│   │   ├── page.tsx           ← Main page
│   │   ├── api/
│   │   │   ├── calculate-xg/route.ts  ← xG API proxy
│   │   │   └── dataset-shots/route.ts
│   │   └── layout.tsx / globals.css
│   ├── components/
│   │   ├── ShotForm.tsx       ← Shot parameter inputs
│   │   ├── SoccerPitch.tsx    ← Pitch visualization
│   │   ├── ResultsPanel.tsx   ← xG results display
│   │   ├── XGComparisonChart.tsx ← Analysis chart
│   │   └── Sidebar.tsx
│   └── lib/
│       └── types.ts           ← TypeScript types
├── requirements.txt
├── ultimate_xg_model.pkl      ← Your xG model
├── ultimate_xg_scaler.pkl
└── ultimate_xg_features.pkl
```

---

## 3. Step 1: Copy PSxG Model Artifacts

Copy the following files from `PSxG Model/` to `xG-Model/`:

```bash
# From PSxG Model directory
cp psxg_model.pkl /path/to/xG-Model/
cp psxg_scaler.pkl /path/to/xG-Model/
cp psxg_features.pkl /path/to/xG-Model/
cp calculate_psxg.py /path/to/xG-Model/
cp train_psxg_model.py /path/to/xG-Model/
cp calibration_factors.json /path/to/xG-Model/
cp generate_psxg_synthetic_data.py /path/to/xG-Model/  # optional, for retraining
```

### Verify file structure after copy:

```
xG-Model/
├── calculate_psxg.py           ← NEW: PSxG calculation module
├── psxg_model.pkl              ← NEW: PSxG trained model
├── psxg_scaler.pkl             ← NEW: PSxG scaler
├── psxg_features.pkl           ← NEW: PSxG feature names
├── train_psxg_model.py         ← NEW: PSxG training
├── calibration_factors.json    ← NEW: calibration
├── calculate_xg_enhanced.py    ← existing xG engine
├── ultimate_xg_model.pkl       ← existing xG model
├── api_server.py               ← existing (will modify)
├── frontend/                   ← existing (will modify)
└── ...
```

### Update `requirements.txt`

The PSxG model uses the same dependencies as xG. No new packages needed if you already have:

```
fastapi
uvicorn
pydantic
numpy
pandas
xgboost
scikit-learn
```

---

## 4. Step 2: Integrate the Backend (`api_server.py`)

The PSxG Model's `api_server.py` already has all the PSxG endpoints. Merge them into your `xG-Model/api_server.py`:

### 4.1 Add PSxG Pydantic Models

Add these **after** the existing `XGResponse` model in `api_server.py`:

```python
# ===== PSxG Models =====
class PSxGRequest(BaseModel):
    shot_end_x: float    # Horizontal position in goal (0-7.32m, 0=left post)
    shot_end_y: float    # Vertical position in goal (0-2.44m, 0=ground)
    shot_speed: float    # Shot speed in km/h
    gk_x: float          # GK horizontal position in goal frame
    gk_y: float          # GK vertical position (0=ground)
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

# Combined xG + PSxG Request/Response (optional)
class CombinedRequest(BaseModel):
    # xG inputs
    shot_x: float
    shot_y: float
    gk_x: float
    gk_y: float
    defenders: List[Tuple[float, float]]
    shot_params: Dict[str, Any]
    target_goal: str = 'right'
    # PSxG inputs
    shot_end_x: float
    shot_end_y: float
    shot_speed: float
    gk_goal_x: float
    gk_goal_y: float

class CombinedResponse(BaseModel):
    xg: float
    psxg: float
    combined: float
    xg_details: Dict[str, Any]
    psxg_details: Dict[str, Any]
    success: bool
    message: str = ""
```

### 4.2 Add PSxG Endpoint Functions

Add these functions **before** `@app.get("/")`:

```python
def check_psxg_model():
    """Check if PSxG model files are available"""
    required_files = ['psxg_model.pkl', 'psxg_scaler.pkl', 'psxg_features.pkl']
    all_exist = all(os.path.exists(f) for f in required_files)
    if all_exist:
        print("[OK] Found PSxG model files")
    else:
        print("[⚠️] PSxG model files not found - run train_psxg_model.py")
    return all_exist
```

### 4.3 Update `startup_event`

Update the `startup_event` to also check for PSxG model:

```python
@app.on_event("startup")
async def startup_event():
    # Check xG model
    xg_success, xg_status = check_model_files()
    # Check PSxG model
    psxg_success = check_psxg_model()

    if xg_success and psxg_success:
        print(f"⚽ xG + PSxG Calculator Ready!")
        print(f"   📐 xG: {xg_status}")
        print(f"   ⚡ PSxG: xgboost")
    elif xg_success:
        print(f"⚠️ xG ready, but PSxG not available")
    else:
        print(f"⚠️ Models not fully available")
```

### 4.4 Add PSxG API Endpoints

Add these endpoints after the existing `/calculate_xg`:

```python
@app.post("/calculate_psxg", response_model=PSxGResponse)
async def calculate_psxg_endpoint(request: PSxGRequest):
    """Calculate PSxG for a given shot placement"""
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
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/calculate_combined", response_model=CombinedResponse)
async def calculate_combined_endpoint(request: CombinedRequest):
    """Calculate both xG and PSxG in one call"""
    try:
        from calculate_xg_enhanced import calculate_xg_enhanced
        from calculate_psxg import calculate_psxg

        # Calculate xG
        xg_result = calculate_xg_enhanced(
            shot_x=request.shot_x,
            shot_y=request.shot_y,
            gk_x=request.gk_x,
            gk_y=request.gk_y,
            defenders=request.defenders,
            shot_params=request.shot_params,
            target_goal=request.target_goal
        )

        # Calculate PSxG
        psxg_result = calculate_psxg(
            shot_end_x=request.shot_end_x,
            shot_end_y=request.shot_end_y,
            shot_speed=request.shot_speed,
            gk_x=request.gk_goal_x,
            gk_y=request.gk_goal_y,
            shot_distance=xg_result['distance']
        )

        combined = xg_result['xg'] * psxg_result['psxg']

        return CombinedResponse(
            xg=xg_result['xg'],
            psxg=psxg_result['psxg'],
            combined=round(combined, 4),
            xg_details={
                'distance': xg_result['distance'],
                'angle': xg_result['angle'],
                'defender_impact': xg_result['defender_impact'],
                'gk_distance': xg_result['gk_distance'],
                'model_used': xg_result.get('model_used', 'unknown')
            },
            psxg_details={
                'zone': psxg_result['zone'],
                'gk_dive_distance': psxg_result['gk_dive_distance'],
                'save_difficulty': psxg_result['save_difficulty'],
                'time_margin': psxg_result['time_margin'],
                'model_used': psxg_result['model_used']
            },
            success=True,
            message="Combined xG + PSxG calculated"
        )

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/psxg_zones")
async def get_psxg_zones():
    """Get base PSxG values for each goal zone"""
    from calculate_psxg import get_zone_psxg_map
    return {
        "zones": get_zone_psxg_map(),
        "goal_width": 7.32,
        "goal_height": 2.44
    }
```

### 4.5 Add Zone PSxG Endpoint (for heatmap)

```python
class ZonePSxGRequest(BaseModel):
    gk_x: float = 3.66
    gk_y: float = 0.0
    shot_speed: float = 80.0
    shot_distance: float = 15.0

@app.post("/calculate_zone_psxg")
async def calculate_zone_psxg(request: ZonePSxGRequest):
    """Calculate PSxG for all 12 zones (4×3 grid)"""
    from calculate_psxg import calculate_psxg

    GOAL_WIDTH = 7.32
    GOAL_HEIGHT = 2.44
    cols = 4
    rows = 3
    col_width = GOAL_WIDTH / cols
    row_height = GOAL_HEIGHT / rows

    zones = []
    for row in range(rows):
        for col in range(cols):
            zone_center_x = (col + 0.5) * col_width
            zone_center_y = (row + 0.5) * row_height

            result = calculate_psxg(
                shot_end_x=zone_center_x,
                shot_end_y=zone_center_y,
                shot_speed=request.shot_speed,
                gk_x=request.gk_x,
                gk_y=request.gk_y,
                shot_distance=request.shot_distance
            )

            zones.append({
                'row': row,
                'col': col,
                'center_x': round(zone_center_x, 3),
                'center_y': round(zone_center_y, 3),
                'psxg': result['psxg'],
                'zone_name': result['zone'],
                'save_difficulty': result['save_difficulty']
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
```

---

## 5. Step 3: Add Frontend Types

Add these types to `frontend/lib/types.ts`:

```typescript
// ===== PSxG Types =====

export interface PSxGRequest {
  shot_end_x: number       // Ball target X in goal (0-7.32m)
  shot_end_y: number       // Ball target Y in goal (0-2.44m)
  shot_speed: number       // Shot speed in km/h
  gk_x: number             // GK position in goal frame X
  gk_y: number             // GK position in goal frame Y
  shot_distance: number    // Distance shot was taken from
}

export interface PSxGResponse {
  psxg: number
  zone: string
  gk_dive_distance: number
  ball_travel_time: number
  gk_reach_time: number
  time_margin: number
  save_difficulty: string
  model_used: string
  shot_speed: number
  dist_from_center: number
  success: boolean
  message: string
}

export interface CombinedRequest extends ShotRequest {
  shot_end_x: number
  shot_end_y: number
  shot_speed: number
  gk_goal_x: number
  gk_goal_y: number
}

export interface CombinedResponse {
  xg: number
  psxg: number
  combined: number
  xg_details: Record<string, any>
  psxg_details: Record<string, any>
  success: boolean
  message: string
}

// PSxG defaults
export const DEFAULT_PSXG_REQUEST: PSxGRequest = {
  shot_end_x: 5.50,    // Target right side of goal
  shot_end_y: 1.94,    // Target top corner
  shot_speed: 85,      // km/h (strong shot)
  gk_x: 3.66,          // GK at center
  gk_y: 0.44,          // GK slightly set
  shot_distance: 15,   // meters
}
```

---

## 6. Step 4: Create the PSxG API Route

Create `frontend/app/api/calculate-psxg/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import type { PSxGRequest, PSxGResponse } from '@/lib/types'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  try {
    const body: PSxGRequest = await request.json()

    const response = await fetch(`${API_BASE}/calculate_psxg`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, message: `API error: ${errorText}` },
        { status: response.status }
      )
    }

    const data: PSxGResponse = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        success: false,
        message: `Failed to reach API. Is it running on ${API_BASE}? ${message}`,
        psxg: 0,
        zone: '',
        gk_dive_distance: 0,
        ball_travel_time: 0,
        gk_reach_time: 0,
        time_margin: 0,
        save_difficulty: '',
        model_used: '',
        shot_speed: 0,
        dist_from_center: 0,
      },
      { status: 503 }
    )
  }
}
```

Also create the combined API route at `frontend/app/api/calculate-combined/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import type { CombinedRequest, CombinedResponse } from '@/lib/types'

const API_BASE = process.env.XG_API_URL || 'http://127.0.0.1:8000'

export async function POST(request: NextRequest) {
  try {
    const body: CombinedRequest = await request.json()

    const response = await fetch(`${API_BASE}/calculate_combined`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, message: `API error: ${errorText}` },
        { status: response.status }
      )
    }

    const data: CombinedResponse = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      {
        success: false,
        message: `Failed to reach API. ${message}`,
        xg: 0,
        psxg: 0,
        combined: 0,
        xg_details: {},
        psxg_details: {},
      },
      { status: 503 }
    )
  }
}
```

---

## 7. Step 5: Add a GoalFrame UI Component

Create `frontend/components/GoalFrame.tsx` — this is the visual centerpiece of the PSxG integration. It renders a goal frame view (similar to the PSxG Model's `main.html` SVG) where users can:

- Drag the ball to set shot target position in the goal
- Drag the goalkeeper to set their position
- View PSxG zone heatmap

```tsx
'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

const GOAL_WIDTH = 7.32  // meters
const GOAL_HEIGHT = 2.44 // meters

interface GoalFrameProps {
  shotEndX: number        // 0 to 7.32 (left to right post)
  shotEndY: number        // 0 to 2.44 (ground to crossbar)
  gkX: number             // GK X position in goal frame
  gkY: number             // GK Y position in goal frame
  shotSpeed: number        // km/h
  zonePSxG?: Record<string, number>  // Optional: zone heatmap from API
  onShotEndChange: (x: number, y: number) => void
  onGkChange: (x: number, y: number) => void
}

// Map meter coordinates to SVG viewBox (732 x 244)
function toSvgX(m: number) { return (m / GOAL_WIDTH) * 732 }
function toSvgY(m: number) { return (m / GOAL_HEIGHT) * 244 }
function fromSvgX(svgX: number) { return Math.max(0.01, Math.min(GOAL_WIDTH - 0.01, (svgX / 732) * GOAL_WIDTH)) }
function fromSvgY(svgY: number) { return Math.max(0.01, Math.min(GOAL_HEIGHT - 0.01, (svgY / 244) * GOAL_HEIGHT)) }

/* ─── Zone coloring helper ─── */
function zoneColor(psxg: number): string {
  if (psxg >= 0.85) return 'rgba(233,30,99,0.6)'   // red/pink — high PSxG
  if (psxg >= 0.70) return 'rgba(233,30,99,0.4)'
  if (psxg >= 0.50) return 'rgba(255,152,0,0.5)'    // orange
  if (psxg >= 0.35) return 'rgba(255,193,7,0.5)'    // yellow
  if (psxg >= 0.20) return 'rgba(76,175,80,0.5)'    // green
  return 'rgba(76,175,80,0.35)'                      // light green
}

function labelColor(psxg: number): string {
  return psxg >= 0.50 ? '#fff' : 'rgba(255,255,255,0.9)'
}

export default function GoalFrame({
  shotEndX, shotEndY, gkX, gkY, shotSpeed, zonePSxG,
  onShotEndChange, onGkChange,
}: GoalFrameProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [dragging, setDragging] = useState<'ball' | 'gk' | null>(null)

  /* ─── Default zone values (base PSxG without GK position) ─── */
  const defaultZones: Record<string, number> = {
    '2-0': 0.92, '2-1': 0.58, '2-2': 0.58, '2-3': 0.92,
    '1-0': 0.65, '1-1': 0.28, '1-2': 0.28, '1-3': 0.65,
    '0-0': 0.48, '0-1': 0.18, '0-2': 0.18, '0-3': 0.48,
  }
  const zones = zonePSxG ?? defaultZones

  /* ─── Drag handlers ─── */
  const getSVGPoint = useCallback((clientX: number, clientY: number) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * 732,
      y: ((clientY - rect.top) / rect.height) * 244,
    }
  }, [])

  const onPointerDown = useCallback((type: 'ball' | 'gk') => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    setDragging(type)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    const pt = getSVGPoint(e.clientX, e.clientY)
    if (dragging === 'ball') {
      onShotEndChange(fromSvgX(pt.x), fromSvgY(pt.y))
    } else {
      onGkChange(fromSvgX(pt.x), fromSvgY(pt.y))
    }
  }, [dragging, getSVGPoint, onShotEndChange, onGkChange])

  const onPointerUp = useCallback(() => setDragging(null), [])

  /* ─── Zone builder ─── */
  const rows = 3
  const cols = 4
  const cellW = 732 / cols
  const cellH = 244 / rows
  const zoneElements: React.ReactNode[] = []

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${rows - 1 - r}-${c}` // row 2=top, 0=bottom
      const psxg = zones[key] ?? 0
      const cx = c * cellW + cellW / 2
      const cy = r * cellH + cellH / 2
      zoneElements.push(
        <g key={key}>
          <rect
            x={c * cellW + 6} y={r * cellH + 6}
            width={cellW - 12} height={cellH - 12}
            rx={4}
            fill={zoneColor(psxg)}
            stroke="rgba(255,255,255,0.25)"
            strokeWidth={1}
          />
          <text
            x={cx} y={cy - 6}
            textAnchor="middle" dominantBaseline="middle"
            fill={labelColor(psxg)}
            fontSize={18} fontWeight="bold"
          >
            {(psxg * 100).toFixed(0)}%
          </text>
          <text
            x={cx} y={cy + 14}
            textAnchor="middle" dominantBaseline="middle"
            fill="rgba(255,255,255,0.5)"
            fontSize={10}
          >
            {key}
          </text>
        </g>
      )
    }
  }

  /* ─── Render ─── */
  const ballSvgX = toSvgX(shotEndX)
  const ballSvgY = toSvgY(shotEndY)
  const gkSvgX = toSvgX(gkX)
  const gkSvgY = toSvgY(gkY)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black text-[#ce93d8] uppercase tracking-wider flex items-center gap-2">
          <span>🥅</span> Goal Frame — PSxG Heatmap
        </h3>
        <span className="text-[10px] font-bold font-mono tabular-nums text-[#606060]">
          {shotSpeed} km/h
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox="0 0 732 244"
        className="w-full touch-none select-none"
        style={{ aspectRatio: '732/244' }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {/* Net background */}
        <defs>
          <pattern id="net" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 0 0 L 24 24 M 24 0 L 0 24" stroke="rgba(255,255,255,0.08)" strokeWidth={1} fill="none" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="732" height="244" fill="#0a1f0a" />
        <rect x="12" y="12" width="708" height="220" fill="url(#net)" />

        {/* Zones */}
        {zoneElements}

        {/* Grid lines */}
        {[1, 2, 3].map(c => (
          <line key={`gv${c}`} x1={c * cellW} y1={0} x2={c * cellW} y2={244}
            stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
        ))}
        {[1, 2].map(r => (
          <line key={`gh${r}`} x1={0} y1={r * cellH} x2={732} y2={r * cellH}
            stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
        ))}

        {/* Posts & crossbar */}
        <rect x="0" y="0" width={10} height={244} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />
        <rect x={722} y="0" width={10} height={244} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />
        <rect x="0" y="0" width={732} height={10} fill="#e0e0e0" stroke="#bbb" strokeWidth={1} />

        {/* Ground indicator */}
        <rect x={10} y={232} width={712} height={12} fill="rgba(76,175,80,0.25)" />
        <text x={366} y={242} fill="rgba(255,255,255,0.4)" fontSize={10} textAnchor="middle">GROUND</text>

        {/* GK */}
        <g
          style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={onPointerDown('gk')}
        >
          <ellipse cx={gkSvgX} cy={gkSvgY + 40} rx={20} ry={6} fill="rgba(0,0,0,0.3)" />
          <rect x={gkSvgX - 14} y={gkSvgY - 10} width={28} height={40} rx={4}
            fill="#e74c3c" stroke="#c0392b" strokeWidth={2} />
          <circle cx={gkSvgX} cy={gkSvgY - 14} r={12}
            fill="#f5d0c5" stroke="#d4a999" strokeWidth={1} />
          <circle cx={gkSvgX - 10} cy={gkSvgY + 5} r={5} fill="#2ecc71" />
          <circle cx={gkSvgX + 10} cy={gkSvgY + 5} r={5} fill="#2ecc71" />
        </g>

        {/* Ball */}
        <g
          style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={onPointerDown('ball')}
        >
          <circle cx={ballSvgX} cy={ballSvgY} r={14} fill="#fff" stroke="#333" strokeWidth={2} />
          <circle cx={ballSvgX} cy={ballSvgY} r={5} fill="none" stroke="#333" strokeWidth={1} />
        </g>
      </svg>

      {/* Position info */}
      <div className="grid grid-cols-2 gap-3 text-xs font-bold">
        <div className="flex items-center gap-2 text-[#4CAF50] bg-[#1A1A1A] border-2 border-[#000] px-3 py-2">
          <span>🎯 Ball:</span>
          <span className="font-mono tabular-nums">
            ({shotEndX.toFixed(2)}m, {shotEndY.toFixed(2)}m)
          </span>
        </div>
        <div className="flex items-center gap-2 text-[#e74c3c] bg-[#1A1A1A] border-2 border-[#000] px-3 py-2">
          <span>🧤 GK:</span>
          <span className="font-mono tabular-nums">
            ({gkX.toFixed(2)}m, {gkY.toFixed(2)}m)
          </span>
        </div>
      </div>
    </div>
  )
}
```

---

## 8. Step 6: Update ShotForm with PSxG Inputs

Add PSxG-specific controls to `frontend/components/ShotForm.tsx`.

**Add a new Section** for "Shot Speed" after the "Shot Quality" section:

```tsx
{/* PSxG Section - Shot Speed & Placement in Goal */}
<Section label="PSxG (Execution)" icon="⚡" accentColor="#CE93D8" defaultOpen>
  <SliderInput
    label="Shot Speed"
    value={psxgParams.shotSpeed}
    min={40} max={140} step={5}
    unit=" km/h"
    onChange={(v) => onPsxgChange({ ...psxgParams, shotSpeed: v })}
  />
  <div className="grid grid-cols-2 gap-3">
    <SliderInput
      label="Target X in Goal"
      value={psxgParams.shotEndX}
      min={0} max={7.32} step={0.1}
      unit="m"
      onChange={(v) => onPsxgChange({ ...psxgParams, shotEndX: v })}
    />
    <SliderInput
      label="Target Y in Goal"
      value={psxgParams.shotEndY}
      min={0} max={2.44} step={0.1}
      unit="m"
      onChange={(v) => onPsxgChange({ ...psxgParams, shotEndY: v })}
    />
  </div>
  <div className="grid grid-cols-2 gap-3">
    <SliderInput
      label="GK Goal X"
      value={psxgParams.gkX}
      min={0} max={7.32} step={0.1}
      unit="m"
      onChange={(v) => onPsxgChange({ ...psxgParams, gkX: v })}
    />
    <SliderInput
      label="GK Goal Y"
      value={psxgParams.gkY}
      min={0} max={2.44} step={0.1}
      unit="m"
      onChange={(v) => onPsxgChange({ ...psxgParams, gkY: v })}
    />
  </div>
</Section>
```

You'll need to update the `ShotFormProps` interface to accept PSxG params:

```typescript
interface ShotFormProps {
  params: ShotRequest
  psxgParams: PSxGRequest           // NEW
  onChange: (params: ShotRequest) => void
  onPsxgChange: (params: PSxGRequest) => void  // NEW
  onCalculate: () => void
  loading: boolean
}
```

---

## 9. Step 7: Update ResultsPanel with PSxG Output

Add PSxG result display to `frontend/components/ResultsPanel.tsx`.

```tsx
'use client'

import type { XGResponse, PSxGResponse } from '@/lib/types'

interface ResultsPanelProps {
  result: XGResponse | null
  psxgResult: PSxGResponse | null    // NEW
  error: string | null
  loading: boolean
}

// ─── Add these components after ScoreboardXG ───

function ScoreboardPSxG({ psxg }: { psxg: number }) {
  const pct = (psxg * 100).toFixed(1)
  const getBg = () => {
    if (psxg >= 0.85) return '#E91E63'
    if (psxg >= 0.70) return '#E91E63'
    if (psxg >= 0.50) return '#FF9800'
    if (psxg >= 0.35) return '#EAB308'
    if (psxg >= 0.20) return '#22C55E'
    return '#6B7280'
  }
  return (
    <div className="brutal flex flex-col items-center py-6 px-8" style={{ background: getBg() }}>
      <span className="text-6xl font-black leading-none text-black tracking-tighter tabular-nums">
        {pct}<span className="text-3xl">%</span>
      </span>
      <span className="text-xs font-bold text-black/70 uppercase tracking-widest mt-1">
        Post-Shot xG (PSxG)
      </span>
    </div>
  )
}

// ─── Add inside the main return after the xG section ───

{psxgResult && (
  <>
    <ScoreboardPSxG psxg={psxgResult.psxg} />

    {/* Shot Quality = PSxG - xG */}
    {result && (
      <div className="border-2 border-[#000] bg-[#1A1A1A] p-4"
           style={{ boxShadow: '4px 4px 0px #000' }}>
        <div className="text-center">
          <span className="text-xs font-black text-[#A0A0A0] uppercase tracking-wider">
            ⚡ Shot Quality
          </span>
          <div className="mt-2 font-black font-mono tabular-nums"
               style={{
                 fontSize: '2rem',
                 color: psxgResult.psxg > result.xg ? '#22C55E' : '#EF4444'
               }}>
            {((psxgResult.psxg - result.xg) * 100).toFixed(1)}%
          </div>
          <span className="text-[10px] font-bold text-[#606060] uppercase tracking-wider">
            PSxG — xG {psxgResult.psxg > result.xg ? '(above expectation)' : '(below expectation)'}
          </span>
        </div>
      </div>
    )}

    {/* PSxG Breakdown */}
    <div className="border-2 border-[#000] bg-[#1A1A1A] p-4"
         style={{ boxShadow: '3px 3px 0px #000' }}>
      <h4 className="text-xs font-black text-[#A0A0A0] uppercase tracking-wider mb-3">
        ⚙️ PSxG Breakdown
      </h4>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <StatCard label="GK Dive" value={psxgResult.gk_dive_distance} unit="m" icon="🏃" color="#CE93D8" />
        <StatCard label="Ball Travel" value={psxgResult.ball_travel_time} unit="s" icon="⏱" color="#CE93D8" />
        <StatCard label="GK Reach" value={psxgResult.gk_reach_time} unit="s" icon="🧤" color="#CE93D8" />
        <StatCard label="Time Margin" value={psxgResult.time_margin} unit="s" icon="📊" color="#CE93D8" />
      </div>
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs font-bold text-[#A0A0A0] uppercase tracking-wider">
          Save Difficulty:
        </span>
        <span className="text-xs font-black px-3 py-1 border-2 border-[#000]"
              style={{
                background: psxgResult.save_difficulty === 'Nearly Impossible' ? '#E91E63' :
                           psxgResult.save_difficulty === 'Very Hard' ? '#FF9800' :
                           psxgResult.save_difficulty === 'Hard' ? '#EAB308' :
                           psxgResult.save_difficulty === 'Medium' ? '#22C55E' :
                           '#6B7280',
                color: '#000'
              }}>
          {psxgResult.save_difficulty}
        </span>
      </div>
    </div>
  </>
)}
```

---

## 10. Step 8: Wire Everything Together in `page.tsx`

Update `frontend/app/page.tsx` to:

1. Import PSxG types and default params
2. Add PSxG state management
3. Call PSxG API alongside xG
4. Pass PSxG data to components
5. Display PSxG results

```tsx
'use client'

import { useState, useCallback } from 'react'
import ShotForm from '@/components/ShotForm'
import SoccerPitch from '@/components/SoccerPitch'
import GoalFrame from '@/components/GoalFrame'       // NEW
import ResultsPanel from '@/components/ResultsPanel'
import XGComparisonChart from '@/components/XGComparisonChart'
import type { ShotRequest, XGResponse, PSxGRequest, PSxGResponse } from '@/lib/types'
import { DEFAULT_SHOT_REQUEST, DEFAULT_PSXG_REQUEST } from '@/lib/types'

export default function Home() {
  const [shotParams, setShotParams] = useState<ShotRequest>(DEFAULT_SHOT_REQUEST)
  const [psxgParams, setPsxgParams] = useState<PSxGRequest>(DEFAULT_PSXG_REQUEST)  // NEW
  const [result, setResult] = useState<XGResponse | null>(null)
  const [psxgResult, setPsxgResult] = useState<PSxGResponse | null>(null)          // NEW
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const calculateAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    setResult(null)
    setPsxgResult(null)
    try {
      // Calculate xG
      const xgRes = await fetch('/api/calculate-xg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shotParams),
      })
      const xgData = await xgRes.json()
      if (!xgRes.ok || !xgData.success) {
        setError(xgData.message || 'Failed to calculate xG')
        setLoading(false)
        return
      }
      setResult(xgData)

      // Calculate PSxG (use the distance from xG result)
      const psxgBody = {
        ...psxgParams,
        shot_distance: xgData.distance,
      }
      const psxgRes = await fetch('/api/calculate-psxg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(psxgBody),
      })
      const psxgData = await psxgRes.json()
      if (psxgRes.ok && psxgData.success) {
        setPsxgResult(psxgData)
      }

      // Add to history (optional)
      setHistory((prev) => [{ params: shotParams, psxgParams, result: xgData, psxg: psxgData }, ...prev].slice(0, 20))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setLoading(false)
    }
  }, [shotParams, psxgParams])

  // ─── PSxG position handlers ───
  const handleShotEndChange = useCallback((x: number, y: number) => {
    setPsxgParams((prev) => ({ ...prev, shot_end_x: x, shot_end_y: y }))
  }, [])

  const handleGkGoalChange = useCallback((x: number, y: number) => {
    setPsxgParams((prev) => ({ ...prev, gk_x: x, gk_y: y }))
  }, [])

  // ... rest of your existing code ...

  return (
    <div className="min-h-full">
      {/* ... existing header ... */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-[1440px] mx-auto">
        {/* ── Left Column ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pitch section - unchanged */}
          {/* Goal Frame section - NEW */}
          <div className="bg-[#1A1A1A] p-4 sm:p-5"
               style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
            <GoalFrame
              shotEndX={psxgParams.shot_end_x}
              shotEndY={psxgParams.shot_end_y}
              gkX={psxgParams.gk_x}
              gkY={psxgParams.gk_y}
              shotSpeed={psxgParams.shot_speed}
              onShotEndChange={handleShotEndChange}
              onGkChange={handleGkGoalChange}
            />
          </div>

          {/* Results - show both xG and PSxG */}
          {(result || psxgResult) && (
            <div className="bg-[#1A1A1A] p-4 sm:p-5"
                 style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
              <ResultsPanel
                result={result}
                psxgResult={psxgResult}
                error={null}
                loading={false}
              />
            </div>
          )}
          {/* ... rest of left column */}
        </div>

        {/* ── Right Column ── */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 space-y-4">
            {/* Shot Form - now with PSxG section */}
            <div className="bg-[#1A1A1A] p-4 sm:p-5"
                 style={{ border: '3px solid #000', boxShadow: '6px 6px 0px #000' }}>
              <ShotForm
                params={shotParams}
                psxgParams={psxgParams}
                onChange={setShotParams}
                onPsxgChange={setPsxgParams}
                onCalculate={calculateAll}
                loading={loading}
              />
            </div>
            {/* ... */}
          </div>
        </div>
      </div>
    </div>
  )
}
```

---

## 11. Running the Integrated App

### Start the Backend (FastAPI)

```bash
cd xG-Model

# Option A: Using virtual env
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python api_server.py
```

The server starts on `http://localhost:8000`.

### Verify PSxG Endpoints

```bash
# Test PSxG endpoint
curl -X POST http://localhost:8000/calculate_psxg \
  -H "Content-Type: application/json" \
  -d '{
    "shot_end_x": 6.5,
    "shot_end_y": 2.2,
    "shot_speed": 90,
    "gk_x": 3.66,
    "gk_y": 0,
    "shot_distance": 15
  }'

# Expected:
# {"psxg": 0.88, "zone": "TOP_R", "save_difficulty": "...", ...}
```

### Start the Frontend (Next.js)

```bash
cd xG-Model/frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 12. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (Next.js)                        │
│                                                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  SoccerPitch │  │  GoalFrame   │  │   ResultsPanel       │   │
│  │  (drag shot, │  │  (drag ball  │  │   ┌─────┐ ┌──────┐  │   │
│  │   GK, defs)  │  │   & GK in   │  │   │ xG  │ │ PSxG │  │   │
│  │              │  │   goal)      │  │   └─────┘ └──────┘  │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                      │              │
│  ┌──────┴─────────────────┴──────────────────────┴─────────┐   │
│  │              ShotForm (xG + PSxG parameters)             │   │
│  └──────────────────────────┬───────────────────────────────┘   │
│                             │                                   │
│  POST /api/calculate-xg    POST /api/calculate-psxg             │
└─────────────────────────────┼───────────────────────────────────┘
                              │
┌─────────────────────────────┼───────────────────────────────────┐
│                Next.js API Routes (proxies)                      │
│  ┌─────────────────┐  ┌─────────────────────┐                  │
│  │ /api/calculate-xg│  │ /api/calculate-psxg │                  │
│  └────────┬─────────┘  └──────────┬──────────┘                  │
└───────────┼───────────────────────┼─────────────────────────────┘
            │                       │
┌───────────┼───────────────────────┼─────────────────────────────┐
│           ▼                       ▼                              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              FastAPI Backend (localhost:8000)            │    │
│  │                                                         │    │
│  │  POST /calculate_xg      → calculate_xg_enhanced.py     │    │
│  │  POST /calculate_psxg    → calculate_psxg.py            │    │
│  │  POST /calculate_combined→ xg + psxg                    │    │
│  │  GET  /psxg_zones        → zone heatmap data            │    │
│  │  POST /calculate_zone_psxg→ 12-zone grid calculation    │    │
│  │                                                         │    │
│  │  ┌──────────────┐    ┌──────────────┐                   │    │
│  │  │ xg_model.pkl │    │ psxg_model.pkl│                  │    │
│  │  │ xg_scaler    │    │ psxg_scaler   │                  │    │
│  │  │ xg_features  │    │ psxg_features │                  │    │
│  │  └──────────────┘    └──────────────┘                   │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Reference: Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `calculate_psxg.py` | **Copy** from PSxG Model | PSxG calculation engine |
| `psxg_model.pkl` | **Copy** from PSxG Model | Trained XGBoost model |
| `psxg_scaler.pkl` | **Copy** from PSxG Model | StandardScaler |
| `psxg_features.pkl` | **Copy** from PSxG Model | Feature names list |
| `api_server.py` | **Modify** | Add PSxG models + endpoints |
| `frontend/lib/types.ts` | **Modify** | Add PSxG TypeScript types |
| `frontend/app/api/calculate-psxg/route.ts` | **Create** | PSxG API proxy route |
| `frontend/app/api/calculate-combined/route.ts` | **Create** | Combined API proxy route |
| `frontend/components/GoalFrame.tsx` | **Create** | Goal frame visualization + drag |
| `frontend/components/ShotForm.tsx` | **Modify** | Add PSxG parameter inputs |
| `frontend/components/ResultsPanel.tsx` | **Modify** | Add PSxG result display |
| `frontend/app/page.tsx` | **Modify** | Wire PSxG state + layout |
| `frontend/app/globals.css` | **Modify** (optional) | Add any PSxG specific styles |

---

## Next Steps After Integration

1. **Train the PSxG model** (if not already): `python generate_psxg_synthetic_data.py` then `python train_psxg_model.py`
2. **Auto-fill PSxG params from pitch**: Derive `shot_end_x/y` from the shot's angle and the GK's position on the pitch
3. **Add shot quality visualization**: A combined bar chart showing xG vs PSxG side by side
4. **Save shot history**: Store both xG and PSxG values for retrospective analysis
5. **Match analysis**: Load a CSV of shots and compute both xG and PSxG for each

---

## How PSxG Works: Technical Reference

### Physics Model (Fallback)

When the XGBoost model is unavailable, `calculate_psxg.py` uses a physics-based approach:

```
PSxG = 1 - save_probability

save_probability = timing_factor × positional_difficulty

timing_factor   = f(ball_travel_time - (gk_reaction_time + gk_reach_time))
positional_diff = corner_penalty (top corners = hardest to save)
```

### XGBoost Model Features

The trained model uses 27 features including:

| Feature | Description |
|---------|-------------|
| `shot_end_x` / `shot_end_y` | Ball destination in goal |
| `shot_speed` | Speed in km/h |
| `shot_distance` | Distance from which shot taken |
| `gk_x` / `gk_y` | GK position in goal frame |
| `gk_dive_distance` | Euclidean distance from GK to ball |
| `ball_travel_time` | Time for ball to reach goal |
| `dist_from_center` | Distance from goal center |
| `corner_distance_*` | Distance to each corner |
| `is_corner_shot` | Binary: within 1.5m of corner |
| `speed_category` | 0=slow, 1=medium, 2=fast, 3=thunderbolt |
| `time_margin` | Ball travel time minus GK reach time |

---

> **Pro Tip:** The most impactful integration is the **GoalFrame component** — it gives users an interactive goal view where they can visually place shots and see the PSxG heatmap update in real-time, exactly like the PSxG Model's standalone demo.
