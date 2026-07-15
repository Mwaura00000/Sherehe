"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus, Trash2, ShieldAlert, Check, Users } from "lucide-react";

export default function CharadesSetup() {
  const router = useRouter();

  // State
  const [players, setPlayers] = useState<string[]>([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [gameMode, setGameMode] = useState<"FREE_FOR_ALL" | "TEAMS">("FREE_FOR_ALL");
  
  // Team Rosters (for TEAMS mode)
  const [teamA, setTeamA] = useState<string[]>([]);
  const [teamB, setTeamB] = useState<string[]>([]);
  
  // Configurations
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["MOVIES", "ANIMALS", "ACTIONS", "OBJECTS", "IDIOMS", "OCCUPATIONS"]);
  const [timerLength, setTimerLength] = useState<30 | 45 | 60>(45);
  const [winCondition, setWinCondition] = useState<"POINTS_15" | "POINTS_25" | "ROUNDS_5">("POINTS_15");

  // Load from localStorage on mount
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    if (storedPlayers) {
      try {
        const parsed = JSON.parse(storedPlayers);
        setPlayers(parsed);
        autoSplitTeams(parsed);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Sync auto-splitting teams whenever players array changes
  const autoSplitTeams = (currentPlayers: string[]) => {
    if (currentPlayers.length < 4) {
      setGameMode("FREE_FOR_ALL");
      setTeamA([]);
      setTeamB([]);
      return;
    }
    // Split evenly
    const half = Math.ceil(currentPlayers.length / 2);
    setTeamA(currentPlayers.slice(0, half));
    setTeamB(currentPlayers.slice(half));
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlayerName.trim();
    if (!name) return;

    if (players.includes(name)) {
      alert("Player already added!");
      return;
    }

    const updated = [...players, name];
    setPlayers(updated);
    localStorage.setItem("sherehe_players", JSON.stringify(updated));
    setNewPlayerName("");
    autoSplitTeams(updated);
  };

  const handleRemovePlayer = (index: number) => {
    const updated = players.filter((_, i) => i !== index);
    setPlayers(updated);
    localStorage.setItem("sherehe_players", JSON.stringify(updated));
    autoSplitTeams(updated);
  };

  // Swap player between Team A and Team B
  const togglePlayerTeam = (name: string, currentTeam: "A" | "B") => {
    if (currentTeam === "A") {
      setTeamA((prev) => prev.filter((p) => p !== name));
      setTeamB((prev) => [...prev, name]);
    } else {
      setTeamB((prev) => prev.filter((p) => p !== name));
      setTeamA((prev) => [...prev, name]);
    }
  };

  const toggleCategory = (cat: string) => {
    if (selectedCategories.includes(cat)) {
      if (selectedCategories.length === 1) return; // Must have at least one selected
      setSelectedCategories((prev) => prev.filter((c) => c !== cat));
    } else {
      setSelectedCategories((prev) => [...prev, cat]);
    }
  };

  const handleStartGame = () => {
    if (players.length < 3 || selectedCategories.length === 0) return;

    // Save configurations
    localStorage.setItem("charades_mode", gameMode);
    localStorage.setItem("charades_categories", JSON.stringify(selectedCategories));
    localStorage.setItem("charades_timer", String(timerLength));
    localStorage.setItem("charades_win_condition", winCondition);
    
    if (gameMode === "TEAMS") {
      localStorage.setItem("charades_team_a", JSON.stringify(teamA));
      localStorage.setItem("charades_team_b", JSON.stringify(teamB));
    }

    router.push("/charades/play");
  };

  const categories = [
    { id: "MOVIES", label: "Movies", desc: "Blockbusters, classics, and series" },
    { id: "ANIMALS", label: "Animals", desc: "Mammals, birds, reptiles, and insects" },
    { id: "ACTIONS", label: "Actions", desc: "Daily habits, sports, and expressions" },
    { id: "OBJECTS", label: "Objects", desc: "Everyday tools, clothing, and items" },
    { id: "IDIOMS", label: "Idioms", desc: "Common proverbs and figure of speech" },
    { id: "OCCUPATIONS", label: "Occupations", desc: "Jobs, careers, and roles" },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header Band */}
      <header className="bg-neo-blue border-b-4 border-black p-5 shadow-neo flex justify-between items-center">
        <Link 
          href="/" 
          className="flex items-center gap-2 bg-white text-black font-black py-2 px-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider text-sm cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[3]" />
          Home
        </Link>
        <div className="text-white font-black text-2xl uppercase tracking-wider rotate-[1deg] bg-black px-4 py-1.5 border-4 border-white rounded-xl shadow-neo">
          CHARADES SETUP
        </div>
        <div className="w-24 hidden md:block"></div>
      </header>

      {/* Main Form */}
      <main className="flex-grow max-w-5xl mx-auto px-4 py-8 w-full">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Column 1: Add Crew (5 cols) */}
          <div className="bg-white border-4 border-black rounded-2xl p-6 shadow-neo-lg flex flex-col justify-between md:col-span-5">
            <div>
              <h2 className="text-2xl font-black uppercase mb-4 tracking-wide border-b-4 border-black pb-2 flex justify-between items-center">
                <span>1. Add Crew</span>
                <span className="bg-neo-yellow text-black text-xs px-2 py-0.5 border-2 border-black rounded-md">
                  {players.length} Players
                </span>
              </h2>

              <form onSubmit={handleAddPlayer} className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Enter name" 
                  maxLength={15}
                  className="flex-grow border-4 border-black rounded-xl p-3 font-bold text-base outline-none focus:bg-amber-50/50 shadow-neo-sm"
                />
                <button 
                  type="submit"
                  className="bg-neo-blue text-white font-black p-3.5 border-4 border-black rounded-xl shadow-neo neo-btn-press hover:bg-blue-600 flex items-center justify-center cursor-pointer"
                  title="Add Player"
                >
                  <UserPlus className="w-6 h-6 stroke-[3]" />
                </button>
              </form>

              {/* Removable chips list */}
              <div className="flex flex-wrap gap-2.5 overflow-y-auto max-h-60 p-1">
                {players.length === 0 ? (
                  <div className="text-gray-400 font-bold py-8 text-center w-full border-4 border-dashed border-gray-300 rounded-xl">
                    Add at least 3 players to start!
                  </div>
                ) : (
                  players.map((name, index) => (
                    <div 
                      key={name}
                      className="bg-white border-4 border-black rounded-xl px-3.5 py-1.5 flex items-center gap-3 shadow-neo hover:translate-y-[-1px]"
                    >
                      <span className="font-extrabold text-base">{name}</span>
                      <button 
                        type="button"
                        onClick={() => handleRemovePlayer(index)}
                        className="bg-neo-red border-2 border-black p-0.5 rounded-lg text-white hover:bg-red-600 cursor-pointer"
                        title={`Remove ${name}`}
                      >
                        <Trash2 className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {players.length > 0 && players.length < 3 && (
              <div className="bg-neo-orange/20 border-4 border-black rounded-xl p-3 mt-4 flex items-center gap-3">
                <ShieldAlert className="w-6 h-6 text-neo-orange shrink-0 stroke-[2.5]" />
                <p className="text-xs font-bold text-black leading-tight">
                  Needs 3 or more players to activate start! Add {3 - players.length} more.
                </p>
              </div>
            )}
          </div>

          {/* Column 2: Game Configs (7 cols) */}
          <div className="bg-white border-4 border-black rounded-2xl p-6 shadow-neo-lg flex flex-col gap-6 md:col-span-7">
            
            {/* Mode Selection */}
            <div>
              <h2 className="text-2xl font-black uppercase mb-3 tracking-wide border-b-4 border-black pb-1.5 flex justify-between items-center">
                <span>2. Mode Toggle</span>
              </h2>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setGameMode("FREE_FOR_ALL")}
                  className={`flex-1 py-3 border-4 rounded-xl font-black text-lg uppercase transition-all cursor-pointer ${
                    gameMode === "FREE_FOR_ALL"
                      ? "bg-neo-yellow text-black border-black shadow-neo translate-x-[2px] translate-y-[2px]"
                      : "bg-white border-black hover:bg-gray-50 text-gray-500"
                  }`}
                >
                  Free-for-all
                </button>
                
                <div className="flex-1 flex flex-col gap-1 relative">
                  <button
                    type="button"
                    disabled={players.length < 4}
                    onClick={() => setGameMode("TEAMS")}
                    className={`w-full py-3 border-4 rounded-xl font-black text-lg uppercase transition-all flex items-center justify-center gap-2 ${
                      players.length < 4
                        ? "bg-gray-100 text-gray-300 border-gray-300 cursor-not-allowed shadow-none"
                        : gameMode === "TEAMS"
                        ? "bg-neo-purple text-white border-black shadow-neo translate-x-[2px] translate-y-[2px] cursor-pointer"
                        : "bg-white border-black hover:bg-gray-50 text-gray-500 cursor-pointer"
                    }`}
                  >
                    <Users className="w-5 h-5" />
                    Teams mode
                  </button>
                  {players.length < 4 && (
                    <span className="text-[10px] font-black text-neo-red text-center uppercase tracking-wide">
                      Add at least 4 players to enable Teams mode
                    </span>
                  )}
                </div>
              </div>

              {/* Roster visualizer (for Teams Mode) */}
              {gameMode === "TEAMS" && players.length >= 4 && (
                <div className="grid grid-cols-2 gap-4 mt-4 bg-gray-50 p-4 border-4 border-dashed border-black rounded-xl">
                  {/* Team A */}
                  <div className="bg-neo-blue/15 border-2 border-black rounded-lg p-3">
                    <span className="font-black text-neo-blue text-xs uppercase block mb-2 border-b-2 border-neo-blue">
                      Team Blue (A)
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {teamA.map((name) => (
                        <div
                          key={name}
                          onClick={() => togglePlayerTeam(name, "A")}
                          className="bg-white border border-black rounded p-1.5 text-xs font-black hover:bg-neo-orange hover:text-black cursor-pointer text-center select-none"
                          title="Move to Team Red"
                        >
                          {name} ⇄
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Team B */}
                  <div className="bg-neo-red/15 border-2 border-black rounded-lg p-3">
                    <span className="font-black text-neo-red text-xs uppercase block mb-2 border-b-2 border-neo-red">
                      Team Red (B)
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {teamB.map((name) => (
                        <div
                          key={name}
                          onClick={() => togglePlayerTeam(name, "B")}
                          className="bg-white border border-black rounded p-1.5 text-xs font-black hover:bg-neo-orange hover:text-black cursor-pointer text-center select-none"
                          title="Move to Team Blue"
                        >
                          {name} ⇄
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Category selection */}
            <div>
              <h2 className="text-2xl font-black uppercase mb-3 tracking-wide border-b-4 border-black pb-1.5">
                3. Choose Categories
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {categories.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.id);
                  return (
                    <div
                      key={cat.id}
                      onClick={() => toggleCategory(cat.id)}
                      className={`text-left p-3 rounded-xl border-4 transition-all flex flex-col justify-between cursor-pointer select-none ${
                        isSelected 
                          ? "bg-neo-orange text-black border-black shadow-neo translate-x-[2px] translate-y-[2px]" 
                          : "bg-white text-gray-400 border-gray-300 shadow-none"
                      }`}
                    >
                      <div className="flex justify-between items-center w-full mb-0.5">
                        <span className={`text-base font-black uppercase ${isSelected ? "text-black" : "text-gray-400"}`}>
                          {cat.label}
                        </span>
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>
                      <p className={`text-[10px] font-bold leading-tight ${isSelected ? "text-gray-800" : "text-gray-400"}`}>
                        {cat.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Timer Length */}
            <div>
              <h2 className="text-2xl font-black uppercase mb-3 tracking-wide border-b-4 border-black pb-1.5">
                4. Select Timer
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {[30, 45, 60].map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setTimerLength(len as 30 | 45 | 60)}
                    className={`py-2.5 border-4 rounded-xl font-black text-base uppercase transition-all cursor-pointer ${
                      timerLength === len
                        ? "bg-neo-blue text-white border-black shadow-neo translate-x-[2px] translate-y-[2px]"
                        : "bg-white border-black text-black hover:bg-gray-50"
                    }`}
                  >
                    {len} Seconds
                  </button>
                ))}
              </div>
            </div>

            {/* Win Condition */}
            <div>
              <h2 className="text-2xl font-black uppercase mb-3 tracking-wide border-b-4 border-black pb-1.5">
                5. Target Win
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "POINTS_15", label: "First to 15" },
                  { id: "POINTS_25", label: "First to 25" },
                  { id: "ROUNDS_5", label: "5 Rounds" },
                ].map((cond) => (
                  <button
                    key={cond.id}
                    type="button"
                    onClick={() => setWinCondition(cond.id as any)}
                    className={`py-3 px-1.5 border-4 rounded-xl font-black text-xs uppercase leading-tight transition-all cursor-pointer ${
                      winCondition === cond.id
                        ? "bg-neo-green text-black border-black shadow-neo translate-x-[2px] translate-y-[2px]"
                        : "bg-white border-black text-black hover:bg-gray-55"
                    }`}
                  >
                    {cond.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Start Game Action */}
        <div className="mt-12 flex flex-col items-center gap-6">
          <button
            onClick={handleStartGame}
            disabled={players.length < 3 || selectedCategories.length === 0}
            className={`w-full md:w-auto px-16 py-5 font-black text-2xl border-4 border-black rounded-2xl transition-all uppercase tracking-wider ${
              players.length >= 3 && selectedCategories.length > 0
                ? "bg-neo-green hover:bg-[#00E676] text-black shadow-neo-lg neo-btn-press cursor-pointer"
                : "bg-gray-300 text-gray-500 border-gray-400 shadow-none cursor-not-allowed"
            }`}
          >
            Start Charades
          </button>
        </div>
      </main>
    </div>
  );
}
