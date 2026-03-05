/**
 * App.tsx
 * Root component for the Wordle AI Bot.
 * Manages all game state: mode, size, seed, guesses, solver, and AI auto-play.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { GameMode, GuessEntry, LetterStatus, GuessResult } from './types';
import { fetchDaily, fetchRandom } from './services/apiService';
import { getWordsBySize } from './constants/wordList';
import { WordleSolver } from './solver/WordleSolver';
import Dashboard from './components/Dashboard';
import GameBoard from './components/GameBoard';
import AIControls from './components/AIControls';
import Keyboard from './components/Keyboard';

const MAX_GUESSES = 6;

export default function App() {
  // ─── Game Settings ───────────────────────────────────────
  const [mode, setMode] = useState<GameMode>('daily');
  const [size, setSize] = useState<number>(5);
  const [seed, setSeed] = useState<number | null>(null);

  // ─── Game State ──────────────────────────────────────────
  const [guesses, setGuesses] = useState<GuessEntry[]>([]);
  const [isSolved, setIsSolved] = useState(false);
  const [isFailed, setIsFailed] = useState(false);

  // ─── AI State ────────────────────────────────────────────
  const [isRunning, setIsRunning] = useState(false);
  const [currentWord, setCurrentWord] = useState('');
  const [candidateCount, setCandidateCount] = useState(0);
  const [letterStatuses, setLetterStatuses] = useState<LetterStatus>({});

  // ─── Refs for AI loop ────────────────────────────────────
  const solverRef = useRef<WordleSolver | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRunningRef = useRef(false);
  /** Ref to track guesses inside the async AI loop (avoids stale closures) */
  const guessesRef = useRef<GuessEntry[]>([]);

  /**
   * Generate a random seed for Random mode.
   */
  const generateSeed = useCallback(() => {
    return Math.floor(Math.random() * 100000);
  }, []);

  /**
   * Initialize or reset the game state.
   */
  const resetGame = useCallback(() => {
    // Stop any running AI
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setIsRunning(false);
    isRunningRef.current = false;

    // Reset game state
    setGuesses([]);
    guessesRef.current = [];
    setIsSolved(false);
    setIsFailed(false);
    setCurrentWord('');
    setLetterStatuses({});

    // Initialize solver with fresh word list
    const words = getWordsBySize(size);
    const solver = new WordleSolver(words, size);
    solverRef.current = solver;
    setCandidateCount(solver.getCandidateCount());

    // Generate new seed for random mode
    if (mode === 'random') {
      setSeed(generateSeed());
    }
  }, [mode, size, generateSeed]);

  // Reset game when mode or size changes
  useEffect(() => {
    resetGame();
  }, [resetGame]);

  /**
   * Update the keyboard letter statuses based on guess results.
   * Priority: correct > present > absent (never downgrade a letter).
   */
  const updateLetterStatuses = useCallback(
    (results: GuessResult[]) => {
      setLetterStatuses((prev) => {
        const next = { ...prev };
        for (const r of results) {
          const letter = r.guess.toLowerCase();
          const existing = next[letter];
          // Priority: correct > present > absent
          if (r.result === 'correct') {
            next[letter] = 'correct';
          } else if (r.result === 'present' && existing !== 'correct') {
            next[letter] = 'present';
          } else if (
            r.result === 'absent' &&
            existing !== 'correct' &&
            existing !== 'present'
          ) {
            next[letter] = 'absent';
          }
        }
        return next;
      });
    },
    []
  );

  /**
   * Execute one step of the AI solver (sequential, non-overlapping).
   * Returns true if the game should continue, false if done.
   */
  const aiStep = useCallback(async (
    currentMode: GameMode,
    currentSize: number,
    currentSeed: number | null
  ): Promise<boolean> => {
    const solver = solverRef.current;
    if (!solver || !isRunningRef.current) return false;

    // Pick the best candidate
    const word = solver.getNextWord();
    if (!word) {
      // No candidates left — the target word isn't in our dictionary.
      // Fall back: try a common starter word if early, otherwise fail.
      setIsRunning(false);
      isRunningRef.current = false;
      setIsFailed(true);
      return false;
    }

    setCurrentWord(word);

    // Call the API
    try {
      let results: GuessResult[];
      if (currentMode === 'daily') {
        results = await fetchDaily(word, currentSize);
      } else {
        results = await fetchRandom(word, currentSize, currentSeed ?? undefined);
      }

      // Build the guess entry
      const entry: GuessEntry = { word, results };
      const newGuesses = [...guessesRef.current, entry];
      guessesRef.current = newGuesses;
      setGuesses(newGuesses);

      // Update keyboard colors
      updateLetterStatuses(results);

      // Check if solved (all correct)
      const solved = results.every((r) => r.result === 'correct');
      if (solved) {
        setIsSolved(true);
        setIsRunning(false);
        isRunningRef.current = false;
        return false;
      }

      // Check if out of guesses
      if (newGuesses.length >= MAX_GUESSES) {
        setIsFailed(true);
        setIsRunning(false);
        isRunningRef.current = false;
        return false;
      }

      // Filter candidates based on feedback for the next step
      solver.filterWords(results);
      setCandidateCount(solver.getCandidateCount());

      return true; // continue
    } catch (error) {
      console.error('API error:', error);
      setIsRunning(false);
      isRunningRef.current = false;
      return false;
    }
  }, [updateLetterStatuses]);

  /**
   * Start the AI auto-play loop.
   * Uses a sequential async loop: each step waits for the previous to complete
   * before scheduling the next one (1000ms delay between guesses).
   */
  const startAI = useCallback(() => {
    if (isSolved || isFailed) return;

    setIsRunning(true);
    isRunningRef.current = true;

    // Capture current settings so they stay stable throughout the game
    const currentMode = mode;
    const currentSize = size;
    const currentSeed = seed;

    const runLoop = async () => {
      // Execute one step and wait for it to fully complete
      const shouldContinue = await aiStep(currentMode, currentSize, currentSeed);

      // Only schedule next step if we should continue and AI is still running
      if (shouldContinue && isRunningRef.current) {
        timeoutRef.current = setTimeout(runLoop, 1000);
      }
    };

    // Start the first step immediately
    runLoop();
  }, [aiStep, isSolved, isFailed, mode, size, seed]);

  /**
   * Stop the AI auto-play loop.
   */
  const stopAI = useCallback(() => {
    setIsRunning(false);
    isRunningRef.current = false;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  /**
   * Handle mode change from dashboard.
   */
  const handleModeChange = useCallback(
    (newMode: GameMode) => {
      setMode(newMode);
      if (newMode === 'random') {
        setSeed(generateSeed());
      } else {
        setSeed(null);
        setSize(5); // Daily mode is always 5 letters
      }
    },
    [generateSeed]
  );

  return (
    <div className="app-container">
      {/* Background decorations */}
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />

      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">
          <span className="title-icon">🤖</span>
          Wordle AI Bot
        </h1>
        <p className="app-subtitle">
          Powered by letter frequency analysis
        </p>
      </header>

      {/* Main Content */}
      <main className="app-main">
        <Dashboard
          mode={mode}
          size={size}
          seed={seed}
          isRunning={isRunning}
          isSolved={isSolved}
          onModeChange={handleModeChange}
          onSizeChange={setSize}
          onNewGame={resetGame}
        />

        <AIControls
          isRunning={isRunning}
          isSolved={isSolved}
          isFailed={isFailed}
          guessCount={guesses.length}
          onStart={startAI}
          onStop={stopAI}
        />

        <GameBoard
          guesses={guesses}
          maxGuesses={MAX_GUESSES}
          wordSize={size}
          currentGuess={isRunning ? currentWord : undefined}
        />

        <Keyboard
          letterStatuses={letterStatuses}
          candidateCount={candidateCount}
          currentWord={currentWord}
        />
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>
          Votee Wordle API •{' '}
          <a
            href="https://wordle.votee.dev:8000"
            target="_blank"
            rel="noopener noreferrer"
          >
            API Docs
          </a>
        </p>
      </footer>
    </div>
  );
}
