/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import { create } from 'zustand';
import { GameStatus, RUN_SPEED_BASE, GameResult } from './types';
import { v4 as uuidv4 } from 'uuid';

interface GameState {
  status: GameStatus;
  score: number;
  lives: number;
  maxLives: number;
  speed: number;
  collectedLetters: number[]; 
  level: number; // Used for "Difficulty Tier" visualization now
  laneCount: number;
  coinsCollected: number;
  distance: number;
  
  // Inventory / Abilities
  hasDoubleJump: boolean;
  hasImmortality: boolean;
  isImmortalityActive: boolean;

  // New Fields
  employeeId: string;
  gameStartTime: number;
  gameEndTime: string; 
  gameDuration: number;

  // Actions
  setEmployeeId: (id: string) => void;
  startGame: () => void;
  restartGame: () => void;
  takeDamage: () => void;
  heal: () => void; // New action
  addScore: (amount: number) => void;
  collectCoin: (value: number) => void;
  collectLetter: (index: number) => void;
  setStatus: (status: GameStatus) => void;
  setDistance: (dist: number) => void;
  
  // Abilities
  activateImmortality: () => void;
  
  // Backend Simulation
  saveGameResult: (isVictory: boolean) => void;
}

// "GAU VANG MISA"
export const TARGET_WORD = ['G', 'A', 'U', 'V', 'A', 'N', 'G', 'M', 'I', 'S', 'A'];

export const useStore = create<GameState>((set, get) => ({
  status: GameStatus.MENU,
  score: 0,
  lives: 3,
  maxLives: 3,
  speed: 0,
  collectedLetters: [],
  level: 1,
  laneCount: 3, // Start with fewer lanes, can expand if needed but 3-5 is standard
  coinsCollected: 0,
  distance: 0,
  
  hasDoubleJump: false, 
  hasImmortality: false,
  isImmortalityActive: false,
  
  employeeId: '',
  gameStartTime: 0,
  gameEndTime: '',
  gameDuration: 0,

  setEmployeeId: (id) => set({ employeeId: id }),

  startGame: () => {
    set({ 
      status: GameStatus.PLAYING, 
      score: 0, 
      lives: 3, 
      maxLives: 3,
      speed: RUN_SPEED_BASE,
      collectedLetters: [],
      level: 1,
      laneCount: 5, // Allow 5 lanes for more maneuverability with hold-key
      coinsCollected: 0,
      distance: 0,
      hasDoubleJump: false,
      hasImmortality: false,
      isImmortalityActive: false,
      gameStartTime: Date.now(),
      gameEndTime: '',
      gameDuration: 0
    });
  },

  restartGame: () => {
      get().startGame();
  },

  takeDamage: () => {
    const { lives, isImmortalityActive, gameStartTime } = get();
    if (isImmortalityActive) return; 

    if (lives > 1) {
      set({ lives: lives - 1 });
    } else {
      const now = new Date();
      const timeString = now.toLocaleString('en-US', { 
          timeZone: 'Asia/Bangkok', 
          hour12: false,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
      });

      set({ 
        lives: 0, 
        status: GameStatus.GAME_OVER, 
        speed: 0,
        gameDuration: Date.now() - gameStartTime,
        gameEndTime: timeString
      });
      
      get().saveGameResult(false);
    }
  },

  heal: () => {
      const { lives, maxLives } = get();
      if (lives < maxLives) {
          set({ lives: lives + 1 });
      } else {
          // Bonus points if full health
          get().addScore(500);
      }
  },

  addScore: (amount) => set((state) => ({ score: state.score + amount })),
  
  collectCoin: (value) => set((state) => ({ 
    score: state.score + value, 
    coinsCollected: state.coinsCollected + 1 
  })),

  setDistance: (dist) => {
      // Logic for speed calculation based on distance AND progress
      const { collectedLetters } = get();
      
      // Base linear increase with distance
      let newSpeed = RUN_SPEED_BASE + (dist * 0.008);
      
      const lettersRemaining = TARGET_WORD.length - collectedLetters.length;
      
      // Increase speed gradually when 8 or fewer letters remain (Progressive Boost)
      if (lettersRemaining <= 8) {
          // boostLevel goes from 1 (8 letters left) to 8 (1 letter left)
          const boostLevel = 9 - lettersRemaining; 
          // Increase by ~10% per letter found in this phase
          // 8 left: 1.1x
          // 1 left: 1.8x
          newSpeed = newSpeed * (1 + (boostLevel * 0.1));
      }

      // Cap speed at 90
      set({ 
          distance: dist,
          speed: Math.min(90, newSpeed)
      });
  },

  collectLetter: (index) => {
    const { collectedLetters, gameStartTime } = get();
    
    if (!collectedLetters.includes(index)) {
      const newLetters = [...collectedLetters, index];

      set({ 
        collectedLetters: newLetters,
        score: get().score + 1000 // Bonus for finding a letter
      });

      // VICTORY CONDITION: Found all letters
      if (newLetters.length === TARGET_WORD.length) {
            const now = new Date();
            const timeString = now.toLocaleString('en-US', { 
                timeZone: 'Asia/Bangkok', 
                hour12: false,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });

            set({
                status: GameStatus.VICTORY,
                score: get().score + 10000, // Big bonus for winning
                gameDuration: Date.now() - gameStartTime,
                gameEndTime: timeString
            });
            get().saveGameResult(true);
      }
    }
  },

  activateImmortality: () => {
      const { hasImmortality, isImmortalityActive } = get();
      if (hasImmortality && !isImmortalityActive) {
          set({ isImmortalityActive: true });
          setTimeout(() => {
              set({ isImmortalityActive: false });
          }, 5000);
      }
  },

  setStatus: (status) => set({ status }),

  saveGameResult: (isVictory) => {
      const { employeeId, level, score, coinsCollected, gameStartTime, gameEndTime } = get();
      const duration = Date.now() - gameStartTime;
      const now = Date.now();

      const result: GameResult = {
          id: uuidv4(),
          employeeId: employeeId || 'Unknown',
          level,
          duration,
          timestamp: gameEndTime,
          coins: coinsCollected,
          score,
          isVictory,
          createdAt: now
      };

      try {
          const existing = localStorage.getItem('misa_runner_results');
          let data: GameResult[] = existing ? JSON.parse(existing) : [];
          
          // Add the new result
          data.push(result);

          // DATA RETENTION POLICY: Keep only last 2 months (60 days)
          const TWO_MONTHS_MS = 60 * 24 * 60 * 60 * 1000;
          const cutoffTime = now - TWO_MONTHS_MS;

          // Filter data
          data = data.filter(item => {
              // If createdAt is missing (legacy data), decide whether to keep or drop. 
              // We will keep it for now to avoid accidental data loss on update, 
              // but ideally legacy data should be migrated.
              if (!item.createdAt) return true; 
              return item.createdAt > cutoffTime;
          });

          localStorage.setItem('misa_runner_results', JSON.stringify(data));
      } catch (e) {
          console.error("Failed to save result", e);
      }
  }
}));