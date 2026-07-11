export interface ShotRequest {
  shot_x: number
  shot_y: number
  gk_x: number
  gk_y: number
  defenders: [number, number][]
  shot_params: ShotParams
  target_goal: 'left' | 'right'
}

export interface ShotParams {
  bodyPart: string
  shotType: string
  situation: string
  previousAction: string
  playerPosition: string
  matchTime: number
  scoresDiff: number
  firstTouch: boolean
  underPressure: boolean
  shotPower: number
  shotPlacement: number
}

export interface XGResponse {
  xg: number
  distance: number
  angle: number
  defender_impact: DefenderImpact
  gk_distance: number
  shot_params_impact: number
  success: boolean
  message: string
}

export interface DefenderImpact {
  very_close: number
  close: number
  nearby: number
  area: number
  total_reduction: number
  closest_impact: number
}

export const PITCH_WIDTH = 105
export const PITCH_HEIGHT = 68
export const GOAL_WIDTH = 7.32
export const PENALTY_AREA_WIDTH = 40.32
export const PENALTY_AREA_HEIGHT = 16.5
export const GOAL_AREA_WIDTH = 18.32
export const GOAL_AREA_HEIGHT = 5.5
export const CENTER_CIRCLE_RADIUS = 9.15
export const PENALTY_SPOT_DISTANCE = 11
export const GOAL_Y_CENTER = 34

export const BODY_PARTS = ['Right Foot', 'Left Foot', 'Head', 'Other'] as const
export const SHOT_TYPES = ['Shot', 'Volley', 'Header', 'Placed', 'Power', 'Chip'] as const
export const SITUATIONS = ['Open Play', 'Counter Attack', 'Set Piece', 'Through Ball', 'Penalty'] as const
export const PREVIOUS_ACTIONS = ['Pass', 'Dribble', 'Cross', 'Rebound', 'Through Ball'] as const
export const PLAYER_POSITIONS = ['Forward', 'Midfielder', 'Winger', 'Defender', 'Goalkeeper'] as const

export const MAX_DEFENDERS = 8

export const DEFENDER_FORMATIONS: Record<string, [number, number][]> = {
  // Tight block near edge of box — all between shot and goal, narrow & compact
  Compact: [
    [86, 30], [88, 38], [82, 34], [92, 34],
  ],
  // Spread across key defensive areas: high press, wide, channel, deep, box
  Scattered: [
    [80, 14], [90, 54], [76, 34], [86, 24], [98, 36],
  ],
  // Deep defensive line — all between penalty area and goal line
  LowBlock: [
    [96, 26], [98, 34], [96, 42], [102, 28], [102, 40],
  ],
  // Pushed high — tight to the attacker, compressing space
  HighPress: [
    [78, 22], [76, 34], [78, 46],    // Front press — close to the ball
    [86, 26], [86, 42], [82, 34],     // Cover line — supporting depth
  ],
}

export interface PSxGRequest {
  shot_end_x: number  // Ball target X in goal (0-7.32m, 0=left post)
  shot_end_y: number  // Ball target Y in goal (0-2.44m, 0=ground)
  shot_speed: number  // Shot speed in km/h
  gk_x: number        // GK position in goal frame X
  gk_y: number        // GK position in goal frame Y
  shot_distance: number  // Distance shot was taken from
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

export const DEFAULT_SHOT_PARAMS: ShotParams = {
  bodyPart: 'Right Foot',
  shotType: 'Shot',
  situation: 'Open Play',
  previousAction: 'Pass',
  playerPosition: 'Forward',
  matchTime: 45,
  scoresDiff: 0,
  firstTouch: false,
  underPressure: false,
  shotPower: 75,
  shotPlacement: 5,
}

export const DEFAULT_SHOT_REQUEST: ShotRequest = {
  shot_x: 75,
  shot_y: 34,
  gk_x: 100,
  gk_y: 34,
  defenders: [
    [80, 30],
    [82, 38],
    [78, 34],
    [85, 28],
  ],
  shot_params: DEFAULT_SHOT_PARAMS,
  target_goal: 'right',
}

export const DEFAULT_PSXG_REQUEST: PSxGRequest = {
  shot_end_x: 5.50,
  shot_end_y: 1.94,
  shot_speed: 85,
  gk_x: 3.66,
  gk_y: 1.22,
  shot_distance: 15,
}
