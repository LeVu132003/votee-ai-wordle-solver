# 🤖 Wordle AI Bot 

A smart, automated Wordle solver built with **React**, **TypeScript**, and **Tailwind CSS v4**. This bot interacts with the [Votee Wordle API](https://wordle.votee.dev:8000/docs) to play Wordle entirely on its own using a deterministic algorithmic strategy.
The public link for using: https://votee-ai-wordle-solver.vercel.app
![Wordle AI Bot Game Interface Showcase](public/preview.png)

## ✨ Features
- **Auto-Play Solver**: Watch the AI intelligently narrow down combinations based on live feedback from the API.
- **Multiple Game Modes**: 
  - **Daily Mode**: Targets the official word of the day (5 letters).
  - **Random Mode**: Targets a randomly generated word with customizable lengths (4 to 7 letters). Supports seed persistence to replay the same word.
- **Massive Vocabulary**: Utilizes a comprehensive, curated dictionary structure built from over **370,105 English words** for guessing edge cases perfectly without returning 0 candidates.
- **Responsive Animations**: Features custom UI animations tracking keyboard status, individual letter feedbacks, and sequential tile flips.

---

## 🧠 algorithmic Strategy

The AI strategy is built inside the `WordleSolver` class. It employs a **Three-Phase Logic approach** combined with letter frequency analysis:

### 1. Exploration Phase (Max Unique Letters)
If the bot has limited information (less than 2 correct letters), it targets pre-computed "starter words". 
- Starter words (e.g., `salet`, `crony` for 5 letters) are explicitly chosen because they encompass the highest frequency letters in the English language layout (`E, T, A, O, I, N, S, R, H`).
- The bot scores each starter on how many **completely untested unique letters** it can introduce into the game. The starter with the most new unique letters is guessed, rapidly sweeping the keyboard.

### 2. No Repeats Tracking
A formal constraints `Set` actively prevents the bot from reguessing a completely identical word, or an already eliminated candidate.

### 3. Exploitation Phase (Frequency Scoring)
Once enough constraint information is extracted through exploration, the bot filters the remaining dictionary pool down strictly based on the server's API feedback:
- **Correct (Green)**: Candidate *must* have the letter fixed exactly in that position.
- **Present (Yellow)**: Candidate *must* contain the letter, but rigidly excluded from the previously guessed slots.
- **Absent (Grey)**: Candidate *must completely omit* the letter. 

When generating the actual guess from the remaining pool of valid candidates, words are subjected to **Letter Frequency Scoring**. Each candidate receives a score determined by summing up the relative frequency metrics of all its constituent letters across the *remaining dictionary pool*. 
- Bonus points are additionally awarded to candidates containing **unique letters**, penalizing double-letters.
- Bonus points heavily incentivize candidates holding **untested characters**, ensuring that even when guessing logically, the AI seeks maximum data extraction until the absolute final attempt.

---

## 📚 Data Source
The dictionary running the solver has been expanded from generic sources into a highly capable 370k+ master wordlist in order to prevent candidate starvation against complex algorithmic target words (e.g., predicting `fairy`, `dairy`, and `hairy` accurately).
- Processed from the open source dataset: [**DWYL English Words**](https://raw.githubusercontent.com/dwyl/english-words/master/words_alpha.txt)
- **4-letter candidates:** 7,186 words
- **5-letter candidates:** 15,921 words
- **6-letter candidates:** 29,874 words
- **7-letter candidates:** 41,998 words

---

## 🛠 Tech Stack
- **Framework:** React 19 + TypeScript
- **Bootstrapper:** Vite 
- **Styling:** Tailwind CSS v4 (Using modern CSS v4 Theme variables & directives)
- **State Management:** Functional React component hooks (`useState`, `useRef`, `useCallback`)
- **API Client:** Axios (Handling fully sequential async queries properly bypassing React closures latency).

---

## 🚀 Getting Started

### Prerequisites
Make sure you have Node installed (v18+ recommended). 

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

### Execution
Access the interface at `http://localhost:5173`. 
Select your preferred mode from the Dashboard controls, define your size parameters (if playing Random mode) and hit **Run AI Solver**.
