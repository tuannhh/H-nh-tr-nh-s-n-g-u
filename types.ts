/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum ObjectType {
  OBSTACLE = 'OBSTACLE',
  COIN = 'COIN', 
  LETTER = 'LETTER',
  HEART = 'HEART'
}

export interface GameObject {
  id: string;
  type: ObjectType;
  position: [number, number, number]; // x, y, z
  active: boolean;
  value?: string; // For letters (G, E, M...)
  color?: string;
  targetIndex?: number; // Index in the target word
  points?: number; // Score value for coins
}

export interface GameResult {
    id: string;
    employeeId: string;
    level: number; 
    duration: number; // ms
    timestamp: string; // ISO or formatted
    coins: number;
    score: number;
    isVictory: boolean;
    createdAt: number; // Timestamp in ms for data retention policy
}

export const LANE_WIDTH = 2.2;
export const JUMP_HEIGHT = 2.5;
export const JUMP_DURATION = 0.6; // seconds
export const RUN_SPEED_BASE = 22.5;
export const SPAWN_DISTANCE = 120;
export const REMOVE_DISTANCE = 20; // Behind player

// Colors for "GAU VANG MISA" (11 characters)
export const GEMINI_COLORS = [
    '#FF0000', // G - Red
    '#FF7F00', // A - Orange
    '#FFFF00', // U - Yellow
    '#00FF00', // V - Green
    '#0000FF', // A - Blue
    '#4B0082', // N - Indigo
    '#9400D3', // G - Violet
    '#FF1493', // M - Deep Pink
    '#00CED1', // I - Dark Turquoise
    '#FF4500', // S - Orange Red
    '#32CD32', // A - Lime Green
];