/**
 * AIControls.tsx
 * Controls for the AI Solver: Run/Stop button with status indicator.
 */

interface AIControlsProps {
    isRunning: boolean;
    isSolved: boolean;
    isFailed: boolean;
    guessCount: number;
    onStart: () => void;
    onStop: () => void;
}

export default function AIControls({
    isRunning,
    isSolved,
    isFailed,
    guessCount,
    onStart,
    onStop,
}: AIControlsProps) {
    /** Determine the status message and icon */
    const getStatus = () => {
        if (isSolved) return { text: 'Solved!', icon: '🎉', className: 'status-solved' };
        if (isFailed) return { text: 'Failed', icon: '😞', className: 'status-failed' };
        if (isRunning) return { text: 'Thinking...', icon: '🤖', className: 'status-running' };
        return { text: 'Ready', icon: '💡', className: 'status-ready' };
    };

    const status = getStatus();

    return (
        <div className="ai-controls">
            {/* Status Indicator */}
            <div className={`ai-status ${status.className}`}>
                <span className="status-icon">{status.icon}</span>
                <span className="status-text">{status.text}</span>
                {guessCount > 0 && (
                    <span className="guess-counter">
                        Guess {guessCount}/6
                    </span>
                )}
            </div>

            {/* Action Button */}
            {!isSolved && !isFailed ? (
                <button
                    className={`ai-btn ${isRunning ? 'stop' : 'start'}`}
                    onClick={isRunning ? onStop : onStart}
                >
                    {isRunning ? (
                        <>
                            <span className="btn-icon">⏹</span> Stop AI
                        </>
                    ) : (
                        <>
                            <span className="btn-icon">▶</span> Run AI Solver
                        </>
                    )}
                </button>
            ) : null}
        </div>
    );
}
