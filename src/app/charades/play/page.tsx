"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trophy, ArrowLeft, RefreshCw, X, Play, SkipForward, CheckCircle2, AlertTriangle, Timer } from "lucide-react";

interface Prompt {
  id: string;
  category: "MOVIES" | "SHENG" | "ANIMALS" | "ACTIONS" | "OBJECTS" | "IDIOMS" | "OCCUPATIONS";
  text: string;
}

interface TurnOrder {
  name: string;
  team?: "A" | "B";
}

interface ScoreTracker {
  [key: string]: number; // Maps player name or team ("A" / "B") to score
}

export default function CharadesPlay() {
  const router = useRouter();

  // --- CONFIG STATE ---
  const [gameMode, setGameMode] = useState<"FREE_FOR_ALL" | "TEAMS">("FREE_FOR_ALL");
  const [categories, setCategories] = useState<string[]>([]);
  const [timerLimit, setTimerLimit] = useState<number>(45);
  const [winCondition, setWinCondition] = useState<"POINTS_15" | "POINTS_25" | "ROUNDS_5">("POINTS_15");
  
  // --- SESSION STATE ---
  const [promptsPool, setPromptsPool] = useState<Prompt[]>([]);
  const [usedPromptIds, setUsedPromptIds] = useState<string[]>([]);
  
  const [turnOrder, setTurnOrder] = useState<TurnOrder[]>([]);
  const [currentTurnIndex, setCurrentTurnIndex] = useState<number>(0);
  const [scores, setScores] = useState<ScoreTracker>({});
  const [currentRound, setCurrentRound] = useState<number>(1);
  
  // --- TURN STATE ---
  const [currentScreen, setCurrentScreen] = useState<"HANDOFF" | "REVEAL" | "TIMER" | "SUMMARY" | "SCOREBOARD" | "SUDDEN_DEATH">("HANDOFF");
  const [activePrompt, setActivePrompt] = useState<Prompt | null>(null);
  const [skipsThisTurn, setSkipsThisTurn] = useState<number>(0);
  const [wordsThisTurn, setWordsThisTurn] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(45);
  const [isActive, setIsActive] = useState<boolean>(false);
  
  // Sudden Death tracking
  const [suddenDeathTurnsLeft, setSuddenDeathTurnsLeft] = useState<number>(0);

  // Sound ref (visual/haptic tick alerts)
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load setup variables from localStorage on mount
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    const mode = localStorage.getItem("charades_mode") as "FREE_FOR_ALL" | "TEAMS" || "FREE_FOR_ALL";
    const cats = JSON.parse(localStorage.getItem("charades_categories") || "[]");
    const timerVal = Number(localStorage.getItem("charades_timer") || "45");
    const winCond = localStorage.getItem("charades_win_condition") as any || "POINTS_15";

    setGameMode(mode);
    setCategories(cats);
    setTimerLimit(timerVal);
    setTimeLeft(timerVal);
    setWinCondition(winCond);

    if (!storedPlayers || JSON.parse(storedPlayers).length < 3) {
      router.push("/charades/setup");
      return;
    }

    const playerNames: string[] = JSON.parse(storedPlayers);

    // Build Turn Order and initial Scores
    if (mode === "FREE_FOR_ALL") {
      const order = playerNames.map((name) => ({ name }));
      setTurnOrder(order);
      const initialScores: ScoreTracker = {};
      playerNames.forEach((n) => (initialScores[n] = 0));
      setScores(initialScores);
    } else {
      const teamA: string[] = JSON.parse(localStorage.getItem("charades_team_a") || "[]");
      const teamB: string[] = JSON.parse(localStorage.getItem("charades_team_b") || "[]");
      
      const order: TurnOrder[] = [];
      const maxLen = Math.max(teamA.length, teamB.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < teamA.length) order.push({ name: teamA[i], team: "A" });
        if (i < teamB.length) order.push({ name: teamB[i], team: "B" });
      }
      setTurnOrder(order);

      const initialScores: ScoreTracker = { A: 0, B: 0 };
      setScores(initialScores);
    }

    // Fetch database prompts for Charades
    const fetchPrompts = async () => {
      try {
        const res = await fetch("/api/prompts?gameType=CHARADES");
        if (res.ok) {
          const data = await res.json();
          setPromptsPool(data);
        }
      } catch (e) {
        console.error("Failed to load Charades prompts", e);
      }
    };
    fetchPrompts();
  }, [router]);

  // Page Visibility API handler
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsActive(false);
      } else if (currentScreen === "TIMER") {
        setIsActive(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [currentScreen]);

  // Countdown timer loop
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      // Move to summary, do NOT mark unresolved word as used
      setCurrentScreen("SUMMARY");
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isActive, timeLeft]);

  // Pull a random unused prompt matching categories
  const pullRandomPrompt = (excludeId?: string): Prompt => {
    const filtered = promptsPool.filter((p) => categories.includes(p.category));

    if (filtered.length === 0) {
      return { id: "fallback", category: "ACTIONS", text: "Eating Ugali with your hands" };
    }

    // Filter out used IDs (optionally excluding the currently displayed one if we're reshuffling)
    let unused = filtered.filter((p) => !usedPromptIds.includes(p.id) && p.id !== excludeId);

    // Reshuffle pool if exhausted
    if (unused.length === 0) {
      setShuffleNotification(true);
      setUsedPromptIds(excludeId ? [excludeId] : []);
      unused = filtered.filter((p) => p.id !== excludeId);
      setTimeout(() => setShuffleNotification(false), 2500);
    }

    return unused[Math.floor(Math.random() * unused.length)] || filtered[0];
  };

  const [shuffleNotification, setShuffleNotification] = useState(false);

  // Transition: Handoff -> Reveal
  const handleImReady = () => {
    const prompt = pullRandomPrompt();
    setActivePrompt(prompt);
    setCurrentScreen("REVEAL");
  };

  // Pre-timer Skip (No penalty)
  const handlePreTimerSkip = () => {
    if (!activePrompt) return;
    const prompt = pullRandomPrompt(activePrompt.id);
    setActivePrompt(prompt);
  };

  // Transition: Reveal -> Start Countdown
  const handleStartActing = () => {
    setTimeLeft(timerLimit);
    setIsActive(true);
    setCurrentScreen("TIMER");
  };

  // Timer screen: Got It!
  const handleGotIt = () => {
    if (!activePrompt) return;
    setWordsThisTurn((prev) => prev + 1);
    setUsedPromptIds((prev) => [...prev, activePrompt.id]);
    
    const nextPrompt = pullRandomPrompt(activePrompt.id);
    setActivePrompt(nextPrompt);
  };

  // Timer screen: Skip (penalty/max 3 limit check)
  const handleTimerSkip = () => {
    if (!activePrompt || skipsThisTurn >= 3) return;
    setSkipsThisTurn((prev) => prev + 1);
    setUsedPromptIds((prev) => [...prev, activePrompt.id]);

    const nextPrompt = pullRandomPrompt(activePrompt.id);
    setActivePrompt(nextPrompt);
  };

  // Summary Continue: Commit Turn Scores and check win triggers
  const handleSummaryContinue = () => {
    const active = turnOrder[currentTurnIndex];
    if (!active) return;

    const newScores = { ...scores };
    const scoreKey = gameMode === "FREE_FOR_ALL" ? active.name : (active.team || "A");
    newScores[scoreKey] = (newScores[scoreKey] || 0) + wordsThisTurn;
    setScores(newScores);

    // Reset Turn parameters
    setSkipsThisTurn(0);
    setWordsThisTurn(0);
    setActivePrompt(null);

    // WIN CONDITION VALIDATIONS
    if (winCondition === "POINTS_15" || winCondition === "POINTS_25") {
      const limit = winCondition === "POINTS_15" ? 15 : 25;
      if (newScores[scoreKey] >= limit) {
        triggerConfetti();
        setCurrentScreen("SCOREBOARD");
        return;
      }
    }

    // Calculate round iteration progress
    const isRoundEnd = currentTurnIndex === turnOrder.length - 1;

    if (winCondition === "ROUNDS_5" && isRoundEnd && currentRound === 5) {
      // 5 rounds completed. Check for ties
      if (gameMode === "TEAMS") {
        if (newScores["A"] === newScores["B"]) {
          // Tied! Launch Sudden Death
          setSuddenDeathTurnsLeft(2); // One turn each (A then B)
          setCurrentScreen("SUDDEN_DEATH");
          return;
        }
      } else {
        // Find maximum score
        const maxScore = Math.max(...Object.values(newScores));
        const winners = Object.keys(newScores).filter((k) => newScores[k] === maxScore);
        if (winners.length > 1) {
          // Tied in Free-for-all! Sudden death for tied players
          setCurrentScreen("SUDDEN_DEATH");
          return;
        }
      }
      triggerConfetti();
      setCurrentScreen("SCOREBOARD");
      return;
    }

    // Sudden death progression checks
    if (suddenDeathTurnsLeft > 0) {
      const nextTurns = suddenDeathTurnsLeft - 1;
      setSuddenDeathTurnsLeft(nextTurns);
      if (nextTurns === 0) {
        // Both had sudden death turns. Check if tie is broken
        if (newScores["A"] !== newScores["B"]) {
          triggerConfetti();
          setCurrentScreen("SCOREBOARD");
          return;
        } else {
          // Still tied! Grant another round of Sudden Death
          setSuddenDeathTurnsLeft(2);
          setCurrentScreen("SUDDEN_DEATH");
          return;
        }
      }
    }

    // Advance Turn Pointer
    if (isRoundEnd) {
      setCurrentRound((prev) => prev + 1);
      setCurrentTurnIndex(0);
    } else {
      setCurrentTurnIndex((prev) => prev + 1);
    }
    setCurrentScreen("HANDOFF");
  };

  const handleStartSuddenDeath = () => {
    // Reset round index indicator and launch play handoff
    setCurrentScreen("HANDOFF");
  };

  // Play Again: Keep same players, reset scores
  const handlePlayAgain = () => {
    const resetScores: ScoreTracker = {};
    if (gameMode === "FREE_FOR_ALL") {
      turnOrder.forEach((o) => (resetScores[o.name] = 0));
    } else {
      resetScores["A"] = 0;
      resetScores["B"] = 0;
    }
    setScores(resetScores);
    setUsedPromptIds([]);
    setCurrentTurnIndex(0);
    setCurrentRound(1);
    setSuddenDeathTurnsLeft(0);
    setCurrentScreen("HANDOFF");
  };

  const triggerConfetti = async () => {
    try {
      const confetti = (await import("canvas-confetti")).default;
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.55 },
      });
    } catch (e) {
      console.error(e);
    }
  };

  const activePlayer = turnOrder[currentTurnIndex];
  const isTeamMode = gameMode === "TEAMS";

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF9F6] relative">
      {/* Top Header */}
      <header className="bg-neo-blue border-b-4 border-black p-4 md:p-5 shadow-neo flex justify-between items-center z-10">
        <Link 
          href="/charades/setup"
          onClick={(e) => {
            if (!window.confirm("Quit game? Current score tallies will be lost!")) {
              e.preventDefault();
            }
          }}
          className="bg-white text-black font-black p-2 border-4 border-black rounded-xl shadow-neo neo-btn-press flex items-center gap-1 uppercase tracking-wider text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          Exit
        </Link>
        
        <div className="bg-white text-black font-black text-lg md:text-xl border-4 border-black px-4 py-1.5 rounded-xl shadow-neo rotate-[-1deg] uppercase tracking-wide">
          {currentScreen === "HANDOFF" && "HANDOFF"}
          {currentScreen === "REVEAL" && "REVEAL WORD"}
          {currentScreen === "TIMER" && "ACT NOW!"}
          {currentScreen === "SUMMARY" && "ROUND RECAP"}
          {currentScreen === "SCOREBOARD" && "FINAL STANDINGS"}
          {currentScreen === "SUDDEN_DEATH" && "SUDDEN DEATH!"}
        </div>

        <div className="w-16"></div>
      </header>

      {/* Reshuffle notice banner */}
      {shuffleNotification && (
        <div className="bg-neo-purple border-b-4 border-black text-white py-2 px-4 text-center font-black uppercase text-xs z-20 flex items-center justify-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Words pool exhausted! Recycling used card prompts...
        </div>
      )}

      {/* CONTENT DISPATCHER */}
      <main className="flex-grow flex items-center justify-center p-4 md:p-8">

        {/* --- 1. TURN HANDOFF SCREEN --- */}
        {currentScreen === "HANDOFF" && activePlayer && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-2">
              Pass the Phone to:
            </span>
            
            {/* Team Mode visual identifiers */}
            {isTeamMode && activePlayer.team === "A" && (
              <span className="bg-neo-blue text-white text-xs font-black px-3 py-1 rounded-md uppercase border-2 border-black inline-block mb-3">
                Team Blue (A)
              </span>
            )}
            {isTeamMode && activePlayer.team === "B" && (
              <span className="bg-neo-red text-white text-xs font-black px-3 py-1 rounded-md uppercase border-2 border-black inline-block mb-3">
                Team Red (B)
              </span>
            )}

            <h2 className="text-4xl font-black uppercase tracking-wide text-black mb-4">
              {activePlayer.name}
            </h2>

            <div className="bg-neo-orange/20 border-4 border-black rounded-xl p-4 mb-6 flex items-center gap-3 text-left">
              <AlertTriangle className="w-8 h-8 text-neo-orange shrink-0 stroke-[2.5]" />
              <p className="text-sm font-bold text-black leading-tight uppercase">
                Everyone else — look away! No peeking!
              </p>
            </div>

            <button
              onClick={handleImReady}
              className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-2xl py-5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
            >
              I'm Ready 🎭
            </button>
          </div>
        )}

        {/* --- 2. WORD REVEAL SCREEN --- */}
        {currentScreen === "REVEAL" && activePlayer && activePrompt && (
          <div className="max-w-md w-full flex flex-col gap-5 relative">
            <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg text-center">
              <div className="p-4 border-b-4 border-black bg-neo-yellow text-black flex justify-between items-center font-black text-sm uppercase">
                <span>🎭 Pre-Timer Reveal</span>
                <span className="bg-black text-white text-[10px] px-2 py-0.5 border-2 border-white rounded">
                  {activePrompt.category}
                </span>
              </div>
              
              <div className="p-8 min-h-[220px] flex flex-col justify-center bg-white">
                <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-3">
                  Your Word to Act is:
                </span>
                <h3 className="text-3xl md:text-4xl font-black text-black">
                  {activePrompt.text}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleStartActing}
                className="bg-neo-green hover:bg-[#00E676] text-black font-black text-lg py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 stroke-[3]" />
                Start Timer
              </button>

              <button
                onClick={handlePreTimerSkip}
                className="bg-white hover:bg-gray-100 text-black border-4 border-black rounded-xl py-4 font-black text-lg shadow-neo-sm uppercase flex items-center justify-center gap-2 cursor-pointer"
              >
                <SkipForward className="w-5 h-5 stroke-[2.5]" />
                Skip Word
              </button>
            </div>
          </div>
        )}

        {/* --- 3. ACTING TIMER SCREEN --- */}
        {currentScreen === "TIMER" && activePlayer && activePrompt && (
          <div className="max-w-md w-full flex flex-col gap-5 relative">
            {/* Timer card block */}
            <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg">
              
              {/* Top status header */}
              <div className="bg-black text-white p-4 flex justify-between items-center border-b-4 border-black">
                <div className="flex items-center gap-1.5 text-neo-yellow font-black text-sm uppercase">
                  <Timer className="w-4 h-4" />
                  <span>Time Left: {timeLeft}s</span>
                </div>
                <span className="bg-neo-orange text-black text-[10px] font-black px-2 py-0.5 border-2 border-black rounded uppercase">
                  {activePrompt.category}
                </span>
              </div>

              {/* Word body */}
              <div className="p-8 md:p-10 text-center min-h-[220px] flex flex-col justify-center bg-white">
                <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-3">
                  Act out this word:
                </span>
                <h3 className="text-3xl md:text-4xl font-black text-black">
                  {activePrompt.text}
                </h3>
              </div>

              {/* Live Turn stats footer */}
              <div className="bg-gray-50 border-t-2 border-black p-3.5 text-center flex justify-between text-xs font-black uppercase text-gray-500">
                <span>Words this Turn: <span className="text-neo-blue text-sm font-extrabold">{wordsThisTurn}</span></span>
                <span>Skips used: <span className="text-neo-red text-sm font-extrabold">{skipsThisTurn}/3</span></span>
              </div>
            </div>

            {/* Turn Interaction */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleGotIt}
                className="bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4.5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-6 h-6 stroke-[3]" />
                Got It!
              </button>

              <button
                disabled={skipsThisTurn >= 3}
                onClick={handleTimerSkip}
                className={`py-4.5 border-4 rounded-xl font-black text-xl uppercase flex items-center justify-center gap-1.5 ${
                  skipsThisTurn >= 3
                    ? "bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed shadow-none"
                    : "bg-neo-red text-white border-black shadow-neo neo-btn-press hover:bg-red-600 cursor-pointer"
                }`}
              >
                <SkipForward className="w-6 h-6 stroke-[2.5]" />
                Skip
              </button>
            </div>
          </div>
        )}

        {/* --- 4. TURN SUMMARY SCREEN --- */}
        {currentScreen === "SUMMARY" && activePlayer && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-sm w-full shadow-neo-lg text-center relative">
            <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-2">
              Time Up!
            </span>
            
            <h2 className="text-2xl font-black uppercase tracking-wide leading-tight mb-4">
              {isTeamMode ? (
                <span>
                  Team <span className={activePlayer.team === "A" ? "text-neo-blue underline" : "text-neo-red underline"}>
                    {activePlayer.team === "A" ? "Blue" : "Red"}
                  </span>
                </span>
              ) : (
                <span className="text-neo-blue">{activePlayer.name}</span>
              )}
              {" "}got {wordsThisTurn} {wordsThisTurn === 1 ? "word" : "words"}!
            </h2>

            <p className="text-gray-500 font-bold text-sm mb-6 uppercase">
              Score is added to the total standings.
            </p>

            <button
              onClick={handleSummaryContinue}
              className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4.5 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}

        {/* --- 5. SUDDEN DEATH TIE BREAKER SCREEN --- */}
        {currentScreen === "SUDDEN_DEATH" && (
          <div className="bg-neo-red border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-white text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white text-black border-4 border-black font-black text-sm px-6 py-1.5 rounded-full uppercase shadow-neo">
              Tie Breaker!
            </div>
            
            <div className="py-6">
              <AlertTriangle className="w-16 h-16 text-white stroke-[2.5] mx-auto mb-4 animate-bounce" />
              <h2 className="text-4xl font-black uppercase tracking-tight mb-2">
                Sudden Death
              </h2>
              <p className="font-extrabold text-sm uppercase text-red-100 max-w-xs mx-auto leading-relaxed">
                The round ended with scores tied! Each side gets one more turn to break the deadlock.
              </p>
            </div>

            <button
              onClick={handleStartSuddenDeath}
              className="w-full bg-white hover:bg-gray-100 text-black font-black text-lg py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
            >
              Start Sudden Death Round
            </button>
          </div>
        )}

        {/* --- 6. FINAL SCOREBOARD SCREEN --- */}
        {currentScreen === "SCOREBOARD" && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-neo-green text-black border-4 border-black font-black text-sm px-6 py-1.5 rounded-full uppercase shadow-neo">
              Game Finished!
            </div>

            <div className="py-6 flex flex-col items-center">
              <Trophy className="w-16 h-16 text-neo-yellow fill-neo-yellow stroke-black stroke-[2] mb-4 animate-bounce" />
              <h2 className="text-4xl font-black uppercase tracking-tight mb-1">
                Kazi Safi!
              </h2>
              <p className="text-gray-500 font-bold text-xs uppercase tracking-widest mb-6">
                ScoreboardStandings
              </p>

              {/* Roster lists ranked */}
              <div className="w-full flex flex-col gap-3.5 mb-8 text-left max-h-56 overflow-y-auto p-1">
                {isTeamMode ? (
                  // Teams standings display
                  ["A", "B"].map((teamKey, idx) => {
                    const teamName = teamKey === "A" ? "Team Blue" : "Team Red";
                    const teamScore = scores[teamKey] || 0;
                    const isWinner = (teamKey === "A" && scores["A"] > scores["B"]) || (teamKey === "B" && scores["B"] > scores["A"]);
                    return (
                      <div 
                        key={teamKey}
                        className={`bg-white border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo ${
                          isWinner ? "bg-neo-yellow/15 border-neo-yellow" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-black text-gray-400">#{idx + 1}</span>
                          <span className="font-extrabold text-lg">{teamName}</span>
                          {isWinner && (
                            <span className="bg-neo-yellow text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">
                              Champions
                            </span>
                          )}
                        </div>
                        <div className="bg-neo-blue/10 border-2 border-black px-3 py-1 rounded-lg">
                          <span className="font-black text-neo-blue text-sm">{teamScore} Points</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  // Free-for-all standings display
                  Object.keys(scores)
                    .sort((a, b) => scores[b] - scores[a])
                    .map((name, idx) => {
                      const score = scores[name] || 0;
                      const maxVal = Math.max(...Object.values(scores));
                      const isTop = score === maxVal && score > 0;
                      return (
                        <div 
                          key={name}
                          className={`bg-white border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo ${
                            isTop ? "bg-neo-yellow/15 border-neo-yellow" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-black text-gray-400">#{idx + 1}</span>
                            <span className="font-extrabold text-lg">{name}</span>
                            {isTop && (
                              <span className="bg-neo-yellow text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">
                                Winner
                              </span>
                            )}
                          </div>
                          <div className="bg-neo-blue/10 border-2 border-black px-3 py-1 rounded-lg">
                            <span className="font-black text-neo-blue text-sm">{score} Points</span>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handlePlayAgain}
                className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
              >
                Play Again (Same Settings)
              </button>
              
              <Link
                href="/"
                className="w-full bg-white hover:bg-gray-100 text-black text-center font-black text-sm py-3 border-4 border-black rounded-xl shadow-neo-sm uppercase cursor-pointer"
              >
                Back to Home Screen
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
