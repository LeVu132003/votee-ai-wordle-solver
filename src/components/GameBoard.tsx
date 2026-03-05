/**
 * GameBoard.tsx
 * A grid that displays each guess with color-coded feedback.
 * Colors: green (correct), yellow (present), grey (absent).
 * Includes flip animation on reveal.
 */

import type { ReactNode } from 'react';
import type { GuessEntry } from '../types';

interface GameBoardProps {
    guesses: GuessEntry[];
    maxGuesses: number;
    wordSize: number;
    currentGuess?: string;
}

export default function GameBoard({
    guesses,
    maxGuesses,
    wordSize,
    currentGuess,
}: GameBoardProps) {
    // Build rows: completed guesses + current guess + empty rows
    const rows: ReactNode[] = [];

    // Completed guess rows
    for (let i = 0; i < guesses.length; i++) {
        const entry = guesses[i];
        rows.push(
            <div className="board-row" key={`guess-${i}`}>
                {entry.results.map((result, j) => (
                    <div
                        key={`cell-${i}-${j}`}
                        className={`board-cell filled ${result.result}`}
                        style={{ animationDelay: `${j * 100}ms` }}
                    >
                        <span className="cell-letter">{result.guess.toUpperCase()}</span>
                    </div>
                ))}
            </div>
        );
    }

    // Current guess row (being typed/thought)
    if (currentGuess && guesses.length < maxGuesses) {
        const letters = currentGuess.split('');
        rows.push(
            <div className="board-row" key="current">
                {Array.from({ length: wordSize }, (_, j) => (
                    <div
                        key={`current-${j}`}
                        className={`board-cell ${letters[j] ? 'typing' : ''}`}
                    >
                        <span className="cell-letter">
                            {letters[j]?.toUpperCase() || ''}
                        </span>
                    </div>
                ))}
            </div>
        );
    }

    // Empty rows for remaining guesses
    const emptyRowStart = guesses.length + (currentGuess ? 1 : 0);
    for (let i = emptyRowStart; i < maxGuesses; i++) {
        rows.push(
            <div className="board-row" key={`empty-${i}`}>
                {Array.from({ length: wordSize }, (_, j) => (
                    <div key={`empty-${i}-${j}`} className="board-cell">
                        <span className="cell-letter"></span>
                    </div>
                ))}
            </div>
        );
    }

    return <div className="game-board">{rows}</div>;
}
