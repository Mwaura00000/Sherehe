"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trophy, Check, ArrowLeft, RefreshCw, X, Beer, Flame } from "lucide-react";

interface Player {
  name: string;
  shotCount: number;
}

interface Prompt {
  id: string;
  type: string;
  level: "WILD" | "SAVAGE" | null;
  text: string;
}

export default function Play() {
  const router = useRouter();

  // --- GAME STATES ---
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [sessionLength, setSessionLength] = useState<number>(30);
  
  const [promptsPool, setPromptsPool] = useState<Prompt[]>([]);
  const [activePrompts, setActivePrompts] = useState<Prompt[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  
  const [currentScreen, setCurrentScreen] = useState<"PLAY" | "GAME_OVER">("PLAY");
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [shuffleNotification, setShuffleNotification] = useState(false);

  // Load configuration from localStorage on mount
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    const storedLevels = localStorage.getItem("sherehe_levels");
    const storedLength = localStorage.getItem("sherehe_nhie_length");

    if (!storedPlayers || JSON.parse(storedPlayers).length < 2) {
      router.push("/never-have-i-ever/setup");
      return;
    }

    const playerNames: string[] = JSON.parse(storedPlayers);
    setPlayers(playerNames.map((name) => ({ name, shotCount: 0 })));

    let levels = ["WILD", "SAVAGE"];
    if (storedLevels) {
      try {
        levels = JSON.parse(storedLevels);
        setSelectedLevels(levels);
      } catch (e) {
        console.error(e);
      }
    } else {
      setSelectedLevels(levels);
    }

    let lengthLimit = 30;
    if (storedLength) {
      if (storedLength === "QUICK") lengthLimit = 15;
      else if (storedLength === "MARATHON") lengthLimit = 60;
      setSessionLength(lengthLimit);
    }

    // Fetch database prompts
    const fetchPrompts = async () => {
      try {
        const res = await fetch("/api/prompts?gameType=NEVER_HAVE_I_EVER");
        if (res.ok) {
          const data = await res.json();
          setPromptsPool(data);
          
          // Filter prompts by selected difficulty levels
          const filtered = data.filter((p: Prompt) => levels.includes(p.level || ""));
          
          if (filtered.length === 0) {
            // Fallback prompts if none matching
            const fallbacks: Prompt[] = [
              { id: "f1", type: "NEVER_HAVE_I_EVER", level: "WILD", text: "flirted with a stranger just to get a free drink." },
              { id: "f2", type: "NEVER_HAVE_I_EVER", level: "SAVAGE", text: "hooked up with someone in this room." },
              { id: "f3", type: "NEVER_HAVE_I_EVER", level: "WILD", text: "texted an ex while sitting next to a date." }
            ];
            shuffleAndSetActive(fallbacks, lengthLimit);
          } else {
            shuffleAndSetActive(filtered, lengthLimit);
          }
        }
      } catch (e) {
        console.error("Failed to load Never Have I Ever prompts", e);
      }
    };
    fetchPrompts();
  }, [router]);

  // Shuffles pool and picks session length count
  const shuffleAndSetActive = (pool: Prompt[], limit: number) => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setActivePrompts(shuffled.slice(0, limit));
    setCurrentIndex(0);
    setCurrentScreen("PLAY");
  };

  // Increment a player's drink/shot tally
  const handleDrinkTally = (idx: number) => {
    const updated = [...players];
    updated[idx].shotCount += 1;
    setPlayers(updated);
  };

  // Move to next statement or complete game
  const handleNext = () => {
    if (currentIndex < activePrompts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Trigger game over celebration
      triggerConfetti();
      setCurrentScreen("GAME_OVER");
    }
  };

  // Resets local tallies and shuffles another session
  const handlePlayAgain = () => {
    const updatedPlayers = players.map((p) => ({ ...p, shotCount: 0 }));
    setPlayers(updatedPlayers);
    
    const filtered = promptsPool.filter((p) => selectedLevels.includes(p.level || ""));
    shuffleAndSetActive(filtered.length > 0 ? filtered : promptsPool, sessionLength);
  };

  // Dynamic Confetti helper
  const triggerConfetti = async () => {
    try {
      const confetti = (await import("canvas-confetti")).default;
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {
      console.error(e);
    }
  };

  const currentPrompt = activePrompts[currentIndex];

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden bg-[#FAF9F6]">
      {/* Header Band */}
      <header className="bg-neo-orange border-b-4 border-black p-4 md:p-5 shadow-neo flex justify-between items-center z-10">
        <Link 
          href="/never-have-i-ever/setup"
          onClick={(e) => {
            if (!window.confirm("Are you sure you want to exit? Current drink tallies will be lost!")) {
              e.preventDefault();
            }
          }}
          className="bg-white text-black font-black p-2 border-4 border-black rounded-xl shadow-neo neo-btn-press flex items-center gap-1 uppercase tracking-wider text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          Exit
        </Link>
        
        <div className="bg-white text-black font-black text-lg md:text-xl border-4 border-black px-4 py-1.5 rounded-xl shadow-neo rotate-[-1deg] uppercase tracking-wide">
          Never Have I Ever
        </div>

        <button
          onClick={() => setShowScoreboard(true)}
          className="bg-neo-yellow text-black font-black p-2 border-4 border-black rounded-xl shadow-neo neo-btn-press flex items-center gap-1.5 uppercase tracking-wider text-xs cursor-pointer"
          title="View Scoreboard"
        >
          <Trophy className="w-4 h-4 fill-black" />
          <span className="hidden sm:inline">Scoreboard</span>
        </button>
      </header>

      {/* Main content body */}
      <main className="flex-grow flex items-center justify-center p-4 md:p-8 relative w-full">
        {currentScreen === "PLAY" ? (
          <div className="max-w-xl w-full flex flex-col gap-6 relative">
            
            {/* Statement Card */}
            {currentPrompt ? (
              <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg flex flex-col">
                <div className={`p-4 border-b-4 border-black flex justify-between items-center uppercase ${
                  currentPrompt.level === "WILD"
                    ? "bg-neo-orange text-black"
                    : "bg-neo-red text-white"
                }`}>
                  <span className="font-black text-sm md:text-base flex items-center gap-2">
                    <Beer className="w-5 h-5 stroke-[2.5]" />
                    Statement {currentIndex + 1} of {activePrompts.length}
                  </span>
                  
                  <span className="bg-white text-black text-xs font-black px-2.5 py-1 border-2 border-black rounded uppercase tracking-wider shadow-neo-sm">
                    {currentPrompt.level || "WILD"}
                  </span>
                </div>

                <div className="p-8 md:p-12 text-center bg-white flex flex-col justify-center min-h-[240px]">
                  <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-4">
                    Never Have I Ever...
                  </span>
                  <p className="text-2xl md:text-3xl font-black text-black leading-snug">
                    "...{currentPrompt.text}"
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border-4 border-black rounded-2xl p-12 text-center shadow-neo-lg">
                <RefreshCw className="w-8 h-8 animate-spin stroke-[3] mx-auto mb-4 text-neo-orange" />
                <p className="font-black uppercase text-lg">Loading statements...</p>
              </div>
            )}

            {/* Interactive Drink Counters */}
            {currentPrompt && (
              <div className="bg-white border-4 border-black rounded-2xl p-5 shadow-neo">
                <span className="text-xs font-black uppercase text-gray-500 tracking-wider mb-3 block text-center border-b-2 border-dashed border-gray-200 pb-1.5">
                  Tally Drinks for this Statement 🥃
                </span>
                
                <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1">
                  {players.map((p, idx) => (
                    <div 
                      key={p.name}
                      className="bg-white border-2 border-black rounded-xl p-2.5 flex items-center justify-between shadow-neo-sm hover:translate-y-[-1px]"
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-extrabold text-sm truncate max-w-[100px]">{p.name}</span>
                        <span className="text-[10px] font-black text-neo-red">{p.shotCount} Drinks</span>
                      </div>
                      
                      <button
                        onClick={() => handleDrinkTally(idx)}
                        className="bg-neo-red/10 border-2 border-black px-2 py-1 rounded-lg text-neo-red font-black text-xs hover:bg-neo-red hover:text-white transition-colors cursor-pointer"
                      >
                        I drank 🥃
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            {currentPrompt && (
              <button
                onClick={handleNext}
                className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-2xl py-5 border-4 border-black rounded-2xl shadow-neo neo-btn-press uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                {currentIndex === activePrompts.length - 1 ? "Finish Game" : "Next Statement"}
              </button>
            )}
          </div>
        ) : (
          /* --- GAME OVER COMPLETION SCREEN --- */
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-neo-green text-black border-4 border-black font-black text-sm px-6 py-1.5 rounded-full uppercase shadow-neo">
              Game Completed
            </div>

            <div className="py-6 flex flex-col items-center">
              <Trophy className="w-16 h-16 text-neo-yellow fill-neo-yellow stroke-black stroke-[2] mb-4 animate-bounce" />
              <h2 className="text-4xl font-black uppercase tracking-tight mb-1">
                Kazi Safi!
              </h2>
              <p className="text-gray-500 font-bold text-sm mb-6 uppercase tracking-widest">
                The session is over
              </p>

              {/* Leaderboard display */}
              <div className="w-full flex flex-col gap-3 mb-8 text-left">
                {[...players]
                  .sort((a, b) => b.shotCount - a.shotCount)
                  .map((p, idx) => {
                    const isWinner = idx === 0 && p.shotCount > 0;
                    return (
                      <div 
                        key={p.name}
                        className="bg-white border-4 border-black rounded-xl p-3 flex justify-between items-center shadow-neo"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-black text-gray-400">#{idx + 1}</span>
                          <span className="font-extrabold text-lg">{p.name}</span>
                          {isWinner && (
                            <span className="bg-neo-orange text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">
                              Wildest
                            </span>
                          )}
                        </div>
                        <div className="bg-neo-red/10 border-2 border-black px-2.5 py-1 rounded-lg">
                          <span className="font-black text-neo-red">{p.shotCount} Drinks</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Completion Actions */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handlePlayAgain}
                className="w-full bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer"
              >
                Play Again (Same Crew)
              </button>
              
              <Link
                href="/never-have-i-ever/setup"
                className="w-full bg-white hover:bg-gray-100 text-black text-center font-black text-sm py-3 border-4 border-black rounded-xl shadow-neo-sm uppercase cursor-pointer"
              >
                Configure New Game
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* --- SCOREBOARD OVERLAY MODAL --- */}
      {showScoreboard && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border-4 border-black rounded-2xl max-w-md w-full shadow-neo-lg relative overflow-hidden">
            {/* Header */}
            <div className="bg-neo-yellow p-5 border-b-4 border-black flex justify-between items-center">
              <h3 className="font-black text-2xl uppercase flex items-center gap-2">
                <Trophy className="w-6 h-6 fill-black" />
                Drink Leaderboard
              </h3>
              <button
                onClick={() => setShowScoreboard(false)}
                className="bg-white border-2 border-black p-1 rounded-lg text-black hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[3]" />
              </button>
            </div>

            {/* List */}
            <div className="p-6 max-h-[360px] overflow-y-auto bg-[#FAF9F6]">
              {players.length === 0 ? (
                <p className="text-gray-500 font-bold text-center py-6">No active scoreboard. Add players first!</p>
              ) : (
                <div className="flex flex-col gap-4">
                  {[...players]
                    .sort((a, b) => b.shotCount - a.shotCount)
                    .map((p, idx) => (
                      <div 
                        key={p.name}
                        className="bg-white border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-black text-gray-400 text-lg">#{idx + 1}</span>
                          <span className="font-extrabold text-xl">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-neo-red/10 border-2 border-black px-3 py-1.5 rounded-lg">
                          <span className="font-black text-neo-red text-lg">{p.shotCount}</span>
                          <span className="text-xs font-bold text-neo-red uppercase">Drinks</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t-4 border-black bg-white flex justify-end">
              <button
                onClick={() => setShowScoreboard(false)}
                className="bg-black text-white hover:bg-gray-800 font-black px-6 py-3 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider text-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
