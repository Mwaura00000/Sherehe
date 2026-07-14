"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, UserPlus, Trash2, ShieldAlert, Check } from "lucide-react";

export default function Setup() {
  const router = useRouter();
  
  // State
  const [players, setPlayers] = useState<string[]>([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [selectedLevels, setSelectedLevels] = useState<string[]>(["WILD", "SAVAGE"]);
  
  // Load from localStorage on mount if exists
  useEffect(() => {
    const storedPlayers = localStorage.getItem("sherehe_players");
    const storedLevels = localStorage.getItem("sherehe_levels");
    
    if (storedPlayers) {
      try {
        setPlayers(JSON.parse(storedPlayers));
      } catch (e) {
        console.error(e);
      }
    }
    if (storedLevels) {
      try {
        const parsed = JSON.parse(storedLevels);
        // Only keep WILD and SAVAGE values
        const valid = parsed.filter((l: string) => l === "WILD" || l === "SAVAGE");
        if (valid.length > 0) {
          setSelectedLevels(valid);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlayerName.trim();
    if (!name) return;
    
    if (players.includes(name)) {
      alert("Mchezaji tayari yuko kwa list! (Player already added)");
      return;
    }
    
    const updated = [...players, name];
    setPlayers(updated);
    localStorage.setItem("sherehe_players", JSON.stringify(updated));
    setNewPlayerName("");
  };

  const handleRemovePlayer = (index: number) => {
    const updated = players.filter((_, i) => i !== index);
    setPlayers(updated);
    localStorage.setItem("sherehe_players", JSON.stringify(updated));
  };

  const toggleLevel = (level: string) => {
    let updated: string[];
    if (selectedLevels.includes(level)) {
      if (selectedLevels.length === 1) return; // Keep at least one level active
      updated = selectedLevels.filter((l) => l !== level);
    } else {
      updated = [...selectedLevels, level];
    }
    setSelectedLevels(updated);
    localStorage.setItem("sherehe_levels", JSON.stringify(updated));
  };

  const handleStartGame = () => {
    if (players.length < 2) return;
    localStorage.setItem("sherehe_levels", JSON.stringify(selectedLevels));
    router.push("/truth-or-dare/play");
  };

  const spiceLevels = [
    { id: "WILD", label: "Wild", desc: "Risky secrets & bold dares", colorClass: "bg-neo-orange text-black border-neo-orange" },
    { id: "SAVAGE", label: "Savage", desc: "Warning: Friendships will be tested", colorClass: "bg-neo-red text-white border-neo-red" },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header Band */}
      <header className="bg-neo-yellow border-b-4 border-black p-5 shadow-neo flex justify-between items-center">
        <Link 
          href="/" 
          className="flex items-center gap-2 bg-white text-black font-black py-2 px-4 border-4 border-black rounded-xl shadow-neo neo-btn-press uppercase tracking-wider text-sm cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 stroke-[3]" />
          Home
        </Link>
        <div className="text-black font-black text-2xl uppercase tracking-wider rotate-[1deg]">
          SETUP ARENA
        </div>
        <div className="w-24 hidden md:block"></div>
      </header>

      {/* Main Form */}
      <main className="flex-grow max-w-4xl mx-auto px-4 py-8 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Column 1: Add Players */}
          <div className="bg-white border-4 border-black rounded-2xl p-6 shadow-neo-lg flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-black uppercase mb-4 tracking-wide border-b-4 border-black pb-2 flex justify-between items-center">
                <span>1. Add Crew</span>
                <span className="bg-neo-blue text-white text-xs px-2 py-0.5 border-2 border-black rounded-md">
                  {players.length} Players
                </span>
              </h2>

              {/* Player Add Form */}
              <form onSubmit={handleAddPlayer} className="flex gap-3 mb-6">
                <input 
                  type="text" 
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  placeholder="Enter name (e.g. Kamau, Mwende)" 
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
              <div className="flex flex-wrap gap-3 overflow-y-auto max-h-72 p-1">
                {players.length === 0 ? (
                  <div className="text-gray-400 font-bold py-8 text-center w-full border-4 border-dashed border-gray-300 rounded-xl">
                    No players yet. Add at least 2 to start!
                  </div>
                ) : (
                  players.map((name, index) => (
                    <div 
                      key={name}
                      className="bg-white border-4 border-black rounded-xl px-4 py-2 flex items-center gap-3 shadow-neo hover:translate-y-[-1px]"
                    >
                      <span className="font-extrabold text-lg">{name}</span>
                      <button 
                        type="button"
                        onClick={() => handleRemovePlayer(index)}
                        className="bg-neo-red border-2 border-black p-1 rounded-lg text-white hover:bg-red-600 transition-colors cursor-pointer"
                        title={`Remove ${name}`}
                      >
                        <Trash2 className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Hint */}
            {players.length > 0 && players.length < 2 && (
              <div className="bg-neo-orange/20 border-4 border-black rounded-xl p-3 mt-4 flex items-center gap-3">
                <ShieldAlert className="w-6 h-6 text-neo-orange shrink-0 stroke-[2.5]" />
                <p className="text-xs font-bold text-black leading-tight">
                  Unahitaji wachezaji wawili au zaidi kuanza game! Add 1 more player.
                </p>
              </div>
            )}
          </div>

          {/* Column 2: Spice Level */}
          <div className="bg-white border-4 border-black rounded-2xl p-6 shadow-neo-lg flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-black uppercase mb-4 tracking-wide border-b-4 border-black pb-2">
                2. Select Spice
              </h2>

              <div className="grid grid-cols-1 gap-4">
                {spiceLevels.map((lvl) => {
                  const isSelected = selectedLevels.includes(lvl.id);
                  return (
                    <div
                      key={lvl.id}
                      onClick={() => toggleLevel(lvl.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          toggleLevel(lvl.id);
                        }
                      }}
                      className={`text-left p-4 rounded-xl border-4 transition-all flex flex-col justify-between cursor-pointer select-none ${
                        isSelected 
                          ? `${lvl.colorClass} border-black shadow-neo translate-x-[2px] translate-y-[2px]` 
                          : "bg-white text-gray-400 border-gray-300 shadow-none"
                      }`}
                    >
                      <div className="flex justify-between items-center w-full mb-1">
                        <span className={`text-xl font-black uppercase ${isSelected ? "text-black" : "text-gray-400"}`}>
                          {lvl.label}
                        </span>
                        {isSelected ? (
                          <span className="bg-black text-white text-[10px] font-black px-2 py-0.5 border-2 border-white rounded uppercase flex items-center gap-1 shadow-neo-sm">
                            <Check className="w-3 h-3 stroke-[3]" /> Active
                          </span>
                        ) : (
                          <span className="bg-gray-200 text-gray-400 text-[10px] font-bold px-2 py-0.5 border-2 border-gray-300 rounded uppercase">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className={`text-xs font-bold ${isSelected ? "text-gray-800" : "text-gray-400"}`}>
                        {lvl.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Start Game Action */}
        <div className="mt-12 flex flex-col items-center gap-6">
          <button
            onClick={handleStartGame}
            disabled={players.length < 2}
            className={`w-full md:w-auto px-12 py-5 font-black text-2xl border-4 border-black rounded-2xl transition-all uppercase tracking-wider ${
              players.length >= 2
                ? "bg-neo-green hover:bg-[#00E676] text-black shadow-neo-lg neo-btn-press cursor-pointer"
                : "bg-gray-300 text-gray-500 border-gray-400 shadow-none cursor-not-allowed"
            }`}
          >
            Start Game
          </button>

          {/* Warning disclaimer footer */}
          <p className="text-center font-black text-xs md:text-sm text-gray-500 uppercase tracking-widest max-w-md">
            Play responsibly — keep water nearby and know your limits!
          </p>
        </div>
      </main>
    </div>
  );
}
