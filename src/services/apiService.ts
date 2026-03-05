/**
 * apiService.ts
 * Axios-based API layer for the Votee Wordle API.
 * All endpoints are stateless GET requests.
 */

import axios from 'axios';
import type { GuessResult } from '../types';

/** Base URL for the Votee Wordle API */
const BASE_URL = 'https://wordle.votee.dev:8000';

/** Axios instance with default configuration */
const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
});

/**
 * Daily Mode — guess the official "Word of the Day".
 * @param guess - The word to guess
 * @param size  - Word length (default: 5)
 * @returns Array of per-letter feedback results
 */
export async function fetchDaily(
    guess: string,
    size: number = 5
): Promise<GuessResult[]> {
    const { data } = await api.get<GuessResult[]>('/daily', {
        params: { guess, size },
    });
    return data;
}

/**
 * Random Mode — play against a randomly generated word.
 * Use the same `seed` across guesses to target the same word.
 * @param guess - The word to guess
 * @param size  - Word length (default: 5)
 * @param seed  - Optional seed to lock the random word
 * @returns Array of per-letter feedback results
 */
export async function fetchRandom(
    guess: string,
    size: number = 5,
    seed?: number
): Promise<GuessResult[]> {
    const { data } = await api.get<GuessResult[]>('/random', {
        params: { guess, size, ...(seed !== undefined && { seed }) },
    });
    return data;
}

/**
 * Word Mode — test against a known target word (debug).
 * @param word  - The secret target word
 * @param guess - The word to guess
 * @returns Array of per-letter feedback results
 */
export async function fetchWord(
    word: string,
    guess: string
): Promise<GuessResult[]> {
    const { data } = await api.get<GuessResult[]>(`/word/${word}`, {
        params: { guess },
    });
    return data;
}
