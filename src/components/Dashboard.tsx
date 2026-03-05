/**
 * Dashboard.tsx
 * Top controls: mode toggle (Daily/Random), word size selector, seed display, new game button.
 */

import type { GameMode } from '../types';
import { AVAILABLE_SIZES } from '../constants/wordList';

interface DashboardProps {
    mode: GameMode;
    size: number;
    seed: number | null;
    isRunning: boolean;
    isSolved: boolean;
    onModeChange: (mode: GameMode) => void;
    onSizeChange: (size: number) => void;
    onNewGame: () => void;
}

export default function Dashboard({
    mode,
    size,
    seed,
    isRunning,
    isSolved,
    onModeChange,
    onSizeChange,
    onNewGame,
}: DashboardProps) {
    return (
        <div className="dashboard">
            {/* Mode Toggle */}
            <div className="mode-toggle">
                <button
                    className={`mode-btn ${mode === 'daily' ? 'active' : ''}`}
                    onClick={() => onModeChange('daily')}
                    disabled={isRunning}
                >
                    ☀️ Daily
                </button>
                <button
                    className={`mode-btn ${mode === 'random' ? 'active' : ''}`}
                    onClick={() => onModeChange('random')}
                    disabled={isRunning}
                >
                    🎲 Random
                </button>
            </div>

            {/* Size Selector — only visible in Random mode */}
            {mode === 'random' && (
                <div className="size-selector">
                    <span className="size-label">Word Size</span>
                    <div className="size-buttons">
                        {AVAILABLE_SIZES.map((s) => (
                            <button
                                key={s}
                                className={`size-btn ${size === s ? 'active' : ''}`}
                                onClick={() => onSizeChange(s)}
                                disabled={isRunning}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Seed Display — only in Random mode */}
            {mode === 'random' && seed !== null && (
                <div className="seed-display">
                    <span className="seed-label">Seed</span>
                    <span className="seed-value">#{seed}</span>
                </div>
            )}

            {/* New Game Button */}
            <button
                className="new-game-btn"
                onClick={onNewGame}
                disabled={isRunning}
            >
                {isSolved ? '🎉 Play Again' : '🔄 New Game'}
            </button>
        </div>
    );
}
