/**
 * WordleSolver.ts
 * Smart AI Solver for Wordle with a 3-phase strategy:
 *
 * Logic 1 (Exploration): Choose common "starter" words with maximum unique
 *   letters to gather the most information about the hidden word quickly.
 *   Each starter is picked to cover as many new, unguessed letters as possible.
 *
 * Logic 2 (No Repeats): Never re-guess a word that was already guessed.
 *
 * Logic 3 (Exploitation): Once enough information is gathered, guess from
 *   the filtered candidate list. Words must match all known constraints:
 *   - correct letters locked in their exact positions
 *   - present letters must exist but NOT at previously tried positions
 *   - absent letters are fully excluded
 */

import type { GuessResult } from '../types';

/**
 * Pre-computed "best starter" words by word size.
 * Each list has words with high unique-letter coverage of common English letters.
 * E, T, A, O, I, N, S, H, R are the most frequent — starters cover these first.
 */
const STARTER_WORDS: Record<number, string[]> = {
    4: ['rate', 'soil', 'dunk'],   // covers r,a,t,e,s,o,i,l,d,u,n,k
    5: ['salet', 'crony', 'humid'], // covers s,a,l,e,t,c,r,o,n,y,h,u,m,i,d
    6: ['saline', 'detour', 'champ'], // broad coverage
    7: ['saltier', 'economy', 'pushing'],
};

export class WordleSolver {
    /** Full candidate list, filtered progressively */
    private candidates: string[];

    /** Words already guessed — Logic 2: never repeat */
    private guessedWords: Set<string> = new Set();

    /** Letters confirmed absent (not in the word at all) */
    private absentLetters: Set<string> = new Set();

    /** Letters confirmed correct: position → letter */
    private correctPositions: Map<number, string> = new Map();

    /** Letters confirmed present but wrong position: letter → set of excluded positions */
    private presentLetters: Map<string, Set<number>> = new Map();

    /** All letters we have already tested (union of all guessed letters) */
    private testedLetters: Set<string> = new Set();

    /** Word size for this game */
    private wordSize: number;

    /** Current guess number (0-indexed) */
    private guessNumber: number = 0;

    constructor(wordList: string[], wordSize: number = 5) {
        this.candidates = [...wordList];
        this.wordSize = wordSize;
    }

    // ─── Public Getters ──────────────────────────────────────

    getCandidates(): string[] {
        return [...this.candidates];
    }

    getCandidateCount(): number {
        return this.candidates.length;
    }

    // ─── Core Logic ──────────────────────────────────────────

    /**
     * filterWords — applies all constraints from the latest guess feedback.
     * Accumulates constraints across rounds and re-filters the full candidate list.
     *
     * Handles duplicate letters correctly:
     *   If a letter appears as both "correct" and "absent" in the same guess,
     *   it means the word has that letter but only at the correct position(s).
     */
    filterWords(guessResults: GuessResult[]): void {
        // Track which letters in THIS guess are known to be in the word
        const knownInThisGuess: Set<string> = new Set();

        // First pass: accumulate correct and present constraints
        for (const r of guessResults) {
            const letter = r.guess.toLowerCase();
            this.testedLetters.add(letter);

            if (r.result === 'correct') {
                this.correctPositions.set(r.slot, letter);
                knownInThisGuess.add(letter);
            } else if (r.result === 'present') {
                if (!this.presentLetters.has(letter)) {
                    this.presentLetters.set(letter, new Set());
                }
                this.presentLetters.get(letter)!.add(r.slot);
                knownInThisGuess.add(letter);
            }
        }

        // Second pass: mark absent letters (only if NOT also correct/present in this guess)
        for (const r of guessResults) {
            const letter = r.guess.toLowerCase();
            if (r.result === 'absent' && !knownInThisGuess.has(letter)) {
                this.absentLetters.add(letter);
            }
        }

        // Apply ALL accumulated constraints to filter candidates
        this.candidates = this.candidates.filter((word) => {
            const w = word.toLowerCase();

            // Constraint: correct letters must be at exact positions
            for (const [pos, letter] of this.correctPositions) {
                if (w[pos] !== letter) return false;
            }

            // Constraint: present letters must exist but NOT at excluded positions
            for (const [letter, excludedPositions] of this.presentLetters) {
                if (!w.includes(letter)) return false;
                for (const pos of excludedPositions) {
                    if (w[pos] === letter) return false;
                }
            }

            // Constraint: absent letters must not appear at all
            for (const letter of this.absentLetters) {
                if (w.includes(letter)) return false;
            }

            return true;
        });

        this.guessNumber++;
    }

