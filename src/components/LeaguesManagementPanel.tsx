import React, { useState } from 'react';
import { getCustomLeagues, saveCustomLeague, deleteCustomLeague, LEAGUE_LOGOS_MAP, getLeagueLogoUrl } from '../utils/logoUtils';
import { Award, Plus, Trash2, Check, AlertCircle, Sparkles, HelpCircle } from 'lucide-react';

export const LeaguesManagementPanel: React.FC = () => {
  const [customLeagues, setCustomLeagues] = useState<Record<string, string>>(() => getCustomLeagues());
  const [leagueName, setLeagueName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [testLogoUrl, setTestLogoUrl] = useState('');
  const [testError, setTestError] = useState(false);
  
  // Real-time track render failures for both custom and default logos
  const [customImageErrors, setCustomImageErrors] = useState<Record<string, boolean>>({});
  const [defaultImageErrors, setDefaultImageErrors] = useState<Record<string, boolean>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueName.trim()) {
      setErrorMsg('Veuillez entrer un nom de championnat.');
      return;
    }
    if (!logoUrl.trim()) {
      setErrorMsg('Veuillez entrer un lien d\'image valide (URL).');
      return;
    }
    
    saveCustomLeague(leagueName, logoUrl);
    
    // Clear image error cache for this clean key so it attempts a fresh reload
    const cleanKey = leagueName.trim().toLowerCase()
      .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    setCustomImageErrors(prev => ({ ...prev, [cleanKey]: false }));
    setDefaultImageErrors(prev => ({ ...prev, [cleanKey]: false }));
    
    // Refresh local lists
    setCustomLeagues(getCustomLeagues());
    
    setSuccessMsg(`Championnat "${leagueName}" enregistré avec succès !`);
    setLeagueName('');
    setLogoUrl('');
    setErrorMsg('');
    setTestLogoUrl('');
    setTestError(false);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDelete = (cleanKey: string) => {
    deleteCustomLeague(cleanKey);
    
    // Clear image error flags
    setCustomImageErrors(prev => ({ ...prev, [cleanKey]: false }));
    setDefaultImageErrors(prev => ({ ...prev, [cleanKey]: false }));
    
    // Update local storage representation in state
    setCustomLeagues(getCustomLeagues());
  };

  const handleCustomizeDefault = (name: string, defaultUrl: string) => {
    setLeagueName(name);
    // If user has a custom logo, populate it instead of default url
    const currentCustom = getLeagueLogoUrl(name);
    const useUrl = currentCustom && currentCustom !== defaultUrl ? currentCustom : defaultUrl;
    setLogoUrl(useUrl);
    setTestLogoUrl(useUrl);
    setTestError(false);
    setErrorMsg('');
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  // Group and deduplicate the list of custom entries
  const customList = Object.entries(customLeagues).reduce((acc, [key, val]) => {
    const cleanKey = key.trim().toLowerCase()
      .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanKey) return acc;
    
    const existing = acc.find(item => item.cleanKey === cleanKey);
    const hasUppercase = /[A-Z]/.test(key);
    
    if (!existing) {
      acc.push({
        displayName: key.toLowerCase() === key ? (key.charAt(0).toUpperCase() + key.slice(1)) : key,
        cleanKey,
        logoUrl: val as string
      });
    } else if (hasUppercase && existing.displayName.toLowerCase() === existing.displayName) {
      existing.displayName = key;
    }
    return acc;
  }, [] as { displayName: string; cleanKey: string; logoUrl: string }[]);

  const defaultLeagues = [
    { displayName: 'Premier League (Angleterre)', key: 'premier league', val: LEAGUE_LOGOS_MAP['premier league'] },
    { displayName: 'Ligue 1 (France)', key: 'ligue 1', val: LEAGUE_LOGOS_MAP['ligue 1'] },
    { displayName: 'La Liga (Espagne)', key: 'la liga', val: LEAGUE_LOGOS_MAP['la liga'] },
    { displayName: 'Serie A (Italie)', key: 'serie a', val: LEAGUE_LOGOS_MAP['serie a'] },
    { displayName: 'Bundesliga (Allemagne)', key: 'bundesliga', val: LEAGUE_LOGOS_MAP['bundesliga'] },
    { displayName: 'Ligue 2 (France)', key: 'ligue 2', val: LEAGUE_LOGOS_MAP['ligue 2'] },
    { displayName: 'Champions League', key: 'champions league', val: LEAGUE_LOGOS_MAP['champions league'] },
    { displayName: 'Europa League', key: 'europa league', val: LEAGUE_LOGOS_MAP['europa league'] },
    { displayName: 'NBA (USA)', key: 'nba', val: LEAGUE_LOGOS_MAP['nba'] },
    { displayName: 'Euroleague (Basketball)', key: 'euroleague', val: LEAGUE_LOGOS_MAP['euroleague'] },
    { displayName: 'Coupe du Monde (World Cup)', key: 'world cup', val: LEAGUE_LOGOS_MAP['world cup'] },
    { displayName: 'Euro (Championnat)', key: 'euro', val: LEAGUE_LOGOS_MAP['euro'] },
    { displayName: 'MLS (USA)', key: 'mls', val: LEAGUE_LOGOS_MAP['mls'] },
    { displayName: 'Saudi Pro League', key: 'saudi pro league', val: LEAGUE_LOGOS_MAP['saudi pro league'] }
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 3-Bullet craft design summary header */}
      <div className="bg-[#111] border border-[#222] p-4 rounded-lg">
        <h2 className="text-[#f7c600] text-sm font-mono font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
          <Award size={16} />
          <span>Gestionnaire des Logos de Championnats</span>
        </h2>
        <p className="text-[11px] text-gray-400 font-mono leading-relaxed">
          Permet de mapper n'importe quel nom de ligue de vos tickets de paris (ex: "Ligue 1 France", "NBA") à une icône d'image haute-définition personnalisée.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: FORM & CUSTOM LIST */}
        <div className="lg:col-span-7 space-y-6">
          {/* Add custom logo card */}
          <div className="bg-[#111] border border-[#222] rounded-lg p-5">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Plus size={14} className="text-[#f7c600]" />
              <span>Associer un Logo de Championnat</span>
            </h3>

            {successMsg && (
              <div className="mb-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs px-3 py-2 rounded flex items-center gap-2 font-mono">
                <Check size={14} />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-3 py-2 rounded flex items-center gap-2 font-mono">
                <AlertCircle size={14} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-[9px] text-gray-400 uppercase tracking-wider mb-1 font-mono">
                  Nom du Championnat (ex: Ligue 1 France, NBA, World Cup...) :
                </label>
                <input
                  type="text"
                  value={leagueName}
                  onChange={(e) => setLeagueName(e.target.value)}
                  placeholder="ex: Ligue 1 France"
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                />
                <p className="text-[9px] text-gray-500 mt-1 font-mono">
                  Le système normalise la casse et ignore la ponctuation lors de l'affichage de vos tickets.
                </p>
              </div>

              <div>
                <label className="block text-[9px] text-gray-400 uppercase tracking-wider mb-1 font-mono">
                  Adresse (URL) de l'image du Logo :
                </label>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    setTestLogoUrl(e.target.value);
                    setTestError(false);
                  }}
                  placeholder="https://upload.wikimedia.org/.../logo.png"
                  className="w-full text-xs bg-black border border-[#222] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600] font-mono"
                />
              </div>

              {/* LIVE TICKET LOGO PREVIEW */}
              {testLogoUrl && (
                <div className="bg-black/40 border border-[#222] p-3 rounded flex items-center gap-4">
                  <span className="text-[9px] font-mono uppercase text-gray-500">Aperçu :</span>
                  <div className="bg-[#1a1a1a] p-2 rounded border border-[#2d2d2d] flex items-center justify-center w-12 h-12 shrink-0">
                    {!testError ? (
                      <img
                        src={testLogoUrl}
                        alt="Test"
                        onError={() => setTestError(true)}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 object-contain"
                      />
                    ) : (
                      <div className="bg-[#f7c600]/10 rounded border border-[#f7c600]/30 w-8 h-8 flex items-center justify-center">
                        <Award className="w-5 h-5 text-[#f7c600]" />
                      </div>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-gray-400">
                    {testError ? (
                      <span className="text-red-400">Image inaccessible ou nécessite un fallback de base (coupe).</span>
                    ) : (
                      <span className="text-emerald-400">Image chargée de manière stable avec succès.</span>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#f7c600] hover:bg-[#f7c600]/95 text-black font-mono font-bold text-xs py-2 rounded flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Enregistrer le Logo</span>
              </button>
            </form>
          </div>

          {/* Registered Custom Logos List */}
          <div className="bg-[#111] border border-[#222] rounded-lg p-5">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Sparkles size={14} className="text-amber-400" />
              <span>Vos Logos Enregistrés ({customList.length})</span>
            </h3>

            {customList.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-mono">
                Aucun logo de championnat personnalisé enregistré pour le moment.
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
                {customList.map((item) => {
                  const hasError = customImageErrors[item.cleanKey];
                  return (
                    <div
                      key={item.cleanKey}
                      className="flex items-center justify-between bg-black p-3 rounded border border-[#222] hover:border-[#333] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="bg-[#111] p-1 rounded border border-[#222] w-8 h-8 flex items-center justify-center shrink-0">
                          {!hasError ? (
                            <img
                              src={item.logoUrl}
                              alt={item.displayName}
                              referrerPolicy="no-referrer"
                              className="w-6 h-6 object-contain"
                              onError={() => {
                                setCustomImageErrors(prev => ({ ...prev, [item.cleanKey]: true }));
                              }}
                            />
                          ) : (
                            <div className="w-6 h-6 flex items-center justify-center bg-[#f7c600]/10 rounded border border-[#f7c600]/20">
                              <Award className="w-3.5 h-3.5 text-[#f7c600]" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate font-mono">{item.displayName}</p>
                          <p className="text-[8px] text-gray-500 truncate font-mono max-w-[200px] sm:max-w-xs">{item.logoUrl}</p>
                        </div>
                      </div>
                      {confirmDeleteKey === item.cleanKey ? (
                        <div className="flex items-center gap-1 shrink-0 animate-fadeIn">
                          <button
                            onClick={() => {
                              handleDelete(item.cleanKey);
                              setConfirmDeleteKey(null);
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white font-mono text-[9px] font-bold px-2 py-1 rounded transition cursor-pointer"
                          >
                            Confirmer
                          </button>
                          <button
                            onClick={() => setConfirmDeleteKey(null)}
                            className="bg-[#222] hover:bg-[#333] text-gray-400 font-mono text-[9px] font-bold px-2 py-1 rounded transition cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteKey(item.cleanKey)}
                          className="text-gray-500 hover:text-red-500 p-1.5 rounded hover:bg-white/5 transition cursor-pointer shrink-0"
                          title="Supprimer ce logo"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: REFERENCE INDEX DEFAULT LEAGUES */}
        <div className="lg:col-span-5">
          <div className="bg-[#111] border border-[#222] rounded-lg p-5">
            <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <HelpCircle size={14} className="text-[#f7c600]" />
              <span>Aide / Championnats par Défaut</span>
            </h3>
            <p className="text-[10px] text-gray-400 font-mono mb-4 leading-relaxed">
              Le système intègre déjà des logos automatiques de haute-qualité pour les championnats officiels listés ci-dessous. Vous pouvez cliquer sur "Personnaliser" pour les écraser avec vos propres liens d'images.
            </p>

            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1 scrollbar-thin">
              {defaultLeagues.map((item) => {
                // Dynamically fetch custom url if user customized this default league name!
                const activeLogoUrl = getLeagueLogoUrl(item.key) || item.val;
                const hasDefaultError = defaultImageErrors[item.key];
                
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between bg-black/40 p-2.5 rounded border border-transparent hover:border-[#222] transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="bg-black/60 p-1 rounded w-7 h-7 flex items-center justify-center shrink-0">
                        {!hasDefaultError && activeLogoUrl ? (
                          <img
                            src={activeLogoUrl}
                            alt={item.key}
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 object-contain"
                            onError={() => {
                              setDefaultImageErrors(prev => ({ ...prev, [item.key]: true }));
                            }}
                          />
                        ) : (
                          <Award size={14} className="text-[#f7c600]" />
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-gray-300 capitalize truncate">{item.displayName}</span>
                    </div>
                    <button
                      onClick={() => handleCustomizeDefault(item.key, item.val)}
                      className="text-[9px] font-mono text-[#f7c600] bg-[#f7c600]/10 hover:bg-[#f7c600]/25 px-2 py-1 rounded transition whitespace-nowrap cursor-pointer"
                    >
                      Personnaliser
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
