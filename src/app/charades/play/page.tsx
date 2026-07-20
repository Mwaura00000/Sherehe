"use client";

import { useReducer, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy, ArrowLeft, RefreshCw, Play, SkipForward,
  CheckCircle2, AlertTriangle, Timer,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Prompt {
  id: string;
  category: string;
  text: string;
}
interface TurnOrder {
  name: string;
  team?: "A" | "B";
}
interface ScoreTracker {
  [key: string]: number;
}
type Screen = "HANDOFF" | "REVEAL" | "TIMER" | "SUMMARY" | "SCOREBOARD" | "SUDDEN_DEATH";
type WinCondition = "POINTS_15" | "POINTS_25" | "ROUNDS_5";
type GameMode = "FREE_FOR_ALL" | "TEAMS";

// ─── State ───────────────────────────────────────────────────────────────────

interface State {
  // config
  gameMode: GameMode;
  categories: string[];
  timerLimit: number;
  winCondition: WinCondition;
  // players
  turnOrder: TurnOrder[];
  // progress
  currentTurnIndex: number;
  currentRound: number;
  scores: ScoreTracker;
  suddenDeathTurnsLeft: number;
  // prompts
  promptsPool: Prompt[];
  usedPromptIds: string[];
  shuffleNotification: boolean;
  // current turn
  screen: Screen;
  activePrompt: Prompt | null;
  wordsThisTurn: number;
  skipsThisTurn: number;
  // timer
  timeLeft: number;
  isActive: boolean;
}

const initialState: State = {
  gameMode: "FREE_FOR_ALL",
  categories: [],
  timerLimit: 45,
  winCondition: "POINTS_15",
  turnOrder: [],
  currentTurnIndex: 0,
  currentRound: 1,
  scores: {},
  suddenDeathTurnsLeft: 0,
  promptsPool: [],
  usedPromptIds: [],
  shuffleNotification: false,
  screen: "HANDOFF",
  activePrompt: null,
  wordsThisTurn: 0,
  skipsThisTurn: 0,
  timeLeft: 45,
  isActive: false,
};

// ─── Actions ─────────────────────────────────────────────────────────────────

type Action =
  | { type: "INIT"; payload: Partial<State> }
  | { type: "PROMPTS_LOADED"; prompts: Prompt[] }
  | { type: "IM_READY"; prompt: Prompt }
  | { type: "PRE_SKIP"; prompt: Prompt }
  | { type: "START_ACTING" }
  | { type: "GOT_IT"; usedId: string; nextPrompt: Prompt }
  | { type: "TIMER_SKIP"; nextPrompt: Prompt }
  | { type: "TICK" }
  | { type: "TIMER_EXPIRED" }
  | { type: "SUMMARY_CONTINUE" }
  | { type: "START_SUDDEN_DEATH" }
  | { type: "PLAY_AGAIN" }
  | { type: "HIDE_SHUFFLE" }
  | { type: "POOL_RESET"; newUsedIds: string[] };

// ─── Reducer ─────────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {

    case "INIT":
      return { ...state, ...action.payload };

    case "PROMPTS_LOADED":
      return { ...state, promptsPool: action.prompts };

    case "IM_READY":
      return { ...state, screen: "REVEAL", activePrompt: action.prompt };

    case "PRE_SKIP":
      return { ...state, activePrompt: action.prompt };

    case "START_ACTING":
      return {
        ...state,
        screen: "TIMER",
        timeLeft: state.timerLimit,
        isActive: true,
        wordsThisTurn: 0,
        skipsThisTurn: 0,
      };

    case "GOT_IT": {
      const nextUsedIds = [...state.usedPromptIds, action.usedId];
      return {
        ...state,
        wordsThisTurn: state.wordsThisTurn + 1,
        usedPromptIds: nextUsedIds,
        activePrompt: action.nextPrompt,
      };
    }

    case "TIMER_SKIP":
      return {
        ...state,
        skipsThisTurn: state.skipsThisTurn + 1,
        activePrompt: action.nextPrompt,
      };

    case "TICK":
      return { ...state, timeLeft: state.timeLeft - 1 };

    case "TIMER_EXPIRED":
      return { ...state, isActive: false, screen: "SUMMARY" };

    case "POOL_RESET":
      return { ...state, usedPromptIds: action.newUsedIds, shuffleNotification: true };

    case "HIDE_SHUFFLE":
      return { ...state, shuffleNotification: false };

    case "SUMMARY_CONTINUE": {
      const active = state.turnOrder[state.currentTurnIndex];
      if (!active) return state;

      // Compute new scores
      const scoreKey = state.gameMode === "FREE_FOR_ALL" ? active.name : (active.team ?? "A");
      const newScores = { ...state.scores };
      newScores[scoreKey] = (newScores[scoreKey] ?? 0) + state.wordsThisTurn;

      const isRoundEnd = state.currentTurnIndex === state.turnOrder.length - 1;

      // Check for End of Game (only at the end of a full round to ensure fair turns)
      if (isRoundEnd) {
        let gameFinished = false;
        if (state.winCondition === "POINTS_15" || state.winCondition === "POINTS_25") {
          const limit = state.winCondition === "POINTS_15" ? 15 : 25;
          const maxScore = Math.max(...Object.values(newScores));
          if (maxScore >= limit) gameFinished = true;
        } else if (state.winCondition === "ROUNDS_5" && state.currentRound >= 5) {
          gameFinished = true;
        }

        if (gameFinished) {
          if (state.gameMode === "TEAMS" && newScores["A"] === newScores["B"]) {
            return { ...state, scores: newScores, screen: "SUDDEN_DEATH", suddenDeathTurnsLeft: 2, wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
          }
          const maxScore = Math.max(...Object.values(newScores));
          const tied = Object.keys(newScores).filter(k => newScores[k] === maxScore).length > 1;
          if (tied) {
            // Give everyone one more turn
            return { ...state, scores: newScores, screen: "SUDDEN_DEATH", suddenDeathTurnsLeft: state.turnOrder.length, wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
          }
          return { ...state, scores: newScores, screen: "SCOREBOARD", wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
        }
      }

      // Sudden death progression
      if (state.suddenDeathTurnsLeft > 0) {
        const nextSD = state.suddenDeathTurnsLeft - 1;
        if (nextSD === 0) {
          if (state.gameMode === "TEAMS" && newScores["A"] === newScores["B"]) {
            return { ...state, scores: newScores, screen: "SUDDEN_DEATH", suddenDeathTurnsLeft: 2, wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
          }
          return { ...state, scores: newScores, screen: "SCOREBOARD", suddenDeathTurnsLeft: 0, wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
        }
        const nextIndex = isRoundEnd ? 0 : state.currentTurnIndex + 1;
        const nextRound = isRoundEnd ? state.currentRound + 1 : state.currentRound;
        return { ...state, scores: newScores, screen: "HANDOFF", suddenDeathTurnsLeft: nextSD, currentTurnIndex: nextIndex, currentRound: nextRound, wordsThisTurn: 0, skipsThisTurn: 0, activePrompt: null };
      }

      // Normal turn advance
      const nextIndex = isRoundEnd ? 0 : state.currentTurnIndex + 1;
      const nextRound = isRoundEnd ? state.currentRound + 1 : state.currentRound;
      return {
        ...state,
        scores: newScores,
        screen: "HANDOFF",
        currentTurnIndex: nextIndex,
        currentRound: nextRound,
        wordsThisTurn: 0,
        skipsThisTurn: 0,
        activePrompt: null,
      };
    }

    case "START_SUDDEN_DEATH":
      return { ...state, screen: "HANDOFF" };

    case "PLAY_AGAIN": {
      const resetScores: ScoreTracker = {};
      if (state.gameMode === "FREE_FOR_ALL") {
        state.turnOrder.forEach(o => { resetScores[o.name] = 0; });
      } else {
        resetScores["A"] = 0;
        resetScores["B"] = 0;
      }
      return {
        ...state,
        scores: resetScores,
        usedPromptIds: [],
        currentTurnIndex: 0,
        currentRound: 1,
        suddenDeathTurnsLeft: 0,
        wordsThisTurn: 0,
        skipsThisTurn: 0,
        activePrompt: null,
        timeLeft: state.timerLimit,
        isActive: false,
        screen: "HANDOFF",
      };
    }

    default:
      return state;
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function CharadesPlay() {
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, initialState);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Ref for the prompts pool so prompt-pull logic always sees latest without stale closures
  const promptsPoolRef = useRef<Prompt[]>([]);
  const usedPromptIdsRef = useRef<string[]>([]);
  const categoriesRef = useRef<string[]>([]);

  // Keep refs in sync with state (runs after every render, synchronously before paint)
  promptsPoolRef.current = state.promptsPool;
  usedPromptIdsRef.current = state.usedPromptIds;
  categoriesRef.current = state.categories;

  // ── Init from localStorage ──────────────────────────────────────────────────
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    const gameMode = (localStorage.getItem("charades_mode") as GameMode) || "FREE_FOR_ALL";
    const categories = JSON.parse(localStorage.getItem("charades_categories") || "[]");
    const timerLimit = Number(localStorage.getItem("charades_timer") || "45");
    const winCondition = (localStorage.getItem("charades_win_condition") as WinCondition) || "POINTS_15";

    if (!storedPlayers || JSON.parse(storedPlayers).length < 3) {
      router.push("/charades/setup");
      return;
    }

    const playerNames: string[] = JSON.parse(storedPlayers);
    let turnOrder: TurnOrder[];
    let scores: ScoreTracker;

    if (gameMode === "FREE_FOR_ALL") {
      turnOrder = playerNames.map(name => ({ name }));
      scores = Object.fromEntries(playerNames.map(n => [n, 0]));
    } else {
      const teamA: string[] = JSON.parse(localStorage.getItem("charades_team_a") || "[]");
      const teamB: string[] = JSON.parse(localStorage.getItem("charades_team_b") || "[]");
      turnOrder = [];
      const maxLen = Math.max(teamA.length, teamB.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < teamA.length) turnOrder.push({ name: teamA[i], team: "A" });
        if (i < teamB.length) turnOrder.push({ name: teamB[i], team: "B" });
      }
      scores = { A: 0, B: 0 };
    }

    dispatch({
      type: "INIT",
      payload: { gameMode, categories, timerLimit, winCondition, turnOrder, scores, timeLeft: timerLimit },
    });

    // Fetch prompts
    (async () => {
      try {
        const res = await fetch("/api/prompts?gameType=CHARADES");
        if (res.ok) {
          const prompts = await res.json();
          dispatch({ type: "PROMPTS_LOADED", prompts });
        }
      } catch (e) {
        console.error("Failed to load prompts", e);
      }
    })();
  }, [router]);

  // ── Page Visibility pause ───────────────────────────────────────────────────
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (timerRef.current) clearTimeout(timerRef.current);
      }
      // We don't auto-resume; user must re-tap if they tabbed away
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  // ── Timer loop ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (state.isActive && state.timeLeft > 0) {
      timerRef.current = setTimeout(() => dispatch({ type: "TICK" }), 1000);
    } else if (state.isActive && state.timeLeft === 0) {
      dispatch({ type: "TIMER_EXPIRED" });
    }

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [state.isActive, state.timeLeft]);

  // ── Confetti on win ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (state.screen === "SCOREBOARD") {
      (async () => {
        try {
          const confetti = (await import("canvas-confetti")).default;
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.55 } });
        } catch (_) {}
      })();
    }
  }, [state.screen]);

  // ── Shuffle notification auto-hide ──────────────────────────────────────────
  useEffect(() => {
    if (state.shuffleNotification) {
      const t = setTimeout(() => dispatch({ type: "HIDE_SHUFFLE" }), 2500);
      return () => clearTimeout(t);
    }
  }, [state.shuffleNotification]);

  // ── Prompt picker (always reads latest via refs) ────────────────────────────
  const pullPrompt = useCallback((excludeId?: string): Prompt => {
    const pool = promptsPoolRef.current;
    const usedIds = usedPromptIdsRef.current;
    const cats = categoriesRef.current;

    const filtered = pool.filter(p => cats.includes(p.category));
    if (filtered.length === 0) return { id: "fallback", category: "OBJECTS", text: "A bicycle" };

    let unused = filtered.filter(p => !usedIds.includes(p.id) && p.id !== excludeId);

    if (unused.length === 0) {
      // Pool exhausted — reset
      const newUsedIds = excludeId ? [excludeId] : [];
      usedPromptIdsRef.current = newUsedIds;
      dispatch({ type: "POOL_RESET", newUsedIds });
      unused = filtered.filter(p => p.id !== excludeId);
    }

    return unused[Math.floor(Math.random() * unused.length)] ?? filtered[0];
  }, []);

  // ── Event Handlers ──────────────────────────────────────────────────────────

  const handleImReady = () => {
    const prompt = pullPrompt();
    dispatch({ type: "IM_READY", prompt });
  };

  const handlePreSkip = () => {
    const prompt = pullPrompt(state.activePrompt?.id);
    dispatch({ type: "PRE_SKIP", prompt });
  };

  const handleStartActing = () => {
    dispatch({ type: "START_ACTING" });
  };

  const handleGotIt = () => {
    if (!state.activePrompt) return;
    const usedId = state.activePrompt.id;
    // Update ref immediately so next pull excludes this ID
    usedPromptIdsRef.current = [...usedPromptIdsRef.current, usedId];
    const nextPrompt = pullPrompt(usedId);
    dispatch({ type: "GOT_IT", usedId, nextPrompt });
  };

  const handleTimerSkip = () => {
    if (!state.activePrompt || state.skipsThisTurn >= 3) return;
    const nextPrompt = pullPrompt(state.activePrompt.id);
    dispatch({ type: "TIMER_SKIP", nextPrompt });
  };

  const handleSummaryContinue = () => {
    dispatch({ type: "SUMMARY_CONTINUE" });
  };

  const handleStartSuddenDeath = () => {
    dispatch({ type: "START_SUDDEN_DEATH" });
  };

  const handlePlayAgain = () => {
    dispatch({ type: "PLAY_AGAIN" });
  };

  // ── Derived values ──────────────────────────────────────────────────────────
  const activePlayer = state.turnOrder[state.currentTurnIndex];
  const isTeamMode = state.gameMode === "TEAMS";
  const timerPercent = state.timerLimit > 0 ? (state.timeLeft / state.timerLimit) * 100 : 0;
  const timerColor = state.timeLeft > state.timerLimit * 0.5 ? "#22c55e"
    : state.timeLeft > state.timerLimit * 0.25 ? "#f59e0b" : "#ef4444";

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col min-h-screen bg-[#FAF9F6]">

      {/* Header */}
      <header className="bg-neo-blue border-b-4 border-black p-4 shadow-neo flex justify-between items-center z-10">
        <Link
          href="/charades/setup"
          onClick={e => {
            if (!window.confirm("Quit game? Scores will be lost!")) e.preventDefault();
            else if (timerRef.current) clearTimeout(timerRef.current);
          }}
          className="bg-white text-black font-black p-2 border-4 border-black rounded-xl shadow-neo neo-btn-press flex items-center gap-1 uppercase text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" /> Exit
        </Link>

        <div className="bg-white text-black font-black text-lg border-4 border-black px-4 py-1.5 rounded-xl shadow-neo rotate-[-1deg] uppercase">
          {state.screen === "HANDOFF" && "HANDOFF"}
          {state.screen === "REVEAL" && "REVEAL WORD"}
          {state.screen === "TIMER" && "ACT NOW!"}
          {state.screen === "SUMMARY" && "TIME'S UP"}
          {state.screen === "SCOREBOARD" && "FINAL STANDINGS"}
          {state.screen === "SUDDEN_DEATH" && "SUDDEN DEATH!"}
        </div>

        <div className="bg-black text-white text-[10px] font-black px-3 py-1.5 rounded-xl border-2 border-white text-center leading-snug">
          <span className="block text-neo-yellow">RND {state.currentRound}</span>
          <span className="block text-gray-300">{state.currentTurnIndex + 1}/{state.turnOrder.length}</span>
        </div>
      </header>

      {/* Shuffle banner */}
      {state.shuffleNotification && (
        <div className="bg-neo-purple border-b-4 border-black text-white py-2 px-4 text-center font-black uppercase text-xs flex items-center justify-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Word pool recycled!
        </div>
      )}

      <main className="flex-grow flex items-center justify-center p-4 md:p-8">

        {/* ── 1. HANDOFF ───────────────────────────────────────────────────── */}
        {state.screen === "HANDOFF" && activePlayer && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center">
            <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-2">Pass the Phone to:</span>

            {isTeamMode && (
              <span className={`text-white text-xs font-black px-3 py-1 rounded-md uppercase border-2 border-black inline-block mb-3 ${activePlayer.team === "A" ? "bg-neo-blue" : "bg-neo-red"}`}>
                Team {activePlayer.team === "A" ? "Blue (A)" : "Red (B)"}
              </span>
            )}

            <h2 className="text-4xl font-black uppercase tracking-wide text-black mb-4">{activePlayer.name}</h2>

            <div className="bg-neo-orange/20 border-4 border-black rounded-xl p-4 mb-5 flex items-center gap-3 text-left">
              <AlertTriangle className="w-8 h-8 text-neo-orange shrink-0 stroke-[2.5]" />
              <p className="text-sm font-bold text-black leading-tight uppercase">Everyone else — look away! No peeking!</p>
            </div>

            {/* Scores */}
            <div className="bg-gray-50 border-2 border-black rounded-xl p-3 mb-5 text-left">
              <p className="text-[10px] font-black uppercase text-gray-400 mb-2 tracking-widest">Current Scores</p>
              {isTeamMode
                ? ["A", "B"].map(k => (
                    <div key={k} className="flex justify-between items-center text-sm py-0.5">
                      <span className={`font-black ${k === "A" ? "text-neo-blue" : "text-neo-red"}`}>Team {k === "A" ? "Blue" : "Red"}</span>
                      <span className="font-extrabold">{state.scores[k] ?? 0} pts</span>
                    </div>
                  ))
                : Object.entries(state.scores).sort((a, b) => b[1] - a[1]).map(([name, pts]) => (
                    <div key={name} className="flex justify-between items-center text-sm py-0.5">
                      <span className={`font-bold ${name === activePlayer.name ? "text-neo-blue" : "text-black"}`}>
                        {name === activePlayer.name ? `▶ ${name}` : name}
                      </span>
                      <span className="font-extrabold">{pts} pts</span>
                    </div>
                  ))
              }
            </div>

            <button
              onClick={handleImReady}
              className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-2xl py-5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
            >
              I&apos;m Ready 🎭
            </button>
          </div>
        )}

        {/* ── 2. REVEAL ────────────────────────────────────────────────────── */}
        {state.screen === "REVEAL" && state.activePrompt && (
          <div className="max-w-md w-full flex flex-col gap-5">
            <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg text-center">
              <div className="p-4 border-b-4 border-black bg-neo-yellow flex justify-between items-center font-black text-sm uppercase">
                <span>🎭 Your Word</span>
                <span className="bg-black text-white text-[10px] px-2 py-0.5 border-2 border-white rounded">{state.activePrompt.category}</span>
              </div>
              <div className="p-8 min-h-[220px] flex flex-col justify-center">
                <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-3">Act This Out:</span>
                <h3 className="text-3xl md:text-4xl font-black text-black leading-tight">{state.activePrompt.text}</h3>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={handleStartActing}
                className="bg-neo-green hover:bg-[#00E676] text-black font-black text-lg py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase flex items-center justify-center gap-2 cursor-pointer">
                <Play className="w-5 h-5 stroke-[3]" /> Start Timer
              </button>
              <button onClick={handlePreSkip}
                className="bg-white hover:bg-gray-100 text-black border-4 border-black rounded-xl py-4 font-black text-lg shadow-neo-sm uppercase flex items-center justify-center gap-2 cursor-pointer">
                <SkipForward className="w-5 h-5 stroke-[2.5]" /> New Word
              </button>
            </div>
            <p className="text-center text-gray-400 text-xs font-bold uppercase">Free swap before timer — no penalty!</p>
          </div>
        )}

        {/* ── 3. TIMER ─────────────────────────────────────────────────────── */}
        {state.screen === "TIMER" && state.activePrompt && (
          <div className="max-w-md w-full flex flex-col gap-5">
            <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg">
              {/* Progress bar */}
              <div className="relative h-3 bg-gray-200 border-b-2 border-black overflow-hidden">
                <div className="absolute left-0 top-0 h-full transition-all duration-1000"
                  style={{ width: `${timerPercent}%`, backgroundColor: timerColor }} />
              </div>
              {/* Timer header */}
              <div className="bg-black text-white p-4 flex justify-between items-center border-b-4 border-black">
                <div className="flex items-center gap-1.5 font-black">
                  <Timer className="w-4 h-4 text-neo-yellow" />
                  <span style={{ color: timerColor }} className="text-2xl font-black tabular-nums">{state.timeLeft}s</span>
                </div>
                <span className="bg-neo-orange text-black text-[10px] font-black px-2 py-0.5 border-2 border-black rounded uppercase">{state.activePrompt.category}</span>
              </div>
              {/* Word */}
              <div className="p-8 text-center min-h-[200px] flex flex-col justify-center">
                <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-3">Act this out — no words!</span>
                <h3 className="text-3xl md:text-4xl font-black text-black leading-tight">{state.activePrompt.text}</h3>
              </div>
              {/* Stats */}
              <div className="bg-gray-50 border-t-2 border-black p-3.5 flex justify-between text-xs font-black uppercase text-gray-500">
                <span>Got: <span className="text-neo-blue text-sm font-extrabold">{state.wordsThisTurn}</span></span>
                <span>Skips: <span className={state.skipsThisTurn >= 3 ? "text-neo-red text-sm font-extrabold" : "text-sm font-extrabold"}>{state.skipsThisTurn}/3</span></span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={handleGotIt}
                className="bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase flex items-center justify-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-6 h-6 stroke-[3]" /> Got It!
              </button>
              <button disabled={state.skipsThisTurn >= 3} onClick={handleTimerSkip}
                className={`py-5 border-4 rounded-xl font-black text-xl uppercase flex items-center justify-center gap-1.5 ${
                  state.skipsThisTurn >= 3
                    ? "bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed"
                    : "bg-neo-red text-white border-black shadow-neo neo-btn-press hover:bg-red-600 cursor-pointer"
                }`}>
                <SkipForward className="w-6 h-6 stroke-[2.5]" /> Skip
              </button>
            </div>
            <p className="text-center text-gray-400 text-[11px] font-bold uppercase">Max 3 skips • Skipped words may return</p>
          </div>
        )}

        {/* ── 4. SUMMARY ───────────────────────────────────────────────────── */}
        {state.screen === "SUMMARY" && activePlayer && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-sm w-full shadow-neo-lg text-center">
            <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-2">⏰ Time&apos;s Up!</span>
            <h2 className="text-2xl font-black uppercase tracking-wide leading-tight mb-1">
              {isTeamMode
                ? <span>Team <span className={activePlayer.team === "A" ? "text-neo-blue underline" : "text-neo-red underline"}>{activePlayer.team === "A" ? "Blue" : "Red"}</span></span>
                : <span className="text-neo-blue">{activePlayer.name}</span>}
            </h2>
            <div className="bg-neo-yellow/30 border-4 border-black rounded-xl p-6 mb-5 my-4">
              <p className="text-gray-500 font-bold text-xs uppercase mb-1">Words guessed</p>
              <p className="text-6xl font-black text-black">{state.wordsThisTurn}</p>
              {state.skipsThisTurn > 0 && (
                <p className="text-xs font-bold text-gray-400 uppercase mt-1">{state.skipsThisTurn} skip{state.skipsThisTurn > 1 ? "s" : ""} used</p>
              )}
            </div>
            <button onClick={handleSummaryContinue}
              className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer">
              Continue →
            </button>
          </div>
        )}

        {/* ── 5. SUDDEN DEATH ──────────────────────────────────────────────── */}
        {state.screen === "SUDDEN_DEATH" && (
          <div className="bg-neo-red border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-white text-center relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-black border-4 border-black font-black text-sm px-6 py-1.5 rounded-full uppercase shadow-neo">
              Tie Breaker!
            </div>
            <div className="py-6">
              <AlertTriangle className="w-16 h-16 text-white stroke-[2.5] mx-auto mb-4 animate-bounce" />
              <h2 className="text-4xl font-black uppercase tracking-tight mb-2">Sudden Death</h2>
              <p className="font-extrabold text-sm uppercase text-red-100 max-w-xs mx-auto leading-relaxed">
                Scores are tied! Each side gets one more turn — highest score wins!
              </p>
            </div>
            <button onClick={handleStartSuddenDeath}
              className="w-full bg-white hover:bg-gray-100 text-black font-black text-lg py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer">
              Start Sudden Death 🔥
            </button>
          </div>
        )}

        {/* ── 6. SCOREBOARD ────────────────────────────────────────────────── */}
        {state.screen === "SCOREBOARD" && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-neo-green text-black border-4 border-black font-black text-sm px-6 py-1.5 rounded-full uppercase shadow-neo">
              Game Finished!
            </div>
            <div className="py-6 flex flex-col items-center">
              <Trophy className="w-16 h-16 text-neo-yellow fill-neo-yellow stroke-black stroke-[2] mb-4 animate-bounce" />
              <h2 className="text-4xl font-black uppercase tracking-tight mb-1">Kazi Safi! 🎉</h2>
              <p className="text-gray-500 font-bold text-xs uppercase tracking-widest mb-6">Final Standings</p>

              <div className="w-full flex flex-col gap-3.5 mb-8 text-left max-h-60 overflow-y-auto">
                {isTeamMode
                  ? [["A", "Team Blue"], ["B", "Team Red"]].map(([key, label], idx) => {
                      const score = state.scores[key] ?? 0;
                      const winner = (key === "A" && state.scores["A"] > state.scores["B"]) || (key === "B" && state.scores["B"] > state.scores["A"]);
                      return (
                        <div key={key} className={`border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo ${winner ? "bg-neo-yellow/20 border-neo-yellow" : "bg-white"}`}>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-gray-400">#{idx + 1}</span>
                            <span className="font-extrabold text-lg">{label}</span>
                            {winner && <span className="bg-neo-yellow text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">Champions 🏆</span>}
                          </div>
                          <span className="font-black text-neo-blue text-sm">{score} pts</span>
                        </div>
                      );
                    })
                  : Object.entries(state.scores).sort((a, b) => b[1] - a[1]).map(([name, score], idx) => {
                      const maxVal = Math.max(...Object.values(state.scores));
                      const isTop = score === maxVal && score > 0;
                      return (
                        <div key={name} className={`border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo ${isTop ? "bg-neo-yellow/20 border-neo-yellow" : "bg-white"}`}>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-gray-400">#{idx + 1}</span>
                            <span className="font-extrabold text-lg">{name}</span>
                            {isTop && <span className="bg-neo-yellow text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">Winner 🏆</span>}
                          </div>
                          <span className="font-black text-neo-blue text-sm">{score} pts</span>
                        </div>
                      );
                    })
                }
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <button onClick={handlePlayAgain}
                className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer">
                Play Again (Same Settings)
              </button>
              <Link href="/"
                className="w-full bg-white hover:bg-gray-100 text-black text-center font-black text-sm py-3 border-4 border-black rounded-xl shadow-neo-sm uppercase cursor-pointer block">
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
