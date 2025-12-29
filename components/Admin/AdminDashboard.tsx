/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useState, useEffect } from 'react';
import { GameResult } from '../../types';
import { X, Lock, Download, RotateCcw, Search, Check, Filter } from 'lucide-react';

interface Props {
    onClose: () => void;
}

const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const AdminDashboard: React.FC<Props> = ({ onClose }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    
    const [results, setResults] = useState<GameResult[]>([]);
    const [filterVictory, setFilterVictory] = useState(false);
    const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

    useEffect(() => {
        if (isAuthenticated) {
            try {
                const stored = localStorage.getItem('misa_runner_results');
                if (stored) {
                    setResults(JSON.parse(stored));
                }
            } catch (e) {
                console.error("Failed to load results", e);
            }
        }
    }, [isAuthenticated]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (username === 'admin' && password === 'Tuanxoandeptrai@@@') {
            setIsAuthenticated(true);
            setError('');
        } else {
            setError('Invalid credentials');
        }
    };

    const getFilteredResults = () => {
        let filtered = [...results];
        if (filterVictory) {
            filtered = filtered.filter(r => r.isVictory);
        }
        filtered.sort((a, b) => {
            // Sort by timestamp
            const dateA = new Date(a.timestamp).getTime();
            const dateB = new Date(b.timestamp).getTime();
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });
        return filtered;
    };

    const exportToExcel = () => {
        const data = getFilteredResults();
        
        // Define headers
        const headers = ["Employee ID", "Level", "Duration (MM:SS)", "Score", "Gold Coins", "Status", "Time (GMT+7)"];
        
        // Convert data to CSV format
        const csvContent = [
            headers.join(","),
            ...data.map(row => [
                `"${row.employeeId}"`,
                row.level,
                formatTime(row.duration),
                row.score,
                row.coins,
                row.isVictory ? "VICTORY" : "GAME OVER",
                `"${row.timestamp}"`
            ].join(","))
        ].join("\n");

        // Create Blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `misa_runner_results_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isAuthenticated) {
        return (
            <div className="absolute inset-0 z-[200] bg-slate-900 flex items-center justify-center p-4">
                <button onClick={onClose} className="absolute top-4 right-4 text-white hover:text-red-400">
                    <X className="w-8 h-8" />
                </button>
                <div className="bg-slate-800 p-8 rounded-xl border border-cyan-500/30 shadow-2xl w-full max-w-md">
                    <div className="flex justify-center mb-6">
                        <div className="bg-cyan-500/20 p-4 rounded-full">
                            <Lock className="w-10 h-10 text-cyan-400" />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white text-center mb-6 font-cyber">ADMIN ACCESS</h2>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-slate-400 text-sm mb-1">Username</label>
                            <input 
                                type="text" 
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-slate-400 text-sm mb-1">Password</label>
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        {error && <p className="text-red-400 text-sm">{error}</p>}
                        <button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded transition-colors">
                            LOGIN
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const filteredData = getFilteredResults();

    return (
        <div className="absolute inset-0 z-[200] bg-slate-900 text-white flex flex-col pointer-events-auto">
            {/* Header */}
            <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800">
                <h1 className="text-xl font-bold font-cyber flex items-center text-cyan-400">
                    <Lock className="w-5 h-5 mr-2" /> MISSION CONTROL
                </h1>
                <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full">
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Toolbar */}
            <div className="p-4 bg-slate-800/50 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-4">
                    <button 
                        onClick={() => setFilterVictory(!filterVictory)}
                        className={`flex items-center px-4 py-2 rounded text-sm font-bold transition-colors border ${filterVictory ? 'bg-green-600 border-green-500 text-white' : 'bg-slate-700 border-slate-600 text-slate-300'}`}
                    >
                        <Filter className="w-4 h-4 mr-2" />
                        {filterVictory ? 'SHOWING VICTORIES' : 'SHOW ALL'}
                    </button>
                    
                    <button 
                        onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                        className="flex items-center px-4 py-2 bg-slate-700 border border-slate-600 rounded text-slate-300 text-sm font-bold hover:bg-slate-600"
                    >
                        <RotateCcw className={`w-4 h-4 mr-2 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
                        {sortOrder === 'desc' ? 'NEWEST FIRST' : 'OLDEST FIRST'}
                    </button>
                </div>

                <div className="flex gap-4">
                    <div className="px-4 py-2 bg-slate-900 rounded border border-slate-700 text-sm">
                        Total Records: <span className="font-bold text-cyan-400">{filteredData.length}</span>
                    </div>
                    <button 
                        onClick={exportToExcel}
                        className="flex items-center px-6 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold shadow-lg transition-transform active:scale-95"
                    >
                        <Download className="w-4 h-4 mr-2" /> EXPORT EXCEL (.csv)
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-4">
                <div className="border border-slate-700 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-800 text-slate-400 uppercase font-bold text-xs">
                            <tr>
                                <th className="p-4">Employee ID</th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Level</th>
                                <th className="p-4">Score</th>
                                <th className="p-4">Gold Coins</th>
                                <th className="p-4">Duration</th>
                                <th className="p-4">Date (GMT+7)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {filteredData.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-8 text-center text-slate-500 italic">No mission records found.</td>
                                </tr>
                            ) : (
                                filteredData.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-800/50 transition-colors">
                                        <td className="p-4 font-mono font-bold text-white">{row.employeeId}</td>
                                        <td className="p-4">
                                            {row.isVictory ? (
                                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/30">
                                                    <Check className="w-3 h-3 mr-1" /> VICTORY
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                                                    FAILED
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4 text-slate-300">{row.level}</td>
                                        <td className="p-4 font-bold text-yellow-400">{row.score.toLocaleString()}</td>
                                        <td className="p-4 text-slate-300">{row.coins}</td>
                                        <td className="p-4 font-mono text-slate-400">{formatTime(row.duration)}</td>
                                        <td className="p-4 text-slate-500 text-xs">{row.timestamp}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};