import React, { useEffect, useMemo, useState } from 'react';
import { SuperBankerItem, SuperBankerSport } from '../types';
import { dbStore } from '../utils/db';
import {
  compressScreenshotFile,
  formatParisDateTimeFull,
  getSuperBankerSportMeta,
  uploadSuperBankerImageIfConfigured,
} from '../utils/superBankerUtils';
import {
  SUPER_BANKER_INITIAL_BANKROLL,
  computeSuperBankerStats,
  getCurrentMonthKey,
  getSuperBankerRetentionPurgeDateLabel,
  getSuperBankerOdds,
  getSuperBankerProfit,
  getSuperBankerStake,
  isSuperBankerSettled,
  loadSuperBankerArchives,
} from '../utils/superBankerArchive';
import {
  compareDateTimesAsc,
  compareDateTimesDesc,
  formatEuroSigned,
  getLocalDateTimeString,
  parseLocalDateTimeToIso,
} from '../utils/pickDisplay';
import { KickoffDateTimePicker } from './KickoffDateTimePicker';
import { DB_UPDATED_EVENT } from '../utils/supabaseSync';
import { triggerAutoPushForSuperBanker } from '../utils/pushNotifications';
import {
  Check,
  Edit3,
  ImagePlus,
  Power,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
  XCircle,
  Zap,
} from 'lucide-react';

function getLocalDateTimeValue(d: Date = new Date()): string {
  return getLocalDateTimeString(d);
}

const TITLE_PRESETS = [
  'Ticket Confiance',
  'Compo officielle validée',
  'Chute anormale de cote',
  'Info terrain confirmée',
];

