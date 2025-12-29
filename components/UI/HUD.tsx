/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useState } from 'react';
import { Heart, Zap, Trophy, Diamond, Rocket, Shield, Play, User, Clock, Calendar, Lock } from 'lucide-react';
import { useStore, TARGET_WORD } from '../../store';
import { GameStatus, GEMINI_COLORS, RUN_SPEED_BASE } from '../../types';
import { audio } from '../System/Audio';
import { AdminDashboard } from '../Admin/AdminDashboard';

// Format milliseconds to MM:SS
const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const HUD: React.FC = () => {
  const { score, lives, maxLives, collectedLetters, status, restartGame, startGame, coinsCollected, isImmortalityActive, speed, employeeId, setEmployeeId, gameDuration, gameEndTime } = useStore();
  const [inputError, setInputError] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const containerClass = "absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-8 z-50";

  const handleStart = () => {
      if (!employeeId.trim()) {
          setInputError(true);
          return;
      }
      audio.init();
      startGame();
  };

  if (showAdmin) {
      return <AdminDashboard onClose={() => setShowAdmin(false)} />;
  }

  if (status === GameStatus.MENU) {
      return (
          <div className="absolute inset-0 flex items-center justify-center z-[100] bg-sky-900/60 backdrop-blur-md p-4 pointer-events-auto">
              <div className="relative w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border-2 border-cyan-500/50 animate-in zoom-in-95 duration-500 bg-slate-900">
                
                {/* Background with Image and Gradients */}
                <div className="absolute inset-0">
                     <img 
                      src="https://www.gstatic.com/aistudio/starter-apps/gemini_runner/gemini_runner.png" 
                      alt="Runner Cover" 
                      className="w-full h-full object-cover opacity-60 scale-110 blur-[3px]" // Blur to hide original text
                     />
                     {/* Heavy gradient at top to completely hide original title */}
                     <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-900/95"></div>
                </div>
                
                <div className="relative z-10 flex flex-col justify-between items-center p-8 min-h-[550px]">
                    
                    {/* Top Title Section - Replaces Gemini Runner */}
                    <div className="flex flex-col items-center text-center mt-6">
                        <h1 className="text-5xl md:text-6xl font-black font-cyber italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-cyan-300 transform -skew-x-6"
                            style={{ filter: 'drop-shadow(0 0 10px rgba(0,255,255,0.8)) drop-shadow(0 0 20px rgba(0,100,255,0.5))' }}>
                            GAU VANG
                        </h1>
                         <h1 className="text-5xl md:text-6xl font-black font-cyber italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 to-yellow-500 transform -skew-x-6 mt-[-8px]"
                            style={{ filter: 'drop-shadow(0 0 10px rgba(255,215,0,0.8)) drop-shadow(0 0 20px rgba(255,69,0,0.5))' }}>
                            MISA
                        </h1>
                        
                        <div className="w-24 h-1 bg-cyan-400 rounded-full my-5 shadow-[0_0_15px_#00ffff]"></div>
                        
                        <h2 className="text-xl md:text-2xl font-bold font-mono text-white tracking-[0.2em] uppercase"
                            style={{ textShadow: '0 0 10px #00ffff' }}>
                            Hunting Journey
                        </h2>
                    </div>

                    {/* Bottom Controls Section */}
                    <div className="w-full mt-auto">
                        {/* ID Input */}
                        <div className="w-full mb-5">
                            <label className="text-xs text-cyan-300 font-bold ml-1 mb-1 block tracking-wider">PILOT IDENTIFICATION</label>
                            <div className={`flex items-center bg-slate-800/80 border-2 rounded-xl px-4 py-4 shadow-lg backdrop-blur-sm transition-all ${inputError ? 'border-red-500 shake' : 'border-cyan-500/50 focus-within:border-cyan-400'}`}>
                                <User className="text-cyan-400 w-5 h-5 mr-3" />
                                <input 
                                    type="text" 
                                    placeholder="ENTER EMPLOYEE ID" 
                                    className="w-full bg-transparent outline-none text-white font-bold placeholder-slate-500 font-mono tracking-wider uppercase"
                                    value={employeeId}
                                    onChange={(e) => {
                                        setEmployeeId(e.target.value);
                                        setInputError(false);
                                    }}
                                />
                            </div>
                            {inputError && <p className="text-red-400 text-xs font-bold mt-2 ml-1 text-left animate-pulse">⚠ PLEASE ENTER ID</p>}
                        </div>

                        {/* Start Button */}
                        <button 
                          onClick={handleStart}
                          className="w-full group relative px-6 py-5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black text-xl rounded-xl transition-all shadow-[0_0_20px_rgba(0,200,255,0.4)] hover:shadow-[0_0_30px_rgba(0,200,255,0.6)] hover:scale-[1.02] overflow-hidden border border-cyan-400/30"
                        >
                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                            <span className="relative z-10 tracking-widest flex items-center justify-center font-cyber italic">
                                START MISSION <Play className="ml-3 w-6 h-6 fill-white animate-pulse" />
                            </span>
                        </button>
                        
                        <div className="mt-4 flex justify-between items-center">
                            <button onClick={() => setShowAdmin(true)} className="text-slate-600 text-[10px] hover:text-cyan-400 transition-colors flex items-center">
                                <Lock className="w-3 h-3 mr-1" /> ADMIN
                            </button>
                            <p className="text-slate-500 text-[10px] font-mono tracking-widest">SYSTEM READY // WAITING FOR INPUT</p>
                        </div>
                     </div>
                </div>
              </div>
          </div>
      );
  }

  if (status === GameStatus.GAME_OVER) {
      return (
          <div className="absolute inset-0 bg-black/80 z-[100] text-white pointer-events-auto backdrop-blur-md overflow-y-auto">
              <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
                <h1 className="text-4xl md:text-6xl font-black text-red-500 mb-2 drop-shadow-lg font-cyber text-center">GAME OVER</h1>
                
                {/* Collected Letters Display */}
                <div className="flex flex-wrap justify-center gap-1 md:gap-2 mb-8 max-w-3xl px-2">
                    {TARGET_WORD.map((char, idx) => {
                        const isCollected = collectedLetters.includes(idx);
                        const color = GEMINI_COLORS[idx % GEMINI_COLORS.length];
                        return (
                            <div 
                                key={idx}
                                className={`
                                    w-8 h-10 md:w-10 md:h-12 flex items-center justify-center 
                                    border-2 rounded-md font-black text-lg md:text-xl font-cyber
                                    transition-all duration-300
                                `}
                                style={{
                                    borderColor: isCollected ? color : 'rgba(100, 100, 100, 0.3)',
                                    color: isCollected ? '#fff' : 'rgba(150, 150, 150, 0.3)',
                                    backgroundColor: isCollected ? color : 'rgba(50, 50, 50, 0.3)',
                                    boxShadow: isCollected ? `0 0 15px ${color}` : 'none',
                                    opacity: isCollected ? 1 : 0.6
                                }}
                            >
                                {char}
                            </div>
                        );
                    })}
                </div>

                <div className="grid grid-cols-1 gap-3 md:gap-4 text-center mb-8 w-full max-w-md text-gray-100">
                    <div className="bg-white/10 p-3 md:p-4 rounded-lg border border-white/20 flex items-center justify-between">
                        <div className="flex items-center"><User className="mr-2 w-4 h-4"/> ID</div>
                        <div className="text-xl font-bold font-mono">{employeeId}</div>
                    </div>
                    {/* Level display removed or could show Difficulty Score */}
                    <div className="bg-white/10 p-3 md:p-4 rounded-lg border border-white/20 flex items-center justify-between">
                        <div className="flex items-center text-blue-300"><Clock className="mr-2 w-4 h-4"/> DURATION</div>
                        <div className="text-xl font-bold font-mono">{formatTime(gameDuration)}</div>
                    </div>
                    <div className="bg-white/10 p-3 md:p-4 rounded-lg border border-white/20 flex items-center justify-between">
                        <div className="flex items-center text-purple-300"><Calendar className="mr-2 w-4 h-4"/> TIME (GMT+7)</div>
                        <div className="text-sm md:text-lg font-bold font-mono">{gameEndTime}</div>
                    </div>
                    <div className="bg-white/10 p-3 md:p-4 rounded-lg border border-white/20 flex items-center justify-between">
                        <div className="flex items-center text-green-300"><Diamond className="mr-2 w-4 h-4"/> GOLD COINS</div>
                        <div className="text-xl font-bold font-mono">{coinsCollected}</div>
                    </div>
                     <div className="bg-white/20 p-3 md:p-4 rounded-lg flex items-center justify-between mt-2">
                        <div className="flex items-center text-white font-bold">TOTAL SCORE</div>
                        <div className="text-2xl md:text-3xl font-bold font-cyber text-yellow-300">{score.toLocaleString()}</div>
                    </div>
                </div>

                <button 
                  onClick={() => { audio.init(); restartGame(); }}
                  className="px-8 md:px-10 py-3 md:py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold text-lg md:text-xl rounded hover:scale-105 transition-all shadow-lg"
                >
                    PLAY AGAIN
                </button>
              </div>
          </div>
      );
  }

  if (status === GameStatus.VICTORY) {
    return (
        <div className="absolute inset-0 bg-gradient-to-b from-sky-400 to-blue-600 z-[100] text-white pointer-events-auto backdrop-blur-md overflow-y-auto">
            <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
                <Rocket className="w-16 h-16 md:w-24 md:h-24 text-yellow-300 mb-4 animate-bounce drop-shadow-lg" />
                <h1 className="text-3xl md:text-6xl font-black text-white mb-2 drop-shadow-md font-cyber text-center leading-tight">
                    VICTORY!
                </h1>
                <p className="text-blue-100 text-sm md:text-2xl font-mono mb-8 tracking-widest text-center">
                    GOLDEN BEAR CAPTURED
                </p>
                
                <div className="grid grid-cols-1 gap-4 text-center mb-8 w-full max-w-md">
                     <div className="bg-white/20 p-4 rounded-lg border border-white/30 flex justify-between items-center">
                        <div className="text-sm font-bold">ID:</div>
                        <div className="text-xl font-bold">{employeeId}</div>
                    </div>
                    <div className="bg-white/20 p-4 rounded-lg border border-white/30 flex justify-between items-center">
                        <div className="text-sm font-bold">TIME:</div>
                        <div className="text-xl font-bold text-yellow-300">{formatTime(gameDuration)}</div>
                    </div>
                    <div className="bg-white/20 p-4 rounded-lg border border-white/30 flex justify-between items-center">
                        <div className="text-sm font-bold">FINISHED AT:</div>
                        <div className="text-sm font-bold text-white">{gameEndTime}</div>
                    </div>
                    <div className="bg-white/30 p-6 rounded-xl border border-white/50 shadow-lg">
                        <div className="text-xs md:text-sm text-blue-100 mb-1 tracking-wider">TOTAL SCORE</div>
                        <div className="text-3xl md:text-4xl font-bold font-cyber text-yellow-300">{score.toLocaleString()}</div>
                    </div>
                </div>

                <button 
                  onClick={() => { audio.init(); restartGame(); }}
                  className="px-8 md:px-12 py-4 md:py-5 bg-white text-blue-600 font-black text-lg md:text-xl rounded hover:scale-105 transition-all shadow-xl tracking-widest"
                >
                    PLAY AGAIN
                </button>
            </div>
        </div>
    );
  }

  return (
    <div className={containerClass}>
        {/* Top Bar */}
        <div className="flex justify-between items-start w-full">
            <div className="flex flex-col">
                <div className="text-3xl md:text-5xl font-bold text-blue-600 drop-shadow-sm font-cyber bg-white/50 px-2 rounded-md backdrop-blur-sm">
                    {score.toLocaleString()}
                </div>
            </div>
            
            <div className="flex space-x-1 md:space-x-2">
                {[...Array(maxLives)].map((_, i) => (
                    <Heart 
                        key={i} 
                        className={`w-6 h-6 md:w-8 md:h-8 ${i < lives ? 'text-red-500 fill-red-500' : 'text-gray-400 fill-gray-400'} drop-shadow-sm`} 
                    />
                ))}
            </div>
        </div>
        
        {/* Active Skill Indicator */}
        {isImmortalityActive && (
             <div className="absolute top-24 left-1/2 transform -translate-x-1/2 text-yellow-500 font-bold text-xl md:text-2xl animate-pulse flex items-center drop-shadow-md bg-white/80 px-4 py-1 rounded-full">
                 <Shield className="mr-2 fill-yellow-500" /> INVINCIBLE
             </div>
        )}

        {/* Target Word Collection Status - Updated for "GAU VANG MISA" */}
        <div className="absolute top-14 md:top-20 left-1/2 transform -translate-x-1/2 flex space-x-1 w-full justify-center px-2">
            {TARGET_WORD.map((char, idx) => {
                const isCollected = collectedLetters.includes(idx);
                const color = GEMINI_COLORS[idx % GEMINI_COLORS.length];

                return (
                    <div 
                        key={idx}
                        style={{
                            borderColor: isCollected ? color : 'rgba(255, 255, 255, 0.5)',
                            color: isCollected ? 'white' : 'rgba(100, 100, 100, 0.5)',
                            backgroundColor: isCollected ? color : 'rgba(255, 255, 255, 0.3)',
                            boxShadow: isCollected ? `0 0 10px ${color}` : 'none'
                        }}
                        className={`w-6 h-8 md:w-8 md:h-10 flex items-center justify-center border-2 font-black text-sm md:text-lg font-cyber rounded-md transform transition-all duration-300 backdrop-blur-sm`}
                    >
                        {char}
                    </div>
                );
            })}
        </div>

        {/* Bottom Overlay */}
        <div className="w-full flex justify-end items-end">
             <div className="flex items-center space-x-2 text-blue-900 bg-white/60 px-3 py-1 rounded-full font-bold">
                 <Zap className="w-4 h-4 md:w-6 md:h-6 fill-yellow-400 text-yellow-600" />
                 <span className="font-mono text-base md:text-xl">{Math.round((speed / RUN_SPEED_BASE) * 100)}%</span>
             </div>
        </div>
    </div>
  );
};