/**
 * Keyboard.tsx
 * Displays remaining candidates count, the current word being guessed,
 * and a visual QWERTY keyboard with color-coded letter statuses.
 */

import type { LetterStatus } from '../types';

interface KeyboardProps {
    letterStatuses: LetterStatus;
    candidateCount: number;
    currentWord: string;
}

/** QWERTY keyboard layout */
const KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

export default function Keyboard({
    letterStatuses,
    candidateCount,
    currentWord,
}: KeyboardProps) {
    return (
        <div className="keyboard-section">
            {/* Info Bar */}
            <div className="keyboard-info">
                <div className="info-item">
                    <span className="info-label">Candidates</span>
                    <span className="info-value">{candidateCount.toLocaleString()}</span>
                </div>
                {currentWord && (
                    <div className="info-item">
                        <span className="info-label">Current Word</span>
                        <span className="info-value current-word">
                            {currentWord.toUpperCase()}
                        </span>
                    </div>
                )}
            </div>

            {/* QWERTY Keyboard */}
            <div className="keyboard">
                {KEYBOARD_ROWS.map((row, i) => (
                    <div className="keyboard-row" key={`krow-${i}`}>
                        {row.map((letter) => {
                            const status = letterStatuses[letter.toLowerCase()] || '';
                            return (
                                <div
                                    key={letter}
                                    className={`key ${status}`}
                                >
                                    {letter}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
}
