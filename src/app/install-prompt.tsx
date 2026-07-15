"use client";

import { useState, useEffect } from "react";
import { X, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Don't show if already in standalone app view
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    ) {
      setShowPrompt(false);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setShowPrompt(false);
    }
  };

  if (!showPrompt) return null;

  return (
    <div className="bg-neo-yellow border-b-4 border-black px-6 py-3.5 flex flex-col sm:flex-row justify-between items-center gap-3 shadow-neo relative z-50">
      <div className="flex items-center gap-2.5">
        <div className="bg-black text-white p-2 border-2 border-black rounded-lg">
          <Smartphone className="w-5 h-5" />
        </div>
        <p className="text-black font-black uppercase text-xs sm:text-sm tracking-wide text-center sm:text-left leading-tight">
          Play offline! Install <span className="underline">Sherehe App</span> to your home screen.
        </p>
      </div>
      
      <div className="flex items-center gap-3 w-full sm:w-auto">
        <button
          onClick={handleInstallClick}
          className="flex-grow sm:flex-grow-0 bg-neo-green hover:bg-[#00E676] text-black font-black text-xs sm:text-sm py-2 px-6 border-2 border-black rounded-lg shadow-neo-sm neo-btn-press uppercase tracking-wider cursor-pointer"
        >
          Install App 📱
        </button>
        <button
          onClick={() => setShowPrompt(false)}
          className="bg-white hover:bg-gray-100 text-black border-2 border-black p-2 rounded-lg cursor-pointer"
          title="Dismiss"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}
