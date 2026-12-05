import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-2 rounded-xl bg-[#151518] hover:bg-[#1e1e24] border border-[#fbbf24]/50 px-3.5 py-2 text-[11.5px] font-extrabold text-[#ffcc4d] transition cursor-pointer shadow-sm"
      >
        <Download size={14} />
        <span>Installer l’application</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#151518] hover:bg-[#1e1e24] border border-[#fbbf24]/50 px-3.5 py-2 text-[11.5px] font-extrabold text-[#ffcc4d] transition cursor-pointer shadow-sm"
        >
          <Smartphone size={14} />
          <span>Installer sur iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#151518] border border-[#2d2d35] p-5 shadow-2xl space-y-3 text-left">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-extrabold text-white">Installer sur iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Fermer"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="text-[12.5px] text-zinc-300 leading-relaxed">
                1. Appuyez sur le bouton <strong className="text-white">Partager</strong> dans Safari (carré avec flèche vers le haut).
                <br />
                2. Faites défiler puis appuyez sur <strong className="text-[#ffcc4d]">Sur l’écran d’accueil</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#ffcc4d] hover:bg-[#ffd86a] py-2.5 text-[12px] font-black text-black cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
