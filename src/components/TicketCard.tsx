import React, { useEffect, useRef, useState } from 'react';
import { Pick, SportAgent } from '../types';
import { DualTeamLogos } from './DualTeamLogos';
import { LeagueBadge } from './LeagueBadge';
import { UsSportIcon } from './UsSportIcon';
import { VipBadgeIcon } from './VipBadgeIcon';
import { PublicBadgeIcon } from './PublicBadgeIcon';
import { classifyPickSport, getSelectionSportEmoji } from '../utils/sportUtils';
import { getSpaceMeta } from '../utils/pickDisplay';
import { Lock, Maximize2, X } from 'lucide-react';

interface TicketCardProps {
  pick: Pick;
  agents: SportAgent[];
  isVipUser: boolean;
  isAnalysisExpanded: boolean;
  onToggleAnalysis: (id: string) => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  showUniverseMeta?: boolean;
}

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function teamMatchesBet(target: string, teamRaw: string): boolean {
  const t = normalizeText(target);
  const team = normalizeText(teamRaw);
  if (!t || !team) return false;
  if (t === team || t.includes(team) || team.includes(t)) return true;
  // Compare significant words (>= 4 chars)
  const teamWords = team.split(/\s+/).filter((w) => w.length >= 4);
  if (teamWords.length > 0 && teamWords.some((w) => t.includes(w))) return true;
  return false;
}

