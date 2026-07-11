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
