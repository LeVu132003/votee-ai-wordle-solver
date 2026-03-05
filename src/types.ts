/**
 * types.ts
 * Core TypeScript interfaces and types for the Wordle AI Bot.
 */

/** Feedback status for each letter in a guess */
export type ResultKind = 'correct' | 'present' | 'absent';

/** Single letter result from the API */
export interface GuessResult {
    /** 0-based index of the character in the word */
    slot: number;
    /** The character guessed at this slot */
    guess: string;
    /** Feedback: correct (green), present (yellow), absent (grey) */
    result: ResultKind;
}

/** Game mode selection */
export type GameMode = 'daily' | 'random';

/** Represents a single completed guess with its results */
export interface GuessEntry {
    word: string;
    results: GuessResult[];
}

/** Letter status tracking for the keyboard display */
export type LetterStatus = Record<string, ResultKind>;