function formatCompactBetLabel(betType: string, matchName?: string): string {
  if (!betType) return betType;
  const cleanBet = betType.trim();
  const normBet = normalizeText(cleanBet);

  // Match "Match nul" / "Nul"
  if (normBet === 'match nul' || normBet === 'nul') {
    return 'N';
  }

  // Extract home & away teams from matchName to map "Victoire <Team>" -> "1" or "2"
  if (matchName) {
    const cleanedMatch = matchName
      .replace(/[\u{1F300}-\u{1FAFF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F1E6}-\u{1F1FF}]/gu, '')
      .trim();
    const parts = cleanedMatch.split(/\s+(?:vs|VS|vS|Vs)\s*|\s*(?:vs|VS|vS|Vs)\s+|\s+[-+@]\s+/i);
    if (parts.length >= 2) {
      const team1 = parts[0].trim();
      const team2 = parts[1].trim();
      const winPrefixMatch = cleanBet.match(/^(?:victoire\s+(?:de\s+|du\s+|des\s+|d')?|win\s+)(.+)$/i);
      const winSuffixMatch = cleanBet.match(/^(.+?)\s+(?:gagne|win|l'emporte|vainqueur)$/i);
      const candidate = winPrefixMatch?.[1] || winSuffixMatch?.[1];
      if (candidate) {
        if (teamMatchesBet(candidate, team1) && !teamMatchesBet(candidate, team2)) return '1';
        if (teamMatchesBet(candidate, team2) && !teamMatchesBet(candidate, team1)) return '2';
      }
    }
  }

  return cleanBet;
}

function renderStatusDot(state: 'win' | 'loss' | 'void' | 'pending') {
  if (state === 'win') {
    return (
      <span
        aria-label="Gagné"
        className="w-[18px] h-[18px] rounded-full bg-[#34d399] text-[#0e0e11] flex items-center justify-center text-[10px] font-black shrink-0"
      >
        ✓
      </span>
    );
  }
  if (state === 'loss') {
    return (
      <span
        aria-label="Perdu"
        className="w-[18px] h-[18px] rounded-full bg-[#f87171] text-[#0e0e11] flex items-center justify-center text-[10px] font-black shrink-0"
      >
        ✗
      </span>
    );
  }
  if (state === 'void') {
    return (
      <span
        aria-label="Remboursé"
        className="w-[18px] h-[18px] rounded-full bg-[#94a3b8] text-[#0e0e11] flex items-center justify-center text-[11px] font-black shrink-0"
      >
        =
      </span>
    );
  }
  return (
    <span
      aria-label="En cours"
      className="w-[18px] h-[18px] rounded-full border-2 border-[#fbbf24] bg-transparent shrink-0"
    />
  );
}

export const TicketCard: React.FC<TicketCardProps> = ({
  pick: p,
  agents,
  isVipUser,
  isAnalysisExpanded,
  onToggleAnalysis,
  onOpenLogin,
  onOpenRegister,
  showUniverseMeta = false,
}) => {
  const sLabel = classifyPickSport(p);
  const rawStatus = (p.status as string) || 'pending';
  const isWin = rawStatus === 'win' || rawStatus === 'won';
  const isLose = rawStatus === 'loss' || rawStatus === 'lost';
  const isVoid = rawStatus === 'void' || rawStatus === 'refunded';
  const isPending = !isWin && !isLose && !isVoid;

  const statusState: 'win' | 'loss' | 'void' | 'pending' = isWin
    ? 'win'
    : isLose
    ? 'loss'
    : isVoid
    ? 'void'
    : 'pending';

  const stateColor = isWin
    ? '#34d399'
    : isLose
    ? '#f87171'
    : isVoid
    ? '#94a3b8'
    : '#fbbf24';

  const statusLabel = isWin
    ? 'GAGNÉ'
    : isLose
    ? 'PERDU'
    : isVoid
    ? 'REMBOURSÉ'
    : 'EN COURS';

  const profitVal = isWin
    ? parseFloat((p.stakeUnits * (p.odds - 1)).toFixed(2))
    : isLose
    ? -p.stakeUnits
    : 0;

  const dateObj = p.dateTime ? new Date(p.dateTime) : null;
  const dateStr =
    dateObj && !isNaN(dateObj.getTime())
      ? dateObj.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      : '';
  const timeStr =
    dateObj && !isNaN(dateObj.getTime())
      ? dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : '20:00';

  const isCombine = p.pickType === 'combiné' && p.selections && p.selections.length > 0;
  const isPersoTicket = Boolean(p.imageUrl || p.pickType === 'perso' || p.ticketTitle);
  const spaceMeta = getSpaceMeta(p.isPublic);
  const isPublic = p.isPublic === true;
  const isLocked = !isPublic && isPending && !isVipUser;

  // For Ticket Image (2.7) overflow detection + fullscreen modal
  const imgBoxRef = useRef<HTMLDivElement | null>(null);
  const imgElRef = useRef<HTMLImageElement | null>(null);
  const [isImageOverflowing, setIsImageOverflowing] = useState(false);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);

  const checkImageOverflow = () => {
    if (!imgBoxRef.current || !imgElRef.current) return;
    const boxH = imgBoxRef.current.clientHeight;
    const imgH = imgElRef.current.clientHeight;
    setIsImageOverflowing(imgH > boxH + 4);
  };

  useEffect(() => {
    if (!p.imageUrl || isLocked) return;
    const handleResize = () => checkImageOverflow();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [p.imageUrl, isLocked]);

  const hasAnalysis = isPending && Boolean(p.analysis && p.analysis.trim().length > 0);
  const compactBetLabel = formatCompactBetLabel(p.betType, p.matchName);

  return (
    <>
      <div className="relative overflow-hidden rounded-[14px] bg-[#151518] border border-[#27272c] pl-[16px] pr-[14px] py-[12px] md:pl-[20px] md:pr-[16px] md:py-[14px] shadow-[0_6px_16px_rgba(0,0,0,0.35)] flex flex-col gap-[8px] min-w-0">
        {/* Barre de couleur 4px sur le bord gauche selon l'état */}
        <div
          aria-hidden="true"
          style={{ backgroundColor: stateColor }}
          className="absolute inset-y-0 left-0 w-[4px]"
        />

        {/* PUBLICATION META SI UNIVERS HISTORIQUE */}
        {showUniverseMeta && (
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#27272c] flex-wrap">
            <span className="mono text-[11px] text-[#c3ccdb] font-semibold flex items-center gap-1.5">
              <span>🕒</span>
              <span>
                Publié le {dateStr || '--/--'} à {timeStr}
              </span>
            </span>
            <span
              className={`mono text-[11px] px-2 py-0.5 rounded-md border font-bold ${
                isPersoTicket
                  ? 'bg-[#fbbf24]/15 border-[#fbbf24]/40 text-[#fbbf24]'
                  : 'bg-[#0e0e11] border-[#27272c] text-[#c3ccdb]'
              }`}
            >
              {isPersoTicket ? '🎟️ Ticket perso' : '🎫 Ticket'}
            </span>
          </div>
        )}

        {/* EN-TÊTE COMPACT */}
        <div className="flex flex-col gap-[6px] min-w-0">
          {/* Ligne 1 : Icône sport, Compétition, Date, Heure à gauche ; Résultat à droite */}
          <div className="flex items-center justify-between gap-2 flex-wrap min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap min-w-0 text-[11.5px] sm:text-[12px] font-bold text-[#c3ccdb]">
              {sLabel === 'Foot' ? (
                <span title="Football" className="text-[13px] leading-none shrink-0">⚽️</span>
              ) : sLabel === 'Basket' ? (
                <span title="Basketball" className="text-[13px] leading-none shrink-0">🏀</span>
              ) : sLabel === 'Tennis' ? (
                <span title="Tennis" className="text-[13px] leading-none shrink-0">🎾</span>
              ) : p.sport && ['hockey', 'boxe', 'mma', 'boxe_mma', 'rugby', 'nfl', 'mlb'].includes(p.sport) ? (
                <span title={sLabel} className="text-[13px] leading-none shrink-0">
                  {getSelectionSportEmoji(p.sport)}
                </span>
              ) : (
                <UsSportIcon size="sm" title="Sport US / Multisport" />
              )}
              <span className="text-[#9aa7bd]">•</span>
              {isLocked ? (
                <span className="inline-flex items-center gap-1 text-[#fbbf24]">
                  <Lock size={11} />
                  <span>Contenu VIP</span>
                </span>
              ) : isPersoTicket ? (
                <span className="text-[#e8edf5] break-words">
                  {p.ticketTitle || `Ticket perso ${spaceMeta.name}`}
                </span>
              ) : isCombine ? (
                <span className="text-[#e8edf5]">
                  COMBINÉ ({p.selections!.length} MATCHS)
                </span>
              ) : (
                <LeagueBadge
                  leagueName={p.league || 'LIGUE'}
                  size={18}
                  className="text-[11.5px] sm:text-[12px] font-bold text-[#c3ccdb]"
                />
              )}
              {dateStr && (
                <>
                  <span className="text-[#9aa7bd]">•</span>
                  <span className="mono">{dateStr}</span>
                </>
              )}
              <span className="text-[#9aa7bd]">•</span>
              <span className="mono">{timeStr}</span>
            </div>

            {/* Badge Résultat à droite */}
            <span
              style={{
                backgroundColor: `${stateColor}1f`,
                borderColor: stateColor,
                color: stateColor,
              }}
              className="text-[11px] font-bold px-2 py-0.5 rounded-[7px] border uppercase tracking-wide shrink-0 mono"
            >
              {statusLabel}
            </span>
          </div>

          {/* Ligne 2 : Badge PUBLIC ou VIP (+ TICKET PERSO si ticket image) */}
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {isPublic ? (
              <PublicBadgeIcon size="pc" />
            ) : (
              <VipBadgeIcon size="pc" borderless />
            )}

            {isPersoTicket && (
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[7px] border bg-[#0e0e11] border-[#27272c] text-[#c3ccdb] mono">
                TICKET PERSO
              </span>
            )}
          </div>
        </div>

        {/* CORPS DU TICKET */}
        {isLocked ? (
          <div
            role="button"
            tabIndex={0}
            onClick={onOpenRegister}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenRegister();
              }
            }}
            className="rounded-[12px] bg-[#0e0e11] border border-[#fbbf24]/40 hover:border-[#fbbf24]/70 p-4 flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer transition"
          >
            <div className="h-9 w-9 rounded-full bg-[#fbbf24]/15 border border-[#fbbf24]/40 flex items-center justify-center text-[#fbbf24]">
              <Lock size={16} />
            </div>
            <p className="text-[14px] font-extrabold text-[#fbbf24] tracking-wide">
              Pari réservé aux membres VIP
            </p>
            <p className="text-[13px] text-[#c3ccdb] max-w-sm leading-relaxed">
              Le détail de ce pari est réservé et accessible depuis l&apos;espace VIP.
            </p>
            <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1 w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenLogin();
                }}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] text-[13px] font-bold transition cursor-pointer"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenRegister();
                }}
                className="min-h-[44px] px-4 rounded-[10px] bg-[#fbbf24] hover:bg-[#fcd34d] text-[#0e0e11] text-[13px] font-black transition cursor-pointer shadow-sm"
              >
                Accès VIP
              </button>
            </div>
          </div>
        ) : p.imageUrl ? (
          /* 2.7 TICKET IMAGE */
          <div className="flex flex-col gap-[12px] min-w-0">
            <div
              ref={imgBoxRef}
              className="relative w-full rounded-[12px] border border-[#27272c] bg-black overflow-hidden max-h-[260px] md:max-h-[320px]"
            >
              <img
                ref={imgElRef}
                src={p.imageUrl}
                alt={p.matchName || p.ticketTitle || 'Ticket perso'}
                loading="lazy"
                onLoad={checkImageOverflow}
                className="w-full h-auto object-contain block mx-auto select-none"
              />
              {isImageOverflowing && (
                <div className="absolute inset-x-0 bottom-0 pt-10 pb-2.5 px-3 bg-gradient-to-t from-[#0e0e11] via-[#0e0e11]/85 to-transparent flex justify-center">
                  <button
                    type="button"
                    onClick={() => setIsFullscreenOpen(true)}
                    className="min-h-[44px] md:min-h-[40px] px-4 py-2 rounded-[10px] bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] text-[13px] font-bold flex items-center gap-2 shadow-lg transition cursor-pointer"
                  >
                    <Maximize2 size={14} />
                    <span>Voir le ticket en entier</span>
                  </button>
                </div>
              )}
            </div>
            {!isImageOverflowing && (
              <button
                type="button"
                onClick={() => setIsFullscreenOpen(true)}
                className="self-center min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#27272c] text-[#c3ccdb] hover:text-[#e8edf5] text-[12px] font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Maximize2 size={13} />
                <span>Agrandir le ticket</span>
              </button>
            )}
          </div>
        ) : isCombine ? (
          /* COMBINÉ COMPACT */
          <div className="rounded-[10px] bg-[#0e0e11] border border-[#27272c] px-[10px] py-[8px] divide-y divide-[#27272c] min-w-0">
            {p.selections!.map((sel, idx) => {
              const selRaw = (sel.status as string) || 'pending';
              const isSelWin = selRaw === 'win' || selRaw === 'won';
              const isSelLoss = selRaw === 'loss' || selRaw === 'lost';
              const isSelVoid = selRaw === 'void' || selRaw === 'refunded';
              const selState: 'win' | 'loss' | 'void' | 'pending' = isSelWin
                ? 'win'
                : isSelLoss
                ? 'loss'
                : isSelVoid
                ? 'void'
                : 'pending';

              const selDateStr = sel.dateTime
                ? new Date(sel.dateTime).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
                : dateStr;
              const selTimeStr = sel.dateTime
                ? new Date(sel.dateTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                : '';
              const selDateTimeDisplay =
                selDateStr && selTimeStr ? `${selDateStr} • ${selTimeStr}` : selTimeStr || selDateStr;
              const compactSelBet = formatCompactBetLabel(sel.betType, sel.matchName);

              return (
                <div key={idx} className="py-2 first:pt-0 last:pb-0 space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between text-[11px] text-[#c3ccdb] gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="shrink-0 text-[12px] leading-none" aria-hidden="true">
                        {getSelectionSportEmoji(sel.sport || p.sport)}
                      </span>
                      <LeagueBadge
                        leagueName={sel.league || p.league || 'Ligue'}
                        size={17}
                        className="font-bold text-[#c3ccdb]"
                      />
                      {selDateTimeDisplay && (
                        <>
                          <span className="text-[#9aa7bd]">•</span>
                          <span className="mono text-[#c3ccdb]">{selDateTimeDisplay}</span>
                        </>
                      )}
                    </div>
                    <span className="mono text-[#fbbf24] font-bold text-[11.5px] shrink-0">
                      Cote {sel.odds.toFixed(2)}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <DualTeamLogos
                      matchName={sel.matchName}
                      variant="ticket"
                      sport={sel.sport || p.sport}
                      textClassName="font-extrabold text-[#d5deec] text-[13px]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-x-2 gap-y-1 flex-wrap min-w-0">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="mt-1 shrink-0">{renderStatusDot(selState)}</span>
                      <div className="flex flex-col items-start gap-1 min-w-0 flex-1">
                        {compactSelBet
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean)
                          .map((line, lIdx) => (
                            <span
                              key={lIdx}
                              className="inline-block max-w-full rounded-[7px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.68),0_1px_0_rgba(255,255,255,0.03)] px-2.5 py-1 text-[12.5px] font-bold text-[#cbd5e1] break-words"
                            >
                              {line}
                            </span>
                          ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] text-[#9aa7bd]">Score</span>
                      <span className="mono text-[13px] font-bold text-[#cbd5e1]">
                        {sel.score && sel.score.trim() ? sel.score : '- -'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* PARI SIMPLE COMPACT */
          <div className="flex flex-col gap-[6px] min-w-0">
            <div className="py-0.5 min-w-0">
              <DualTeamLogos
                matchName={p.matchName}
                variant="ticket"
                sport={p.sport}
                textClassName="font-extrabold text-[#d5deec] text-[13px]"
              />
            </div>

            <div className="flex items-center justify-between gap-x-2 gap-y-1.5 flex-wrap min-w-0">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <span className="mt-1.5 shrink-0">{renderStatusDot(statusState)}</span>
                <div className="flex flex-col items-start gap-1 min-w-0 flex-1">
                  {compactBetLabel
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((line, lIdx) => (
                      <span
                        key={lIdx}
                        className="inline-block max-w-full rounded-[8px] bg-[#070709] border border-[#1d1d21] border-t-[#070709] border-b-[#313137]/70 shadow-[inset_0_2px_5px_rgba(0,0,0,0.72),0_1px_0_rgba(255,255,255,0.03)] px-[10px] py-[5px] text-[12.5px] font-bold text-[#cbd5e1] break-words"
                      >
                        {line}
                      </span>
                    ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-[#9aa7bd]">Score</span>
                <span className="mono text-[13px] font-bold text-[#cbd5e1]">
                  {p.score && p.score.trim() ? p.score : '- -'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PIED DE CARTE COMPACT : 3 COLONNES (COTE / MISE / GAINS) */}
        <div className="pt-2 border-t border-[#27272c] grid grid-cols-3 gap-2 items-end">
          <div className="text-left min-w-0">
            <span className="block mono text-[9px] text-[#9aa7bd] uppercase font-bold leading-none">
              COTE
            </span>
            <span className="block mono text-[12.5px] sm:text-[13px] font-extrabold text-[#fbbf24] leading-tight mt-0.5 tabular-nums">
              {p.odds.toFixed(2)}
            </span>
          </div>

          <div className="text-center min-w-0">
            <span className="block mono text-[9px] text-[#9aa7bd] uppercase font-bold leading-none">
              MISE
            </span>
            <span className="block mono text-[12.5px] sm:text-[13px] font-extrabold text-[#cbd5e1] leading-tight mt-0.5 tabular-nums">
              {p.stakeUnits}€
            </span>
          </div>

          <div className="text-right min-w-0">
            <span className="block mono text-[9px] text-[#aab6ca] uppercase font-bold leading-none">
              {isPending ? 'GAIN POT.' : 'GAINS'}
            </span>
            <span
              style={{ color: stateColor }}
              className="block mono text-[12.5px] sm:text-[13px] font-extrabold leading-tight mt-0.5 tabular-nums"
            >
              {isPending
                ? `${(p.stakeUnits * p.odds).toFixed(2)}€`
                : isVoid
                ? '0.00€'
                : `${profitVal >= 0 ? '+' : ''}${profitVal.toFixed(2)}€`}
            </span>
          </div>
        </div>

        {/* ANALYSE (SOUS LA MISE, MASQUÉE SI AUCUNE ANALYSE) */}
        {!isLocked && hasAnalysis && (
          <div className="border-t border-[#27272c] pt-1">
            <button
              type="button"
              onClick={() => onToggleAnalysis(p.id)}
              className="w-full py-1 text-[12px] font-bold text-[#c3ccdb] hover:text-[#fbbf24] flex items-center gap-1.5 transition cursor-pointer text-left"
            >
              <span>Analyse</span>
              <span className="text-[10px] leading-none">{isAnalysisExpanded ? '▲' : '▼'}</span>
            </button>
            {isAnalysisExpanded && (
              <p className="mt-1.5 text-[12.5px] text-[#e8edf5] bg-[#0e0e11] p-3 rounded-[10px] border border-[#27272c] leading-relaxed">
                {p.analysis}
              </p>
            )}
          </div>
        )}
      </div>

      {/* MODALE PLEIN ÉCRAN POUR TICKET IMAGE (2.7) */}
      {isFullscreenOpen && p.imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsFullscreenOpen(false)}
          className="fixed inset-0 z-50 bg-[#0e0e11]/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full flex flex-col items-center gap-3"
          >
            <button
              type="button"
              onClick={() => setIsFullscreenOpen(false)}
              className="self-end min-h-[44px] min-w-[44px] px-4 py-2 rounded-[10px] bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
            >
              <X size={16} />
              <span>Fermer</span>
            </button>
            <div className="w-full rounded-[14px] border border-[#27272c] bg-black p-2 max-h-[85vh] overflow-auto flex items-center justify-center">
              <img
                src={p.imageUrl}
                alt={p.matchName || p.ticketTitle || 'Ticket complet'}
                className="max-w-full max-h-[80vh] w-auto h-auto object-contain mx-auto block"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