export const AdminSuperBankerTab: React.FC<{ onChangeCount?: (activeCount: number) => void }> = ({
  onChangeCount,
}) => {
  const [items, setItems] = useState<SuperBankerItem[]>(() => dbStore.getSuperBankerItems());
  const [archivesVersion, setArchivesVersion] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [bankrollAdjustment, setBankrollAdjustment] = useState<number>(
    () => dbStore.getBankrollAdjustments().SUPER_BANKER || 0
  );

  // Form fields (nouveau ticket)
  const [dateTimeLocal, setDateTimeLocal] = useState<string>(() => getLocalDateTimeValue());
  const [autoStopBlink, setAutoStopBlink] = useState<boolean>(true);
  const [blinkStopLocal, setBlinkStopLocal] = useState<string>(() => getLocalDateTimeValue());
  const [blinkStopManuallyEdited, setBlinkStopManuallyEdited] = useState<boolean>(false);
  const [showCustomBlinkStop, setShowCustomBlinkStop] = useState<boolean>(false);
  const [sport, setSport] = useState<SuperBankerSport>('foot');
  const [oddsInput, setOddsInput] = useState<string>('1.85');
  const [stakeInput, setStakeInput] = useState<string>('100');
  const [title, setTitle] = useState<string>('');
  const [isVip, setIsVip] = useState<boolean>(true);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Inline edit / correction state (remplacer pending par ticket réglé)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editSport, setEditSport] = useState<SuperBankerSport>('foot');
  const [editDateLocal, setEditDateLocal] = useState<string>('');
  const [editAutoStopBlink, setEditAutoStopBlink] = useState<boolean>(true);
  const [editBlinkStopLocal, setEditBlinkStopLocal] = useState<string>('');
  const [editBlinkManuallyEdited, setEditBlinkManuallyEdited] = useState<boolean>(false);
  const [editShowCustomBlinkStop, setEditShowCustomBlinkStop] = useState<boolean>(false);
  const [editOdds, setEditOdds] = useState<string>('');
  const [editStake, setEditStake] = useState<string>('');
  const [editIsVip, setEditIsVip] = useState<boolean>(true);
  const [editImageUrl, setEditImageUrl] = useState<string>('');
  const [editUploading, setEditUploading] = useState<boolean>(false);

  const refreshItems = () => {
    const next = dbStore.getSuperBankerItems();
    setItems(next);
    setBankrollAdjustment(dbStore.getBankrollAdjustments().SUPER_BANKER || 0);
    setArchivesVersion((v) => v + 1);
    const activeList = dbStore.getActiveSuperBankers();
    onChangeCount?.(activeList.length);
  };

  useEffect(() => {
    refreshItems();
    const timer = window.setInterval(() => setNowMs(Date.now()), 20000);
    window.addEventListener(DB_UPDATED_EVENT, refreshItems);
    window.addEventListener('betofday:super-banker-updated', refreshItems);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(DB_UPDATED_EVENT, refreshItems);
      window.removeEventListener('betofday:super-banker-updated', refreshItems);
    };
  }, []);

  const activeItemsList = items.filter(
    (it) => it.isActive && Boolean(it.imageUrl?.trim())
  );
  const activeItem = activeItemsList[0] || null;

  const bankrollSummary = useMemo(() => {
    const archiveStore = loadSuperBankerArchives();
    const settledLive = items.filter((it) => isSuperBankerSettled(it));
    const liveMonthKeys = new Set(
      settledLive.map((it) => {
        const d = new Date(it.dateTime || it.createdAt);
        return isNaN(d.getTime())
          ? ''
          : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      })
    );
    const archivedExtras = Object.values(archiveStore).flatMap((s) =>
      Object.values(s.months || {}).filter((m) => !liveMonthKeys.has(m.monthKey))
    );
    const globalStats = computeSuperBankerStats(settledLive, archivedExtras, 'All');
    return {
      bankroll: SUPER_BANKER_INITIAL_BANKROLL + bankrollAdjustment + globalStats.profit,
      ...globalStats,
    };
  }, [items, archivesVersion, bankrollAdjustment]);

  const parsedOdds = parseFloat(oddsInput.replace(',', '.'));
  const parsedStake = parseFloat(stakeInput.replace(',', '.'));
  const potentialNetProfit =
    !isNaN(parsedOdds) && parsedOdds > 1 && !isNaN(parsedStake) && parsedStake > 0
      ? parsedStake * (parsedOdds - 1)
      : 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setUploading(true);
    try {
      const compressed = await compressScreenshotFile(file, 1100, 0.84);
      const finalUrl = await uploadSuperBankerImageIfConfigured(file, compressed);
      setImageUrl(finalUrl);
    } catch {
      setFeedback({ type: 'err', text: "Impossible de charger cette image." });
    } finally {
      setUploading(false);
    }
  };

  const handleEditFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setEditUploading(true);
    try {
      const compressed = await compressScreenshotFile(file, 1100, 0.84);
      const finalUrl = await uploadSuperBankerImageIfConfigured(file, compressed);
      setEditImageUrl(finalUrl);
    } catch {
      setFeedback({ type: 'err', text: "Impossible de charger la nouvelle capture." });
    } finally {
      setEditUploading(false);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!imageUrl.trim()) {
      setFeedback({
        type: 'err',
        text: "Ajoute d'abord une capture d'écran (téléversement ou URL) pour activer le Super Banker.",
      });
      return;
    }

    if (isNaN(parsedOdds) || parsedOdds <= 1) {
      setFeedback({
        type: 'err',
        text: 'Renseigne une cote valide supérieure à 1.00 (ex : 1.85).',
      });
      return;
    }

    if (isNaN(parsedStake) || parsedStake <= 0) {
      setFeedback({
        type: 'err',
        text: 'Renseigne une mise / somme valide en € (ex : 100).',
      });
      return;
    }

    const isoDate = parseLocalDateTimeToIso(dateTimeLocal);

    let resolvedExpiresAt: string | null = null;
    if (autoStopBlink && blinkStopLocal) {
      const stopIso = parseLocalDateTimeToIso(blinkStopLocal);
      const parsedStopMs = new Date(stopIso).getTime();
      if (!isNaN(parsedStopMs) && parsedStopMs > Date.now() + 60_000) {
        resolvedExpiresAt = stopIso;
      }
    }

    const newItem: SuperBankerItem = {
      id: `sb-${Date.now()}`,
      title: title.trim() || 'Super Banker',
      sport,
      dateTime: isoDate,
      imageUrl: imageUrl.trim(),
      odds: parseFloat(parsedOdds.toFixed(2)),
      stakeUnits: parseFloat(parsedStake.toFixed(2)),
      isVip,
      isActive: true,
      expiresAt: resolvedExpiresAt,
      resultStatus: 'live',
      createdAt: new Date().toISOString(),
    };

    dbStore.saveSuperBankerItem(newItem, { deactivateOthers: false });
    triggerAutoPushForSuperBanker(newItem);
    refreshItems();

    const resetNow = getLocalDateTimeValue();
    setTitle('');
    setImageUrl('');
    setDateTimeLocal(resetNow);
    setBlinkStopLocal(resetNow);
    setBlinkStopManuallyEdited(false);
    setShowCustomBlinkStop(false);
    setFeedback({
      type: 'ok',
      text: resolvedExpiresAt
        ? `Super Banker publié ! Le bouton Ticket VIP clignote et s’arrêtera automatiquement à ${formatParisDateTimeFull(resolvedExpiresAt)}.`
        : 'Super Banker publié ! Le bouton Ticket VIP clignote et la mise/cote est enregistrée dans la bankroll Super Banker.',
    });
  };

  const handleDeactivateAll = () => {
    dbStore.deactivateAllSuperBankers();
    refreshItems();
    setFeedback({
      type: 'ok',
      text: 'Super Banker mis en veille. Le site repasse sur « Analyse en cours ».',
    });
  };

  const handleToggleItemActive = (item: SuperBankerItem) => {
    if (item.isActive) {
      dbStore.saveSuperBankerItem(
        {
          ...item,
          isActive: false,
          resultStatus: item.resultStatus === 'live' ? 'pending' : item.resultStatus,
        },
        { deactivateOthers: false }
      );
    } else {
      dbStore.saveSuperBankerItem(
        {
          ...item,
          isActive: true,
          expiresAt: null,
          resultStatus: 'live',
        },
        { deactivateOthers: false }
      );
    }
    refreshItems();
  };

  const handleSetResult = (item: SuperBankerItem, resultStatus: 'win' | 'loss' | 'void') => {
    dbStore.saveSuperBankerItem(
      {
        ...item,
        isActive: false,
        resultStatus,
      },
      { deactivateOthers: false }
    );
    refreshItems();
    const label =
      resultStatus === 'win' ? 'Gagné' : resultStatus === 'loss' ? 'Perdu' : 'Remboursé';
    setFeedback({
      type: 'ok',
      text: `Ticket marqué « ${label} ». La bankroll Super Banker a été recalculée automatiquement.`,
    });
  };

  const openCorrectionEditor = (item: SuperBankerItem) => {
    setEditingId(item.id);
    setEditTitle(item.title || '');
    setEditSport(item.sport === 'autre' ? 'sport_us' : item.sport || 'foot');
    const d = new Date(item.dateTime || item.createdAt);
    const baseLocal = isNaN(d.getTime()) ? getLocalDateTimeValue() : getLocalDateTimeValue(d);
    setEditDateLocal(baseLocal);
    if (item.expiresAt) {
      const stopDate = new Date(item.expiresAt);
      const stopLocal = isNaN(stopDate.getTime()) ? baseLocal : getLocalDateTimeValue(stopDate);
      const isDifferent = stopLocal !== baseLocal;
      setEditAutoStopBlink(true);
      setEditBlinkStopLocal(stopLocal);
      setEditBlinkManuallyEdited(isDifferent);
      setEditShowCustomBlinkStop(isDifferent);
    } else {
      setEditAutoStopBlink(false);
      setEditBlinkStopLocal(baseLocal);
      setEditBlinkManuallyEdited(false);
      setEditShowCustomBlinkStop(false);
    }
    setEditOdds(item.odds ? String(item.odds) : '1.85');
    setEditStake(item.stakeUnits ? String(item.stakeUnits) : '100');
    setEditIsVip(Boolean(item.isVip));
    setEditImageUrl(item.imageUrl || '');
    setFeedback(null);
  };

  const saveCorrection = (
    item: SuperBankerItem,
    forcedResult?: 'win' | 'loss' | 'void'
  ) => {
    if (!editImageUrl.trim()) {
      setFeedback({
        type: 'err',
        text: 'Ajoute la capture du ticket réglé avant de valider la correction.',
      });
      return;
    }

    const nextOdds = parseFloat(editOdds.replace(',', '.'));
    const nextStake = parseFloat(editStake.replace(',', '.'));
    if (isNaN(nextOdds) || nextOdds <= 1) {
      setFeedback({ type: 'err', text: 'Renseigne une cote valide (> 1.00).' });
      return;
    }
    if (isNaN(nextStake) || nextStake <= 0) {
      setFeedback({ type: 'err', text: 'Renseigne une mise valide en €.' });
      return;
    }

    const isoDate = editDateLocal
      ? parseLocalDateTimeToIso(editDateLocal, item.dateTime)
      : item.dateTime;

    const nextStatus = forcedResult
      ? forcedResult
      : item.isActive
      ? 'live'
      : item.resultStatus === 'archived'
      ? 'pending'
      : item.resultStatus || 'pending';
    const nextIsActive = forcedResult ? false : item.isActive;

    let nextExpiresAt: string | null = null;
    if (!forcedResult && editAutoStopBlink && editBlinkStopLocal) {
      nextExpiresAt = parseLocalDateTimeToIso(editBlinkStopLocal, item.expiresAt || undefined);
    }

    dbStore.saveSuperBankerItem(
      {
        ...item,
        title: editTitle.trim() || 'Super Banker',
        sport: editSport,
        dateTime: isoDate,
        odds: parseFloat(nextOdds.toFixed(2)),
        stakeUnits: parseFloat(nextStake.toFixed(2)),
        isVip: editIsVip,
        imageUrl: editImageUrl.trim(),
        isActive: nextIsActive,
        expiresAt: nextExpiresAt,
        resultStatus: nextStatus,
      },
      { deactivateOthers: false }
    );

    setEditingId(null);
    refreshItems();
    const statusText =
      forcedResult === 'win'
        ? ' et validé GAGNÉ'
        : forcedResult === 'loss'
        ? ' et validé PERDU'
        : forcedResult === 'void'
        ? ' et validé REMBOURSÉ'
        : '';
    setFeedback({
      type: 'ok',
      text: `Ticket mis à jour${statusText}. La capture précédente a été remplacée.`,
    });
  };

  const handleDelete = (id: string) => {
    dbStore.deleteSuperBankerItem(id);
    if (editingId === id) setEditingId(null);
    refreshItems();
    setFeedback({
      type: 'ok',
      text: 'Ticket Super Banker supprimé.',
    });
  };

  const handlePurgeArchived = () => {
    const removedCount = dbStore.purgeArchivedSuperBankers();
    refreshItems();
    setFeedback({
      type: 'ok',
      text:
        removedCount > 0
          ? `${removedCount} ticket${removedCount > 1 ? 's' : ''} archivé${removedCount > 1 ? 's' : ''} en chiffres et capture${removedCount > 1 ? 's' : ''} nettoyée${removedCount > 1 ? 's' : ''}.`
          : 'Aucun ticket terminé à nettoyer.',
    });
  };

  const currentMonthPurgeLabel = getSuperBankerRetentionPurgeDateLabel(getCurrentMonthKey());

  return (
    <div className="space-y-5">
      {/* Statut en temps réel + mini bankroll autonome Super Banker */}
      <div
        className={`p-5 rounded-xl border flex flex-col gap-4 ${
          activeItem
            ? 'bg-[#1d1d21] border-[#fbbf24]/60 shadow-[0_0_24px_rgba(251,191,36,0.12)]'
            : 'bg-[#151518] border-[#27272c]'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap size={18} className="text-[#fbbf24]" />
              <h1 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight font-mono">
                Super Banker · Bankroll &amp; Tickets Autonomes
              </h1>
            </div>
            <p className="text-xs text-[#9aa7bd]">
              {activeItem ? (
                <>
                  <span className="text-[#fbbf24] font-bold">
                    EN DIRECT{activeItemsList.length > 1 ? ` (${activeItemsList.length} tickets)` : ''} :
                  </span>{' '}
                  « {activeItem.title} » · Affiché en continu jusqu'à validation ou suppression
                </>
              ) : (
                'Aucun ticket live actif — la page affiche la bankroll Super Banker, les tickets réglés (7j) et les 2 bilans.'
              )}
            </p>
          </div>

          {activeItem && (
            <button
              type="button"
              onClick={handleDeactivateAll}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/40 text-[#fca5a5] text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
            >
              <Power size={14} />
              <span>Désactiver (Analyse en cours)</span>
            </button>
          )}
        </div>

        {/* Résumé KPI autonome Super Banker */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-[#27272c]/80">
          <div className="rounded-lg bg-[#0e0e11] border border-[#27272c] px-3 py-2">
            <span className="block mono text-[9.5px] text-[#878d97] uppercase font-bold">
              Bankroll Super Banker
            </span>
            <span className="block mono text-[14px] font-black text-white tabular-nums mt-0.5">
              {bankrollSummary.bankroll.toLocaleString('fr-FR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              €
            </span>
          </div>
          <div className="rounded-lg bg-[#0e0e11] border border-[#27272c] px-3 py-2">
            <span className="block mono text-[9.5px] text-[#878d97] uppercase font-bold">
              Profit Net Global
            </span>
            <span
              className={`block mono text-[14px] font-black tabular-nums mt-0.5 ${
                bankrollSummary.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatEuroSigned(bankrollSummary.profit)}
            </span>
          </div>
          <div className="rounded-lg bg-[#0e0e11] border border-[#27272c] px-3 py-2">
            <span className="block mono text-[9.5px] text-[#878d97] uppercase font-bold">
              Réussite / ROI
            </span>
            <span className="block mono text-[14px] font-black text-[#fbbf24] tabular-nums mt-0.5">
              {bankrollSummary.winrate}% · {bankrollSummary.roi >= 0 ? '+' : ''}
              {bankrollSummary.roi.toFixed(1)}%
            </span>
          </div>
          <div className="rounded-lg bg-[#0e0e11] border border-[#27272c] px-3 py-2">
            <span className="block mono text-[9.5px] text-[#878d97] uppercase font-bold">
              Tickets (W / L / V)
            </span>
            <span className="block mono text-[14px] font-black text-white tabular-nums mt-0.5">
              {bankrollSummary.wins}W / {bankrollSummary.losses}L
              {bankrollSummary.voids > 0 ? ` / ${bankrollSummary.voids}V` : ''}
            </span>
          </div>
          <div className="rounded-lg bg-[#0e0e11] border border-[#27272c] px-3 py-2 col-span-2 sm:col-span-1">
            <span className="block mono text-[9.5px] text-[#878d97] uppercase font-bold">
              Conservation 3 mois
            </span>
            <span className="block text-[11px] font-bold text-[#cbd5e1] mt-0.5 truncate">
              Jusqu'au {currentMonthPurgeLabel}
            </span>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-bold border ${
            feedback.type === 'ok'
              ? 'bg-[#22c55e]/15 border-[#22c55e]/40 text-[#86efac]'
              : 'bg-[#ef4444]/15 border-[#ef4444]/40 text-[#fca5a5]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Formulaire express Super Banker avec Cote, Somme/Mise, Sport + Capture */}
      <form
        onSubmit={handlePublish}
        className="bg-[#151518] border border-[#27272c] rounded-xl p-5 space-y-4"
      >
        <div className="border-b border-[#27272c] pb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#ffcc4d] font-mono">
            Poster un Super Banker (Calcul Bankroll Intégré)
          </h2>
          <span className="text-[11px] text-[#9aa7bd]">
            Active le bouton clignotant + enregistre cote, mise &amp; sport
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Date et Heure */}
          <div>
            <KickoffDateTimePicker
              label="Date et Heure du ticket / match *"
              value={dateTimeLocal}
              onChange={(val) => {
                setDateTimeLocal(val);
                if (!blinkStopManuallyEdited) {
                  setBlinkStopLocal(val);
                }
              }}
              theme="dark-inputs"
            />
          </div>

          {/* Sport */}
          <div>
            <label className="block text-[11px] text-[#c3ccdb] uppercase tracking-wider font-bold mb-1.5">
              Sport *
            </label>
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as SuperBankerSport)}
              className="w-full min-h-[42px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#fbbf24]"
            >
              <option value="foot">⚽️ Football</option>
              <option value="basket">🏀 Basketball</option>
              <option value="tennis">🎾 Tennis</option>
              <option value="sport_us">🏆 Multisport / Sport US</option>
            </select>
          </div>

          {/* Arrêt auto clignotement à l'heure du début */}
          <div className="rounded-lg bg-[#0e0e11] border border-[#313137] px-3 py-2.5 flex flex-col justify-center space-y-1.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoStopBlink}
                onChange={(e) => setAutoStopBlink(e.target.checked)}
                className="accent-[#fbbf24] w-3.5 h-3.5 cursor-pointer"
              />
              <span className="text-[10.5px] text-[#fbbf24] uppercase tracking-wider font-black">
                Arrêt clignotement (début match)
              </span>
            </label>
            {autoStopBlink ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-[10.5px] text-[#cbd5e1] leading-snug">
                    {blinkStopLocal &&
                    new Date(parseLocalDateTimeToIso(blinkStopLocal)).getTime() > nowMs + 60_000
                      ? `⏱️ Arrêt auto à ${formatParisDateTimeFull(parseLocalDateTimeToIso(blinkStopLocal))}`
                      : 'Heure actuelle/passée → clignotement continu'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCustomBlinkStop((v) => !v)}
                    className="text-[10px] font-bold text-[#fbbf24] hover:underline cursor-pointer"
                  >
                    {showCustomBlinkStop ? 'Masquer' : 'Autre heure ?'}
                  </button>
                </div>
                {showCustomBlinkStop && (
                  <KickoffDateTimePicker
                    value={blinkStopLocal}
                    onChange={(val) => {
                      setBlinkStopLocal(val);
                      setBlinkStopManuallyEdited(true);
                    }}
                    theme="dark-inputs"
                    compact={true}
                    showPresets={false}
                  />
                )}
              </>
            ) : (
              <p className="text-[11px] font-bold text-[#34d399]">
                Clignotement continu jusqu’au résultat
              </p>
            )}
          </div>
        </div>

        {/* Cote + Somme / Mise (€) + Prévision Gain net */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-[#0e0e11] border border-[#313137] p-3.5">
          <div>
            <label className="block text-[11px] text-[#fbbf24] uppercase tracking-wider font-black mb-1.5">
              Cote du ticket *
            </label>
            <input
              type="number"
              step="0.01"
              min="1.01"
              value={oddsInput}
              onChange={(e) => setOddsInput(e.target.value)}
              placeholder="Ex : 1.95"
              className="w-full min-h-[42px] text-[14px] font-black bg-[#151518] border border-[#313137] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#fbbf24] font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] text-[#fbbf24] uppercase tracking-wider font-black mb-1.5">
              Somme / Mise (€) *
            </label>
            <input
              type="number"
              step="1"
              min="1"
              value={stakeInput}
              onChange={(e) => setStakeInput(e.target.value)}
              placeholder="Ex : 100"
              className="w-full min-h-[42px] text-[14px] font-black bg-[#151518] border border-[#313137] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#fbbf24] font-mono tabular-nums"
            />
          </div>

          <div className="flex flex-col justify-center rounded-lg bg-[#151518] border border-[#27272c] px-3.5 py-2">
            <span className="text-[10.5px] text-[#9aa7bd] uppercase tracking-wider font-bold">
              Gain net estimé si Gagné
            </span>
            <span className="mono text-[16px] font-black text-emerald-400 tabular-nums mt-0.5">
              +{potentialNetProfit.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </span>
          </div>
        </div>

        {/* Titre + suggestions rapides */}
        <div className="space-y-2">
          <label className="block text-[11px] text-[#c3ccdb] uppercase tracking-wider font-bold">
            Titre du ticket (optionnel)
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Real Madrid vs Séville + Combiné Coupe (sinon : Super Banker)"
            className="w-full min-h-[42px] text-[13px] bg-[#0e0e11] border border-[#313137] rounded-lg px-3.5 py-2 text-white placeholder-[#7f8ca3] focus:outline-none focus:border-[#fbbf24]"
          />
          <div className="flex flex-wrap gap-1.5">
            {TITLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTitle(preset)}
                className="text-[11px] px-2.5 py-1 rounded-md bg-[#0e0e11] hover:bg-[#1d1d21] border border-[#313137] text-[#cbd5e1] cursor-pointer transition"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Visibilité Public / VIP */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="text-[11px] text-[#c3ccdb] uppercase tracking-wider font-bold">
            Accès du ticket :
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0e0e11] border border-[#313137]">
            <button
              type="button"
              onClick={() => setIsVip(true)}
              className={`min-h-[32px] px-3 rounded-md text-xs font-black transition cursor-pointer ${
                isVip ? 'bg-[#fbbf24] text-[#111827]' : 'text-[#9aa7bd] hover:text-white'
              }`}
            >
              VIP (Flouté pour visiteurs)
            </button>
            <button
              type="button"
              onClick={() => setIsVip(false)}
              className={`min-h-[32px] px-3 rounded-md text-xs font-black transition cursor-pointer ${
                !isVip ? 'bg-white text-[#111827]' : 'text-[#9aa7bd] hover:text-white'
              }`}
            >
              Public (Visible par tous)
            </button>
          </div>
        </div>

        {/* Téléversement de la capture */}
        <div className="bg-[#0e0e11] border border-[#313137] rounded-xl p-4 space-y-3">
          <label className="block text-[11px] text-[#fbbf24] uppercase tracking-wider font-black">
            Téléverser la capture du ticket (avec matchs &amp; cotes) *
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#1d1d21] hover:bg-[#1d1d21] border border-dashed border-[#fbbf24]/60 text-[#fde68a] text-xs font-bold cursor-pointer transition">
                <Upload size={15} />
                <span>{uploading ? 'Compression en cours...' : 'Choisir une capture (Tél / PC)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <input
                type="url"
                placeholder="Ou coller un lien direct d'image (https://...)"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full min-h-[44px] text-xs bg-[#151518] border border-[#313137] rounded-lg px-3 py-2 text-white placeholder-[#7f8ca3] focus:outline-none focus:border-[#fbbf24] font-mono"
              />
            </div>
          </div>

          {imageUrl && (
            <div className="flex items-center justify-between gap-3 bg-[#151518] border border-[#34d399]/40 rounded-lg p-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={imageUrl}
                  alt="Aperçu Super Banker"
                  className="w-16 h-16 object-contain rounded bg-black/40 border border-[#27272c]"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">Capture prête à publier</p>
                  <p className="text-[11px] text-[#6ee7b7]">
                    Sera publiée en direct dès validation
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="text-xs text-[#fca5a5] hover:text-white px-2 py-1 rounded cursor-pointer"
              >
                Retirer
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#fbbf24] hover:bg-[#fcd34d] disabled:opacity-50 text-[#111827] text-xs font-black uppercase tracking-wider inline-flex items-center gap-2 transition cursor-pointer shadow-[0_0_14px_rgba(251,191,36,0.3)]"
          >
            <Zap size={15} className="fill-[#111827]" />
            <span>Publier &amp; Activer le Super Banker</span>
          </button>
        </div>
      </form>

      {/* Liste Live & Historique des tickets Super Banker */}
      <div className="bg-[#151518] border border-[#27272c] rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-2.5">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-white font-mono">
              Tickets Super Banker · Live &amp; Historique ({items.length})
            </h3>
            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
              Ton ticket publié reste EN DIRECT ici. Le soir après le match : clique « Remplacer / Corriger » pour remplacer par la capture du ticket réglé, puis valide Gagné, Perdu ou Remboursé.
            </p>
          </div>
          {items.some((it) => isSuperBankerSettled(it)) && (
            <button
              type="button"
              onClick={handlePurgeArchived}
              className="min-h-[34px] px-3 rounded-lg bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border border-[#ef4444]/40 text-[#fca5a5] text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <Trash2 size={12} />
              <span>Archiver &amp; nettoyer captures</span>
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#9aa7bd] py-4 text-center">
            Aucun ticket Super Banker enregistré pour l'instant.
          </p>
        ) : (
          <div className="space-y-3">
            {[...items]
              .sort((a, b) => {
                const aLive = a.isActive && !isSuperBankerSettled(a);
                const bLive = b.isActive && !isSuperBankerSettled(b);
                if (aLive !== bLive) return aLive ? -1 : 1;
                const cmp = aLive
                  ? compareDateTimesAsc(a.dateTime, b.dateTime, a.createdAt, b.createdAt)
                  : compareDateTimesDesc(a.dateTime, b.dateTime, a.createdAt, b.createdAt);
                if (cmp !== 0) return cmp;
                return (b.id || '').localeCompare(a.id || '');
              })
              .map((item) => {
              const sMeta = getSuperBankerSportMeta(item.sport);
              const isLiveNow = item.isActive;
              const odds = getSuperBankerOdds(item);
              const stake = getSuperBankerStake(item);
              const profit = getSuperBankerProfit(item);
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl p-3.5 border space-y-3 ${
                    isLiveNow
                      ? 'bg-[#1d1d21] border-[#fbbf24]/60'
                      : item.resultStatus === 'win'
                      ? 'bg-[#0e0e11] border-[#34d399]/35'
                      : item.resultStatus === 'loss'
                      ? 'bg-[#0e0e11] border-[#f87171]/35'
                      : 'bg-[#0e0e11] border-[#27272c]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-16 h-16 object-contain rounded-lg bg-black/40 border border-[#27272c] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-[#151518] border border-dashed border-[#404048] flex items-center justify-center text-[10px] text-[#64748b] shrink-0">
                          Aucune
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9aa7bd] tabular-nums">
                          {isLiveNow && (
                            <span className="px-1.5 py-0.5 rounded bg-[#fbbf24]/20 border border-[#fbbf24]/50 text-[#fbbf24] font-black uppercase text-[10px]">
                              EN ATTENTE / LIVE
                            </span>
                          )}
                          {item.resultStatus === 'win' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#22c55e]/20 border border-[#22c55e]/50 text-[#34d399] font-black uppercase text-[10px]">
                              GAGNÉ
                            </span>
                          )}
                          {item.resultStatus === 'loss' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#ef4444]/20 border border-[#ef4444]/50 text-[#f87171] font-black uppercase text-[10px]">
                              PERDU
                            </span>
                          )}
                          {item.resultStatus === 'void' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#94a3b8]/20 border border-[#94a3b8]/50 text-[#cbd5e1] font-black uppercase text-[10px]">
                              REMBOURSÉ
                            </span>
                          )}
                          {(item.resultStatus === 'archived' || item.resultStatus === 'pending') && !isLiveNow && (
                            <span className="px-1.5 py-0.5 rounded bg-[#404048]/40 text-[#9aa7bd] font-bold uppercase text-[10px]">
                              EN PAUSE · EN ATTENTE
                            </span>
                          )}
                          <span>
                            {sMeta.emoji} {sMeta.label}
                          </span>
                          <span>·</span>
                          <span>{formatParisDateTimeFull(item.dateTime)}</span>
                          <span>·</span>
                          <span className={item.isVip ? 'text-[#fbbf24] font-bold' : 'text-white font-bold'}>
                            {item.isVip ? 'VIP' : 'Public'}
                          </span>
                          {isLiveNow && item.expiresAt && (
                            <>
                              <span>·</span>
                              <span
                                className={
                                  nowMs >= new Date(item.expiresAt).getTime()
                                    ? 'text-[#9aa7bd] font-bold'
                                    : 'text-[#34d399] font-bold'
                                }
                              >
                                {nowMs >= new Date(item.expiresAt).getTime()
                                  ? '🔕 Clignotement coupé (match commencé)'
                                  : `⏱️ Clignote jusqu’à ${formatParisDateTimeFull(item.expiresAt)}`}
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-sm font-bold text-white truncate">{item.title}</p>

                        <div className="flex flex-wrap items-center gap-3 mono text-[11.5px] tabular-nums">
                          <span className="text-[#cbd5e1]">
                            Cote : <strong className="text-white">{odds > 0 ? odds.toFixed(2) : '—'}</strong>
                          </span>
                          <span className="text-[#cbd5e1]">
                            Mise : <strong className="text-white">{stake > 0 ? `${stake} €` : '—'}</strong>
                          </span>
                          {isSuperBankerSettled(item) && (
                            <span
                              className={`font-black ${
                                item.resultStatus === 'win'
                                  ? 'text-emerald-400'
                                  : item.resultStatus === 'loss'
                                  ? 'text-red-400'
                                  : 'text-[#cbd5e1]'
                              }`}
                            >
                              Résultat : {formatEuroSigned(profit)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingId(null) : openCorrectionEditor(item)
                        }
                        title="Supprimer la capture pending, remplacer par le ticket réglé et modifier cote/mise"
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition cursor-pointer ${
                          isEditing
                            ? 'bg-[#fbbf24] border-[#fbbf24] text-[#111827]'
                            : 'bg-[#1d1d21] hover:bg-[#313137] border-[#404048] text-white'
                        }`}
                      >
                        <Edit3 size={12} />
                        <span>{isEditing ? 'Fermer correction' : 'Remplacer / Corriger'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSetResult(item, 'win')}
                        title="Marquer Gagné"
                        className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                          item.resultStatus === 'win'
                            ? 'bg-[#22c55e] border-[#22c55e] text-[#0e0e11]'
                            : 'bg-[#22c55e]/15 hover:bg-[#22c55e]/25 border-[#22c55e]/40 text-[#86efac]'
                        }`}
                      >
                        <Check size={12} /> Gagné
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSetResult(item, 'loss')}
                        title="Marquer Perdu"
                        className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                          item.resultStatus === 'loss'
                            ? 'bg-[#ef4444] border-[#ef4444] text-white'
                            : 'bg-[#ef4444]/15 hover:bg-[#ef4444]/25 border-[#ef4444]/40 text-[#fca5a5]'
                        }`}
                      >
                        <XCircle size={12} /> Perdu
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSetResult(item, 'void')}
                        title="Marquer Remboursé (Mise restituée, 0€)"
                        className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                          item.resultStatus === 'void'
                            ? 'bg-[#94a3b8] border-[#94a3b8] text-[#0e0e11]'
                            : 'bg-[#94a3b8]/15 hover:bg-[#94a3b8]/25 border-[#94a3b8]/40 text-[#cbd5e1]'
                        }`}
                      >
                        <RotateCcw size={12} /> Remboursé
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleItemActive(item)}
                        className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                          isLiveNow
                            ? 'bg-[#fbbf24]/15 border-[#fbbf24]/50 text-[#fbbf24]'
                            : 'bg-[#1d1d21] border-[#313137] text-[#cbd5e1] hover:text-white'
                        }`}
                      >
                        {isLiveNow ? 'Stop Live' : 'Remettre Live'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Supprimer définitivement"
                        aria-label="Supprimer"
                        className="w-[34px] h-[34px] rounded-lg bg-[#1d1d21] hover:bg-[#ef4444]/20 border border-[#313137] text-[#9aa7bd] hover:text-[#fca5a5] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Panneau inline de correction : supprimer capture pending & remplacer par ticket réglé */}
                  {isEditing && (
                    <div className="rounded-xl bg-[#151518] border border-[#fbbf24]/45 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-[#27272c] pb-2">
                        <span className="text-xs font-black uppercase tracking-wider text-[#fbbf24] font-mono">
                          Correction &amp; Remplacement par le ticket réglé
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="text-xs text-[#9aa7bd] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X size={13} /> Annuler
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[10.5px] text-[#c3ccdb] uppercase font-bold mb-1">
                            Titre du ticket
                          </label>
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full min-h-[38px] text-xs bg-[#0e0e11] border border-[#313137] rounded-lg px-3 text-white focus:outline-none focus:border-[#fbbf24]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10.5px] text-[#c3ccdb] uppercase font-bold mb-1">
                            Sport
                          </label>
                          <select
                            value={editSport}
                            onChange={(e) => setEditSport(e.target.value as SuperBankerSport)}
                            className="w-full min-h-[38px] text-xs bg-[#0e0e11] border border-[#313137] rounded-lg px-2.5 text-white focus:outline-none focus:border-[#fbbf24]"
                          >
                            <option value="foot">⚽️ Football</option>
                            <option value="basket">🏀 Basketball</option>
                            <option value="tennis">🎾 Tennis</option>
                            <option value="sport_us">🏆 Multisport / Sport US</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10.5px] text-[#c3ccdb] uppercase font-bold mb-1">
                            Accès
                          </label>
                          <select
                            value={editIsVip ? 'vip' : 'public'}
                            onChange={(e) => setEditIsVip(e.target.value === 'vip')}
                            className="w-full min-h-[38px] text-xs bg-[#0e0e11] border border-[#313137] rounded-lg px-2.5 text-white focus:outline-none focus:border-[#fbbf24]"
                          >
                            <option value="vip">VIP</option>
                            <option value="public">Public</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10.5px] text-[#fbbf24] uppercase font-bold mb-1">
                            Cote finale
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="1.01"
                            value={editOdds}
                            onChange={(e) => setEditOdds(e.target.value)}
                            className="w-full min-h-[38px] text-xs font-bold bg-[#0e0e11] border border-[#313137] rounded-lg px-3 text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] text-[#fbbf24] uppercase font-bold mb-1">
                            Mise (€)
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="1"
                            value={editStake}
                            onChange={(e) => setEditStake(e.target.value)}
                            className="w-full min-h-[38px] text-xs font-bold bg-[#0e0e11] border border-[#313137] rounded-lg px-3 text-white font-mono"
                          />
                        </div>
                        <div className="sm:col-span-3 md:col-span-1">
                          <KickoffDateTimePicker
                            label="Date et Heure du match"
                            value={editDateLocal}
                            onChange={(val) => {
                              setEditDateLocal(val);
                              if (!editBlinkManuallyEdited) {
                                setEditBlinkStopLocal(val);
                              }
                            }}
                            theme="dark-inputs"
                            compact={true}
                          />
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#0e0e11] border border-[#313137] p-3 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={editAutoStopBlink}
                              onChange={(e) => setEditAutoStopBlink(e.target.checked)}
                              className="accent-[#fbbf24] w-3.5 h-3.5 cursor-pointer"
                            />
                            <span className="text-[11px] font-bold text-[#fbbf24] uppercase">
                              Arrêt auto du clignotement à l’heure du match
                            </span>
                          </label>
                          {editAutoStopBlink && (
                            <button
                              type="button"
                              onClick={() => setEditShowCustomBlinkStop((v) => !v)}
                              className="text-[10.5px] font-bold text-[#fbbf24] hover:underline cursor-pointer"
                            >
                              {editShowCustomBlinkStop ? 'Masquer' : 'Autre heure ?'}
                            </button>
                          )}
                        </div>
                        {editAutoStopBlink && editShowCustomBlinkStop && (
                          <KickoffDateTimePicker
                            value={editBlinkStopLocal}
                            onChange={(val) => {
                              setEditBlinkStopLocal(val);
                              setEditBlinkManuallyEdited(true);
                            }}
                            theme="dark-inputs"
                            compact={true}
                            showPresets={false}
                          />
                        )}
                      </div>

                      {/* Remplacement image pending -> ticket réglé */}
                      <div className="rounded-lg bg-[#0e0e11] border border-[#313137] p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#fbbf24] uppercase">
                            Capture du ticket réglé (remplace l'image en attente)
                          </span>
                          {editImageUrl && (
                            <button
                              type="button"
                              onClick={() => setEditImageUrl('')}
                              className="text-[11px] font-bold text-[#fca5a5] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 size={11} /> Supprimer l'image pending
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <label className="flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-lg bg-[#1d1d21] hover:bg-[#1d1d21] border border-dashed border-[#fbbf24]/60 text-[#fde68a] text-xs font-bold cursor-pointer transition">
                            <ImagePlus size={14} />
                            <span>
                              {editUploading
                                ? 'Chargement...'
                                : 'Téléverser la capture du ticket réglé'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleEditFileChange}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="url"
                            placeholder="Ou lien direct de la capture réglée (https://...)"
                            value={editImageUrl.startsWith('data:') ? '' : editImageUrl}
                            onChange={(e) => setEditImageUrl(e.target.value)}
                            className="w-full min-h-[40px] text-xs bg-[#151518] border border-[#313137] rounded-lg px-3 text-white placeholder-[#7f8ca3] font-mono"
                          />
                        </div>

                        {editImageUrl && (
                          <div className="flex items-center gap-3 pt-1">
                            <img
                              src={editImageUrl}
                              alt="Aperçu capture réglée"
                              className="w-16 h-16 object-contain rounded bg-black/40 border border-[#34d399]/50"
                            />
                            <span className="text-[11px] text-[#6ee7b7] font-bold">
                              Prêt — clique ci-dessous pour enregistrer et valider le statut
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={editUploading}
                          onClick={() => saveCorrection(item)}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#1d1d21] hover:bg-[#404048] border border-[#404048] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save size={13} /> Enregistrer
                        </button>
                        <button
                          type="button"
                          disabled={editUploading}
                          onClick={() => saveCorrection(item, 'win')}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#22c55e] hover:bg-[#34d399] text-[#070709] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check size={13} /> Valider Gagné
                        </button>
                        <button
                          type="button"
                          disabled={editUploading}
                          onClick={() => saveCorrection(item, 'loss')}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#ef4444] hover:bg-[#f87171] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle size={13} /> Valider Perdu
                        </button>
                        <button
                          type="button"
                          disabled={editUploading}
                          onClick={() => saveCorrection(item, 'void')}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#94a3b8] hover:bg-[#cbd5e1] text-[#070709] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw size={13} /> Remboursé
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