    /**
     * getNextWord — the main decision function.
     *
     * Phase 1 (Exploration): If we have few constraints (< 2 correct letters found),
     *   use starter words that maximize NEW unique letter coverage.
     *   This gathers the most information fastest.
     *
     * Phase 2 (Exploitation): Once we have enough info, pick the best
     *   candidate from the filtered list using letter-frequency scoring.
     *   Prefer candidates that still explore untested letters when possible.
     */
    getNextWord(): string {
        // ── Logic 2: Remove already-guessed words from candidates ──
        this.candidates = this.candidates.filter(
            (w) => !this.guessedWords.has(w.toLowerCase())
        );

        if (this.candidates.length === 0) return '';
        if (this.candidates.length === 1) {
            const word = this.candidates[0];
            this.guessedWords.add(word.toLowerCase());
            return word;
        }

        // ── Logic 1: Exploration phase — use starters for max info ──
        // Use starters when we have few correct letters (still gathering info)
        const haveEnoughInfo = this.correctPositions.size >= 2 || this.candidates.length <= 20;
        const isEarlyRound = this.guessNumber < 2;

        if (isEarlyRound && !haveEnoughInfo) {
            const starterWord = this.pickBestStarter();
            if (starterWord) {
                this.guessedWords.add(starterWord.toLowerCase());
                return starterWord;
            }
        }

        // ── Logic 3: Exploitation phase — pick from filtered candidates ──
        const bestCandidate = this.pickBestCandidate();
        this.guessedWords.add(bestCandidate.toLowerCase());
        return bestCandidate;
    }

    // ─── Strategy Helpers ────────────────────────────────────

    /**
     * Logic 1: Pick the best starter word from our pre-computed list.
     * Score each starter by how many NEW (untested) unique letters it introduces.
     * The more new letters, the more information we gain.
     * Also ensures the starter respects known correct positions.
     */
    private pickBestStarter(): string | null {
        const starters = STARTER_WORDS[this.wordSize] || STARTER_WORDS[5];

        let bestWord: string | null = null;
        let bestNewLetters = -1;

        for (const word of starters) {
            // Skip already guessed words (Logic 2)
            if (this.guessedWords.has(word.toLowerCase())) continue;

            // Skip starters that conflict with known correct positions
            const w = word.toLowerCase();
            let conflicts = false;
            for (const [pos, letter] of this.correctPositions) {
                if (w[pos] !== letter) {
                    conflicts = true;
                    break;
                }
            }
            if (conflicts) continue;

            // Count how many NEW unique letters this starter introduces
            const uniqueLetters = new Set(w);
            let newLetterCount = 0;
            for (const letter of uniqueLetters) {
                if (!this.testedLetters.has(letter)) {
                    newLetterCount++;
                }
            }

            if (newLetterCount > bestNewLetters) {
                bestNewLetters = newLetterCount;
                bestWord = word;
            }
        }

        // Only use a starter if it introduces at least 2 new letters
        return bestNewLetters >= 2 ? bestWord : null;
    }

    /**
     * Logic 3: Pick the best candidate word using letter-frequency scoring.
     *
     * Scoring considers:
     *   1. Letter frequency: how common each letter is across remaining candidates
     *   2. Unique letters: prefer words with more unique letters (no repeated letters)
     *   3. Untested bonus: prefer words that include letters we haven't tested yet
     *      (even in exploitation phase, we still want to learn new information)
     */
    private pickBestCandidate(): string {
        // Step 1: Build letter frequency map from remaining candidates
        const frequencyMap: Map<string, number> = new Map();
        for (const word of this.candidates) {
            const w = word.toLowerCase();
            // Count each letter only once per word for frequency
            const seen = new Set<string>();
            for (const char of w) {
                if (!seen.has(char)) {
                    frequencyMap.set(char, (frequencyMap.get(char) || 0) + 1);
                    seen.add(char);
                }
            }
        }

        // Step 2: Score each candidate
        let bestWord = this.candidates[0];
        let bestScore = -Infinity;

        for (const word of this.candidates) {
            const w = word.toLowerCase();
            const uniqueLetters = new Set(w);
            let score = 0;

            for (const letter of uniqueLetters) {
                // Base score: letter frequency in remaining candidates
                const freq = frequencyMap.get(letter) || 0;
                score += freq;

                // Bonus for untested letters — encourages information gathering
                if (!this.testedLetters.has(letter)) {
                    score += this.candidates.length * 0.3;
                }
            }

            // Bonus for having more unique letters (penalize repeated letters)
            // A 5-letter word with 5 unique letters is better than one with 4
            score += uniqueLetters.size * (this.candidates.length * 0.1);

            if (score > bestScore) {
                bestScore = score;
                bestWord = word;
            }
        }

        return bestWord;
    }

    /**
     * Resets the solver with a fresh word list for a new game.
     */
    reset(wordList: string[], wordSize: number = 5): void {
        this.candidates = [...wordList];
        this.wordSize = wordSize;
        this.guessedWords.clear();
        this.absentLetters.clear();
        this.correctPositions.clear();
        this.presentLetters.clear();
        this.testedLetters.clear();
        this.guessNumber = 0;
    }
}
