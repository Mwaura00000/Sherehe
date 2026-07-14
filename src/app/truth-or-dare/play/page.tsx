"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Trophy, HelpCircle, Flame, Beer, Check, RefreshCw, X, ArrowLeft } from "lucide-react";

interface Player {
  name: string;
  lastChoice: "TRUTH" | "DARE" | null;
  shotCount: number;
}

interface Prompt {
  id: string;
  type: "TRUTH" | "DARE" | "WILDCARD";
  level: "WILD" | "SAVAGE" | null;
  text: string;
}

interface Segment {
  type: "PLAYER" | "WILDCARD";
  name: string;
  index?: number; // Index in players array if player
}

export default function Play() {
  const router = useRouter();

  // --- GAME STATES ---
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [promptsPool, setPromptsPool] = useState<Prompt[]>([]);
  const [usedPromptIds, setUsedPromptIds] = useState<string[]>([]);
  
  const [currentScreen, setCurrentScreen] = useState<"WHEEL" | "WILDCARD" | "CHOICE" | "LEVEL_PICKER" | "PROMPT">("WHEEL");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number | null>(null);
  const [activeWildcard, setActiveWildcard] = useState<string | null>(null);
  
  const [chosenType, setChosenType] = useState<"TRUTH" | "DARE" | null>(null);
  const [chosenLevel, setChosenLevel] = useState<"WILD" | "SAVAGE" | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<Prompt | null>(null);
  
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [showChickenOutConfirm, setShowChickenOutConfirm] = useState(false);
  const [shuffleNotification, setShuffleNotification] = useState(false);

  // --- WHEEL STATE ---
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [winningSegmentName, setWinningSegmentName] = useState<string | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);

  // Sound ref (visual/haptic ticks)
  const tickCount = useRef(0);

  // Load game config from localStorage on mount
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    const storedLevels = localStorage.getItem("sherehe_levels");

    if (!storedPlayers || JSON.parse(storedPlayers).length < 2) {
      // Redirect back to setup if no players
      router.push("/truth-or-dare/setup");
      return;
    }

    const playerNames: string[] = JSON.parse(storedPlayers);
    const initialPlayers: Player[] = playerNames.map((name) => ({
      name,
      lastChoice: null,
      shotCount: 0,
    }));
    setPlayers(initialPlayers);

    if (storedLevels) {
      setSelectedLevels(JSON.parse(storedLevels));
    } else {
      setSelectedLevels(["WILD", "SAVAGE"]);
    }

    // Fetch database prompts
    const fetchPrompts = async () => {
      try {
        const res = await fetch("/api/prompts");
        if (res.ok) {
          const data = await res.json();
          setPromptsPool(data);
        }
      } catch (e) {
        console.error("Failed to load prompts from API", e);
      }
    };
    fetchPrompts();
  }, [router]);

  // Construct Wheel Segments when players load
  useEffect(() => {
    if (players.length === 0) return;

    const list: Segment[] = [];
    players.forEach((player, idx) => {
      list.push({ type: "PLAYER", name: player.name, index: idx });
      
      // Weave in Wildcards
      if (idx === 0) {
        list.push({ type: "WILDCARD", name: "EVERYONE DRINKS" });
      } else if (idx === 1 || (players.length > 2 && idx === Math.floor(players.length / 2))) {
        list.push({ type: "WILDCARD", name: "BARTENDER'S CHOICE" });
      }
    });

    setSegments(list);
  }, [players]);

  // Helper to dynamically format prompts with names of other participants
  // Takes explicit playerIndex and playerList to avoid stale closure bugs
  const formatInteractivePrompt = (text: string, playerIdx: number, playerList: Player[]) => {
    if (playerIdx === null || playerList.length === 0) return text;
    
    const activePlayerName = playerList[playerIdx].name;
    const otherPlayers = playerList.filter((p) => p.name !== activePlayerName);
    
    if (otherPlayers.length === 0) return text;

    // Pick a random other player
    const randomOther1 = otherPlayers[Math.floor(Math.random() * otherPlayers.length)].name;

    let formatted = text;

    // Case-insensitive replacements from most specific to least specific
    formatted = formatted.replace(/\bsomeone in this room\b/gi, randomOther1);
    formatted = formatted.replace(/\bsomeone in this group\b/gi, randomOther1);
    formatted = formatted.replace(/\bwho in this room\b/gi, `who (e.g. ${randomOther1})`);
    formatted = formatted.replace(/\bwho in this group\b/gi, `who (e.g. ${randomOther1})`);
    formatted = formatted.replace(/\bwho in this list\b/gi, `who (e.g. ${randomOther1})`);
    formatted = formatted.replace(/\banother player\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe nearest person\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person on your left\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person on your right\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person next to you\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person to your left\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person to your right\b/gi, randomOther1);
    formatted = formatted.replace(/\bthe person they choose\b/gi, randomOther1);
    formatted = formatted.replace(/\bone of your contacts\b/gi, `${randomOther1}'s contacts`);
    
    // Replace bare "someone" only if not followed by "else"
    formatted = formatted.replace(/\bsomeone(?! else)\b/gi, randomOther1);

    return formatted;
  };

  // Trigger confetti celebration helper
  const triggerConfetti = async () => {
    try {
      const confetti = (await import("canvas-confetti")).default;
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#FFE600", "#0057FF", "#FF3B30", "#00C853", "#8B5CF6", "#FF9100"],
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Spinning Wheel
  const handleSpin = () => {
    if (isSpinning || segments.length === 0) return;

    setIsSpinning(true);
    setWinningSegmentName(null);
    tickCount.current = 0;

    // Pick a random segment to land on
    const winIndex = Math.floor(Math.random() * segments.length);
    const segmentAngle = 360 / segments.length;
    const midAngle = winIndex * segmentAngle + segmentAngle / 2;

    // We align midAngle of winIndex to the top pointer (270 degrees)
    const extraSpins = 6;
    const targetRotation = (270 - midAngle) + 360 * (extraSpins + Math.floor(wheelRotation / 360) + 1);

    setWheelRotation(targetRotation);

    // Easing timer to complete spin (2.5 seconds)
    setTimeout(() => {
      setIsSpinning(false);
      const winner = segments[winIndex];
      setWinningSegmentName(winner.name);
      triggerConfetti();

      // Proceed after a brief celebration delay (300ms) to avoid timeouts
      setTimeout(() => {
        if (winner.type === "WILDCARD") {
          setActiveWildcard(
            winner.name === "EVERYONE DRINKS" 
              ? "EVERYONE DRINKS! (Piga sherehe!)" 
              : "BARTENDER'S CHOICE! (Choose a player to take a shot)"
          );
          setCurrentScreen("WILDCARD");
        } else {
          setActivePlayerIndex(winner.index !== undefined ? winner.index : null);
          setCurrentScreen("CHOICE");
        }
      }, 300);

    }, 2500);
  };

  // Choice Selection (Truth vs Dare)
  const handleChoice = (type: "TRUTH" | "DARE") => {
    if (activePlayerIndex === null) return;

    // Update player last choice first (sync, no setState race here)
    const updatedPlayers = [...players];
    updatedPlayers[activePlayerIndex].lastChoice = type;
    setPlayers(updatedPlayers);
    setChosenType(type);

    // If host selected only one level on setup, skip picker and fetch directly.
    // Pass `type` explicitly to avoid reading stale `chosenType` state.
    if (selectedLevels.length === 1) {
      fetchAndShowPrompt(type, selectedLevels[0] as "WILD" | "SAVAGE", activePlayerIndex, updatedPlayers);
    } else {
      setCurrentScreen("LEVEL_PICKER");
    }
  };

  // Level Selection — called from Level Picker UI buttons
  const handleLevelSelect = (level: "WILD" | "SAVAGE") => {
    setChosenLevel(level);
    // chosenType is safely set at this point (user clicked through CHOICE screen first)
    if (!chosenType || activePlayerIndex === null) return;
    fetchAndShowPrompt(chosenType, level, activePlayerIndex, players);
  };

  // Core function: picks a prompt and advances to PROMPT screen.
  // Takes all needed values as params to avoid stale state closure bugs.
  const fetchAndShowPrompt = (
    type: "TRUTH" | "DARE",
    level: "WILD" | "SAVAGE",
    playerIdx: number,
    playerList: Player[]
  ) => {
    // Filter prompts matching type and level
    const filtered = promptsPool.filter(
      (p) => p.type === type && p.level === level
    );

    if (filtered.length === 0) {
      setCurrentPrompt({
        id: "fallback",
        type: type,
        level: level,
        text: `No prompts found for ${type} (${level}). Spill a secret or do a dare of the group's choosing!`,
      });
      setCurrentScreen("PROMPT");
      return;
    }

    // Filter out already used IDs
    let unused = filtered.filter((p) => !usedPromptIds.includes(p.id));

    // Prompt Exhaustion: Reshuffle if pool exhausted
    if (unused.length === 0) {
      setShuffleNotification(true);
      const filteredUsedIds = usedPromptIds.filter(
        (id) => !filtered.some((p) => p.id === id)
      );
      setUsedPromptIds(filteredUsedIds);
      unused = filtered; // Reset local unused immediately to avoid crashes
      setTimeout(() => setShuffleNotification(false), 3000);
    }

    // Select random prompt
    const randomPrompt = unused[Math.floor(Math.random() * unused.length)];
    
    // Format the prompt text with real player names — pass explicit values to avoid stale closures
    const formattedPrompt = {
      ...randomPrompt,
      text: formatInteractivePrompt(randomPrompt.text, playerIdx, playerList)
    };

    // Add to used prompts
    setUsedPromptIds((prev) => [...prev, randomPrompt.id]);
    setCurrentPrompt(formattedPrompt);
    setCurrentScreen("PROMPT");
  };

  // Prompt Resolutions
  const handlePromptDone = () => {
    resetTurn();
  };

  const handlePromptChickenOut = () => {
    setShowChickenOutConfirm(true);
  };

  const confirmChickenOut = () => {
    if (activePlayerIndex !== null) {
      const updated = [...players];
      updated[activePlayerIndex].shotCount += 1;
      setPlayers(updated);
    }
    setShowChickenOutConfirm(false);
    resetTurn();
  };

  const resetTurn = () => {
    setActivePlayerIndex(null);
    setChosenType(null);
    setChosenLevel(null);
    setCurrentPrompt(null);
    setActiveWildcard(null);
    setWinningSegmentName(null);
    setCurrentScreen("WHEEL");
  };

  // Segment colors for design
  const neoColors = [
    "#FFE600", // Yellow
    "#0057FF", // Blue
    "#FF3B30", // Red
    "#00C853", // Green
    "#8B5CF6", // Purple
    "#FF9100", // Orange
  ];

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden bg-[#FAF9F6]">
      {/* Top Banner Band */}
      <header className="bg-neo-blue border-b-4 border-black p-4 md:p-5 shadow-neo flex justify-between items-center z-10">
        <Link 
          href="/truth-or-dare/setup"
          onClick={(e) => {
            if (!window.confirm("Sure you want to leave the active game? Current shot tallies will be lost!")) {
              e.preventDefault();
            }
          }}
          className="bg-white text-black font-black p-2 border-4 border-black rounded-xl shadow-neo neo-btn-press flex items-center gap-1 uppercase tracking-wider text-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
          Exit
        </Link>
        
        <div className="bg-white text-black font-black text-lg md:text-xl border-4 border-black px-4 py-1.5 rounded-xl shadow-neo rotate-[-1deg]">
          {currentScreen === "WHEEL" && "SPIN THE WHEEL"}
          {currentScreen === "CHOICE" && "MAKE YOUR CHOICE"}
          {currentScreen === "LEVEL_PICKER" && "CHOOSE SPICE"}
          {currentScreen === "PROMPT" && "THE PROMPT"}
          {currentScreen === "WILDCARD" && "WILDCARD!"}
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

      {/* Shuffle Notification Bar */}
      {shuffleNotification && (
        <div className="bg-neo-purple border-b-4 border-black text-white py-2.5 px-4 text-center font-black uppercase text-sm z-20 flex items-center justify-center gap-2 animate-bounce">
          <RefreshCw className="w-4 h-4 animate-spin stroke-[3]" />
          All prompts used! Reshuffling game pool...
        </div>
      )}

      {/* MAIN SCREEN DISPATCHER */}
      <main className="flex-grow flex items-center justify-center p-4 md:p-8 relative">
        
        {/* --- 1. WHEEL SCREEN --- */}
        {currentScreen === "WHEEL" && (
          <div className="flex flex-col items-center max-w-lg w-full">
            {/* Spinning Wheel Container */}
            <div className="relative w-80 h-80 md:w-[360px] md:h-[360px] mb-8 select-none">
              {/* Outer border ring */}
              <div className="absolute inset-0 rounded-full border-[8px] border-black bg-black shadow-neo-lg z-0"></div>
              
              {/* Ticker at Top */}
              <div className="absolute -top-3 left-[calc(50%-16px)] w-8 h-10 bg-neo-red border-4 border-black rounded-b-xl z-20 shadow-neo"></div>
              
              {/* Rotating SVG Wheel */}
              <div 
                className="absolute inset-[4px] rounded-full overflow-hidden bg-white border-4 border-black z-10 wheel-spin-transition"
                style={{ transform: `rotate(${wheelRotation}deg)` }}
              >
                {segments.length > 0 && (
                  <svg viewBox="0 0 300 300" className="w-full h-full">
                    <defs>
                      <clipPath id="circle-clip">
                        <circle cx="150" cy="150" r="148" />
                      </clipPath>
                    </defs>
                    <g clipPath="url(#circle-clip)">
                      {segments.map((seg, i) => {
                        const totalSegments = segments.length;
                        const angle = 360 / totalSegments;
                        const startAngle = i * angle;
                        const endAngle = (i + 1) * angle;

                        const radStart = (startAngle * Math.PI) / 180;
                        const radEnd = (endAngle * Math.PI) / 180;

                        const x1 = 150 + 150 * Math.cos(radStart);
                        const y1 = 150 + 150 * Math.sin(radStart);
                        const x2 = 150 + 150 * Math.cos(radEnd);
                        const y2 = 150 + 150 * Math.sin(radEnd);

                        const fillColor = seg.type === "WILDCARD" 
                          ? (seg.name === "EVERYONE DRINKS" ? "#8B5CF6" : "#FF9100") 
                          : neoColors[i % neoColors.length];

                        const d = `M 150 150 L ${x1} ${y1} A 150 150 0 0 1 ${x2} ${y2} Z`;

                        const midAngle = startAngle + angle / 2;
                        const textRad = (midAngle * Math.PI) / 180;
                        
                        const textDist = 95;
                        const tx = 150 + textDist * Math.cos(textRad);
                        const ty = 150 + textDist * Math.sin(textRad);

                        return (
                          <g key={i}>
                            <path d={d} fill={fillColor} stroke="#000000" strokeWidth="4" />
                            <text
                              x={tx}
                              y={ty}
                              transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                              textAnchor="middle"
                              alignmentBaseline="middle"
                              fill={seg.type === "WILDCARD" ? "#FFFFFF" : "#000000"}
                              className="font-black text-[10px] md:text-[11px] uppercase select-none tracking-wider"
                              style={{ paintOrder: "stroke", stroke: seg.type === "WILDCARD" ? "#000000" : "#FFFFFF", strokeWidth: "1.5px" }}
                            >
                              {seg.name.length > 10 ? `${seg.name.substring(0, 8)}..` : seg.name}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                    {/* Center pin */}
                    <circle cx="150" cy="150" r="16" fill="#000000" />
                    <circle cx="150" cy="150" r="8" fill="#FFFFFF" />
                  </svg>
                )}
              </div>
            </div>

            {/* Spin Landing Status */}
            <div className="w-full text-center">
              {winningSegmentName ? (
                <div className="bg-white border-4 border-black rounded-xl p-4 shadow-neo mb-6 animate-pulse">
                  <span className="text-gray-500 font-black uppercase text-xs tracking-widest block">
                    Landed on:
                  </span>
                  <span className="text-2xl font-black uppercase text-neo-blue">
                    {winningSegmentName}
                  </span>
                </div>
              ) : (
                <div className="h-20"></div>
              )}

              <button
                onClick={handleSpin}
                disabled={isSpinning}
                className={`w-full py-5 font-black text-2xl border-4 border-black rounded-2xl transition-all uppercase tracking-widest ${
                  isSpinning
                    ? "bg-gray-300 text-gray-500 border-gray-400 cursor-not-allowed shadow-none"
                    : "bg-neo-red hover:bg-[#FF3366] text-white shadow-neo-lg neo-btn-press cursor-pointer"
                }`}
              >
                {isSpinning ? "SPINNING..." : "SPIN!"}
              </button>
            </div>
          </div>
        )}

        {/* --- 2. WILDCARD RESOLUTION SCREEN --- */}
        {currentScreen === "WILDCARD" && activeWildcard && (
          <div className="bg-neo-purple border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-white text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white text-black border-4 border-black font-black text-xs px-4 py-1.5 rounded-full uppercase shadow-neo">
              Wildcard Alert
            </div>
            
            <div className="py-8">
              <Beer className="w-16 h-16 stroke-[2] mx-auto mb-6 text-white animate-bounce" />
              <p className="text-3xl font-black uppercase tracking-wide leading-tight">
                {activeWildcard}
              </p>
            </div>

            <button
              onClick={resetTurn}
              className="w-full bg-white hover:bg-gray-150 text-black font-black text-xl py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer mt-4"
            >
              Back to Wheel
            </button>
          </div>
        )}

        {/* --- 3. CHOICE SCREEN --- */}
        {currentScreen === "CHOICE" && activePlayerIndex !== null && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-neo-yellow text-black border-4 border-black font-black text-sm px-5 py-1.5 rounded-full uppercase shadow-neo">
              {players[activePlayerIndex]?.name}'s Turn
            </div>

            <h2 className="text-3xl font-black uppercase tracking-wide mt-4 mb-2">
              Spill or Face it?
            </h2>
            <p className="text-gray-500 font-bold mb-8 text-sm">
              Pass the phone to <span className="text-black font-extrabold underline">{players[activePlayerIndex]?.name}</span>. 
              Select your path:
            </p>

            <div className="flex flex-col gap-5">
              {/* TRUTH BUTTON */}
              {(() => {
                const cannotChooseTruth = players[activePlayerIndex]?.lastChoice === "TRUTH";
                return (
                  <div className="relative group w-full">
                    <button
                      onClick={() => handleChoice("TRUTH")}
                      disabled={cannotChooseTruth}
                      className={`w-full py-5 font-black text-2xl border-4 border-black rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-3 ${
                        cannotChooseTruth
                          ? "bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed shadow-none"
                          : "bg-neo-yellow hover:bg-[#FFE000] text-black shadow-neo neo-btn-press cursor-pointer"
                      }`}
                    >
                      <HelpCircle className="w-7 h-7 stroke-[2.5]" />
                      Truth
                    </button>
                    {cannotChooseTruth && (
                      <span className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 bg-black text-white text-[10px] font-black px-2 py-0.5 rounded border border-white tracking-wider uppercase whitespace-nowrap">
                        Can't choose Truth twice in a row!
                      </span>
                    )}
                  </div>
                );
              })()}

              <div className="h-2"></div>

              {/* DARE BUTTON */}
              <button
                onClick={() => handleChoice("DARE")}
                className="w-full py-5 font-black text-2xl bg-neo-red hover:bg-[#FF3366] text-white border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider flex items-center justify-center gap-3 cursor-pointer"
              >
                <Flame className="w-7 h-7 stroke-[2.5] fill-neo-yellow" />
                Dare
              </button>
            </div>
          </div>
        )}

        {/* --- 4. LEVEL PICKER SCREEN --- */}
        {currentScreen === "LEVEL_PICKER" && activePlayerIndex !== null && chosenType && (
          <div className="bg-white border-4 border-black rounded-2xl p-8 max-w-md w-full shadow-neo-lg text-center relative">
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-neo-purple text-white border-4 border-black font-black text-sm px-5 py-1.5 rounded-full uppercase shadow-neo">
              {players[activePlayerIndex]?.name}: {chosenType}
            </div>

            <h2 className="text-3xl font-black uppercase tracking-wide mt-4 mb-2">
              Choose Difficulty
            </h2>
            <p className="text-gray-500 font-bold mb-6 text-sm">
              Select difficulty level for this turn:
            </p>

            <div className="flex flex-col gap-4">
              {selectedLevels.map((lvl) => {
                const colorClass = lvl === "WILD" 
                  ? "bg-neo-orange text-black hover:bg-[#FFB74D]" 
                  : "bg-neo-red text-white hover:bg-[#E53935]";
                return (
                  <button
                    key={lvl}
                    onClick={() => handleLevelSelect(lvl as "WILD" | "SAVAGE")}
                    className={`w-full py-4 font-black text-lg border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider cursor-pointer ${colorClass}`}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* --- 5. PROMPT SCREEN --- */}
        {currentScreen === "PROMPT" && activePlayerIndex !== null && currentPrompt && (
          <div className="max-w-xl w-full flex flex-col gap-6 relative">
            {/* Main Prompt Card */}
            <div className="bg-white border-4 border-black rounded-2xl overflow-hidden shadow-neo-lg">
              <div className={`p-4 border-b-4 border-black flex justify-between items-center uppercase ${
                currentPrompt.level === "WILD"
                  ? "bg-neo-orange text-black"
                  : currentPrompt.level === "SAVAGE"
                  ? "bg-neo-red text-white"
                  : "bg-neo-purple text-white"
              }`}>
                <span className="font-black text-base md:text-lg flex items-center gap-2">
                  {currentPrompt.type === "TRUTH" ? (
                    <HelpCircle className="w-5 h-5 stroke-[3]" />
                  ) : (
                    <Flame className="w-5 h-5 stroke-[3] fill-neo-yellow" />
                  )}
                  {currentPrompt.type}
                </span>
                
                <span className="bg-white text-black text-xs font-black px-2.5 py-1 border-2 border-black rounded uppercase tracking-wider shadow-neo-sm">
                  {currentPrompt.level || "WILDCARD"}
                </span>
              </div>

              {/* Prompt Text body */}
              <div className="p-8 md:p-12 text-center bg-white flex flex-col justify-center min-h-[220px]">
                <span className="text-gray-400 font-extrabold text-xs uppercase tracking-widest block mb-4">
                  {players[activePlayerIndex]?.name} must answer/perform:
                </span>
                <p className="text-2xl md:text-3xl font-black text-black leading-snug">
                  "{currentPrompt.text}"
                </p>
              </div>
            </div>

            {/* Prompt Actions */}
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handlePromptDone}
                className="bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-5 border-4 border-black rounded-2xl shadow-neo neo-btn-press uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-6 h-6 stroke-[3]" />
                Done
              </button>

              <button
                onClick={handlePromptChickenOut}
                className="bg-neo-orange hover:bg-[#FF9F00] text-black font-black text-xl py-5 border-4 border-black rounded-2xl shadow-neo neo-btn-press uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Beer className="w-6 h-6 stroke-[2.5]" />
                Chicken Out
              </button>
            </div>

            {/* Chicken Out Warning */}
            {showChickenOutConfirm && (
              <div className="absolute inset-0 bg-[#FAF9F6] border-4 border-black rounded-2xl p-6 flex flex-col justify-between items-center shadow-neo-lg z-10 text-center">
                <div className="my-auto flex flex-col items-center">
                  <Beer className="w-12 h-12 text-neo-red mb-4 stroke-[2]" />
                  <h3 className="text-3xl font-black uppercase text-neo-red mb-2">
                    Take a Shot!
                  </h3>
                  <p className="text-gray-700 font-extrabold text-sm max-w-xs leading-relaxed">
                    Kuku! (Chicken!) You must drink a shot right now to bypass this prompt. 
                    This will increase your penalty shot count.
                  </p>
                </div>

                <div className="w-full flex flex-col gap-3 mt-4">
                  <button
                    onClick={confirmChickenOut}
                    className="w-full bg-neo-red text-white hover:bg-red-600 font-black text-lg py-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase cursor-pointer"
                  >
                    Confirm & Take Shot
                  </button>
                  <button
                    onClick={() => setShowChickenOutConfirm(false)}
                    className="w-full bg-white text-black font-black text-sm py-2.5 border-4 border-black rounded-xl hover:bg-gray-100 cursor-pointer"
                  >
                    Cancel, I'll do the prompt
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* --- SCOREBOARD OVERLAY / MODAL --- */}
      {showScoreboard && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border-4 border-black rounded-2xl max-w-md w-full shadow-neo-lg relative overflow-hidden">
            {/* Header band */}
            <div className="bg-neo-yellow p-5 border-b-4 border-black flex justify-between items-center">
              <h3 className="font-black text-2xl uppercase flex items-center gap-2">
                <Trophy className="w-6 h-6 fill-black" />
                Sherehe Recap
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
                    .map((p, idx) => {
                      const isTopDrink = p.shotCount > 0 && idx === 0;
                      return (
                        <div 
                          key={p.name}
                          className="bg-white border-4 border-black rounded-xl p-4 flex justify-between items-center shadow-neo"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-black text-gray-400 text-lg">#{idx + 1}</span>
                            <span className="font-extrabold text-xl">{p.name}</span>
                            {isTopDrink && (
                              <span className="bg-neo-orange text-[9px] font-black text-black px-1.5 py-0.5 border border-black rounded uppercase">
                                Leading Drinker
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 bg-neo-red/10 border-2 border-black px-3 py-1.5 rounded-lg">
                            <span className="font-black text-neo-red text-lg">{p.shotCount}</span>
                            <span className="text-xs font-bold text-neo-red uppercase">Shots</span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t-4 border-black bg-white flex justify-end">
              <button
                onClick={() => setShowScoreboard(false)}
                className="bg-black text-white hover:bg-gray-800 font-black px-6 py-3 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider text-sm cursor-pointer"
              >
                Back to Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
