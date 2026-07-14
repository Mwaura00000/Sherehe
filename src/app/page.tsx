import Link from "next/link";
import { Flame, HelpCircle, Trophy, Sparkles, MessageCircle, Beer } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Top Banner Band */}
      <header className="bg-neo-purple border-b-4 border-black p-6 md:p-8 shadow-neo relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-neo-yellow opacity-10 rounded-full blur-2xl transform translate-x-10 -translate-y-10"></div>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-neo-yellow text-black font-black text-3xl md:text-4xl px-4 py-2 border-4 border-black rounded-xl shadow-neo rotate-[-2deg]">
              SHEREHE
            </div>
            <Sparkles className="w-8 h-8 text-neo-yellow fill-neo-yellow hidden md:block animate-bounce" />
          </div>
          <p className="text-white font-bold text-lg md:text-xl text-center md:text-right uppercase tracking-wider">
            Nairobi's Ultimate Pass-the-Phone Party Arena!
          </p>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-6xl mx-auto px-4 py-12 w-full">
        {/* Welcome Section */}
        <section className="bg-white border-4 border-black rounded-2xl p-8 mb-12 shadow-neo-lg text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 bg-neo-red border-r-4 border-b-4 border-black font-black text-xs text-white px-3 py-1 uppercase">
            Jambo!
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4 uppercase tracking-tight">
            Piga Sherehe na Watu Wako!
          </h1>
          <p className="text-lg md:text-xl font-bold text-gray-700 max-w-2xl mx-auto">
            Choose a game, gather your friends, and pass the phone around. 
            No logins, no setup stress — just vibes, drinks, and pure banter.
          </p>
        </section>

        {/* Game Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
          
          {/* TRUTH OR DARE - ACTIVE */}
          <div className="bg-white rounded-2xl border-4 border-black shadow-neo-lg overflow-hidden flex flex-col group transition-all duration-200 hover:-translate-y-1 hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
            {/* Card Header Illustration Area */}
            <div className="bg-neo-yellow p-8 flex items-center justify-center border-b-4 border-black relative overflow-hidden h-48">
              {/* Decorative background shapes */}
              <div className="absolute -top-10 -left-10 w-24 h-24 bg-white opacity-20 rounded-full border-4 border-dashed border-black"></div>
              
              {/* Custom SVG Illustration */}
              <div className="relative z-10 flex items-center justify-center gap-4">
                <div className="bg-neo-blue text-white p-4 border-4 border-black rounded-2xl shadow-neo rotate-[-8deg] flex items-center justify-center">
                  <HelpCircle className="w-12 h-12 stroke-[2.5]" />
                </div>
                <div className="bg-neo-red text-white p-4 border-4 border-black rounded-2xl shadow-neo rotate-[12deg] flex items-center justify-center">
                  <Flame className="w-12 h-12 stroke-[2.5] fill-neo-yellow" />
                </div>
              </div>
            </div>

            {/* Card Content Area */}
            <div className="p-6 flex flex-col justify-between flex-grow bg-white">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wide">
                    Truth or Dare
                  </h2>
                  <span className="bg-neo-green border-2 border-black font-black text-xs px-2.5 py-1 rounded-md uppercase">
                    Playable
                  </span>
                </div>
                <p className="text-gray-600 font-bold mb-6 text-sm md:text-base">
                  Spill Nairobi secrets or face crazy local dares! A classic pass-around style game with Kenyan-flavored prompts featuring Wild and Savage challenges.
                </p>
              </div>

              <Link 
                href="/truth-or-dare/setup" 
                className="block text-center bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 px-6 border-4 border-black rounded-2xl shadow-neo neo-btn-press cursor-pointer uppercase tracking-wider"
              >
                Let's Play
              </Link>
            </div>
          </div>

          {/* NEVER HAVE I EVER - ACTIVE */}
          <div className="bg-white rounded-2xl border-4 border-black shadow-neo-lg overflow-hidden flex flex-col group transition-all duration-200 hover:-translate-y-1 hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] bg-white">
            {/* Card Header Illustration Area */}
            <div className="bg-neo-orange p-8 flex items-center justify-center border-b-4 border-black relative overflow-hidden h-48">
              {/* Decorative background shapes */}
              <div className="absolute -top-10 -right-10 w-24 h-24 bg-white opacity-20 rounded-full border-4 border-dashed border-black"></div>
              
              {/* Custom SVG Illustration */}
              <div className="relative z-10 flex items-center justify-center gap-4">
                <div className="bg-white text-black p-4 border-4 border-black rounded-2xl shadow-neo rotate-[-8deg] flex items-center justify-center">
                  <Beer className="w-12 h-12 stroke-[2.5] text-neo-orange animate-pulse" />
                </div>
              </div>
            </div>

            {/* Card Content Area */}
            <div className="p-6 flex flex-col justify-between flex-grow bg-white">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wide">
                    Never Have I Ever
                  </h2>
                  <span className="bg-neo-green border-2 border-black font-black text-xs px-2.5 py-1 rounded-md uppercase">
                    Playable
                  </span>
                </div>
                <p className="text-gray-600 font-bold mb-6 text-sm md:text-base">
                  Reveal the wildest things your crew has or hasn't done. Tally up your drinks and see who has the most boundary-pushing stories!
                </p>
              </div>

              <Link 
                href="/never-have-i-ever/setup" 
                className="block text-center bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 px-6 border-4 border-black rounded-2xl shadow-neo neo-btn-press cursor-pointer uppercase tracking-wider"
              >
                Let's Play
              </Link>
            </div>
          </div>

          {/* CHARADES - ACTIVE */}
          <div className="bg-white rounded-2xl border-4 border-black shadow-neo-lg overflow-hidden flex flex-col group transition-all duration-200 hover:-translate-y-1 hover:shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] bg-white">
            {/* Card Header Illustration Area */}
            <div className="bg-neo-blue p-8 flex items-center justify-center border-b-4 border-black relative overflow-hidden h-48">
              <div className="relative z-10 flex items-center justify-center gap-4">
                <div className="bg-white p-4 border-4 border-black rounded-2xl shadow-neo rotate-[-5deg]">
                  <span className="text-xl font-black uppercase text-black">ACT 🎭</span>
                </div>
              </div>
            </div>

            {/* Card Content Area */}
            <div className="p-6 flex flex-col justify-between flex-grow">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wide">
                    Charades
                  </h2>
                  <span className="bg-neo-green border-2 border-black font-black text-xs px-2.5 py-1 rounded-md uppercase">
                    Playable
                  </span>
                </div>
                <p className="text-gray-600 font-bold mb-6 text-sm md:text-base">
                  Act it out! Mimic local celebs, Sheng phrases, Matatu routes, or popular Kenyan songs. No talking allowed, just wild gestures!
                </p>
              </div>

              <Link 
                href="/charades/setup" 
                className="block text-center bg-neo-green hover:bg-[#00E676] text-black font-black text-xl py-4 px-6 border-4 border-black rounded-2xl shadow-neo neo-btn-press cursor-pointer uppercase tracking-wider"
              >
                Let's Play
              </Link>
            </div>
          </div>

          {/* UNAJUA - COMING SOON */}
          <div className="bg-gray-100 rounded-2xl border-4 border-black shadow-neo-lg overflow-hidden flex flex-col relative grayscale opacity-70">
            <span className="coming-soon-ribbon">Soon</span>

            {/* Card Header Illustration Area */}
            <div className="bg-neo-red p-8 flex items-center justify-center border-b-4 border-black relative overflow-hidden h-48">
              <div className="relative z-10 flex items-center justify-center gap-4">
                <div className="bg-white p-4 border-4 border-black rounded-2xl shadow-neo rotate-[8deg]">
                  <MessageCircle className="w-12 h-12 stroke-[2.5] text-neo-red" />
                </div>
              </div>
            </div>

            {/* Card Content Area */}
            <div className="p-6 flex flex-col justify-between flex-grow">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wide text-gray-700">
                    Unajua (Trivia)
                  </h2>
                </div>
                <p className="text-gray-500 font-bold mb-6 text-sm md:text-base">
                  Test your Kenyan cultural IQ. From details about Kenyan history to local memes and Sheng translations.
                </p>
              </div>

              <button 
                disabled 
                className="w-full bg-gray-300 text-gray-500 font-black text-xl py-4 px-6 border-4 border-gray-400 rounded-2xl uppercase tracking-wider cursor-not-allowed"
              >
                Locked
              </button>
            </div>
          </div>

          {/* QUIZZES - COMING SOON */}
          <div className="bg-gray-100 rounded-2xl border-4 border-black shadow-neo-lg overflow-hidden flex flex-col relative grayscale opacity-70">
            <span className="coming-soon-ribbon">Soon</span>

            {/* Card Header Illustration Area */}
            <div className="bg-neo-purple p-8 flex items-center justify-center border-b-4 border-black relative overflow-hidden h-48">
              <div className="relative z-10 flex items-center justify-center gap-4">
                <div className="bg-white p-4 border-4 border-black rounded-2xl shadow-neo rotate-[-10deg]">
                  <Trophy className="w-12 h-12 stroke-[2.5] text-neo-purple" />
                </div>
              </div>
            </div>

            {/* Card Content Area */}
            <div className="p-6 flex flex-col justify-between flex-grow">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-2xl md:text-3xl font-black uppercase tracking-wide text-gray-700">
                    Quizzes
                  </h2>
                </div>
                <p className="text-gray-500 font-bold mb-6 text-sm md:text-base">
                  Competitive head-to-head quizzes. Buzz in and prove who is the ultimate sherehe host in the group.
                </p>
              </div>

              <button 
                disabled 
                className="w-full bg-gray-300 text-gray-500 font-black text-xl py-4 px-6 border-4 border-gray-400 rounded-2xl uppercase tracking-wider cursor-not-allowed"
              >
                Locked
              </button>
            </div>
          </div>

        </section>
      </main>

      {/* Footer */}
      <footer className="bg-black text-white text-center py-6 border-t-4 border-black">
        <p className="font-bold text-sm uppercase tracking-wider">
          © {new Date().getFullYear()} Sherehe. Made for Kenyan Parties.
        </p>
      </footer>
    </div>
  );
}
