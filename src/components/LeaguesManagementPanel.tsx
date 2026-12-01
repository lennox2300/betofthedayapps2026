import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  CustomChampionshipEntry,
  CustomSportType,
  CustomTeamEntry,
  LEAGUE_LOGOS_MAP,
  LOGOS_UPDATED_EVENT,
  SUPABASE_LOGOS_SETUP_SQL,
  deleteCustomChampionship,
  deleteCustomTeam,
  deleteCustomTeamFromChampionship,
  extractTeamNameFromFilename,
  getCustomCatalog,
  getCustomTeams,
  getLeagueLogoUrl,
  normalizeDirectLogoUrl,
  syncLogosFromSupabase,
  syncLogosToSupabase,
  uploadLogoAssetToSupabase,
  upsertCustomChampionship,
  upsertCustomTeamInChampionship,
  upsertCustomTeamsBatchInChampionship,
} from '../utils/logoUtils';
import { isSupabaseConfigured } from '../utils/supabaseClient';
import {
  Award,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Pencil,
  X,
  Shield,
  Search,
  ChevronDown,
  ChevronUp,
  Upload,
  FolderUp,
  RefreshCw,
  Copy,
  Database,
  Loader2,
} from 'lucide-react';

const SPORT_LABELS: Record<CustomSportType, { label: string; emoji: string }> = {
  foot: { label: 'Football', emoji: '⚽️' },
  basket: { label: 'Basketball', emoji: '🏀' },
  tennis: { label: 'Tennis', emoji: '🎾' },
  sport_us: { label: 'Sports US', emoji: '🇺🇸' },
  autre: { label: 'Autre sport', emoji: '🏆' },
};

const QUICK_GITHUB_LEAGUES: Array<{
  name: string;
  key: string;
  sport: CustomSportType;
  val: string;
}> = [
  { name: 'Premier League', key: 'premier league', sport: 'foot', val: LEAGUE_LOGOS_MAP['premier league'] },
  { name: 'Ligue 1', key: 'ligue 1', sport: 'foot', val: LEAGUE_LOGOS_MAP['ligue 1'] },
  { name: 'La Liga', key: 'la liga', sport: 'foot', val: LEAGUE_LOGOS_MAP['la liga'] },
  { name: 'Serie A', key: 'serie a', sport: 'foot', val: LEAGUE_LOGOS_MAP['serie a'] },
  { name: 'Bundesliga', key: 'bundesliga', sport: 'foot', val: LEAGUE_LOGOS_MAP['bundesliga'] },
  { name: 'Ligue 2', key: 'ligue 2', sport: 'foot', val: LEAGUE_LOGOS_MAP['ligue 2'] },
  { name: 'Champions League', key: 'champions league', sport: 'foot', val: LEAGUE_LOGOS_MAP['champions league'] },
  { name: 'Europa League', key: 'europa league', sport: 'foot', val: LEAGUE_LOGOS_MAP['europa league'] },
  { name: 'NBA', key: 'nba', sport: 'basket', val: LEAGUE_LOGOS_MAP['nba'] },
  { name: 'Euroleague', key: 'euroleague', sport: 'basket', val: LEAGUE_LOGOS_MAP['euroleague'] },
  { name: 'MLS', key: 'mls', sport: 'foot', val: LEAGUE_LOGOS_MAP['mls'] },
  { name: 'Saudi Pro League', key: 'saudi pro league', sport: 'foot', val: LEAGUE_LOGOS_MAP['saudi pro league'] },
];

interface BatchLogoDraft {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
}

function normalizeCompareKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^fc\s+/, '')
    .replace(/\s+fc$/, '')
    .replace(/^as\s+/, '')
    .replace(/^rc\s+/, '')
    .trim();
}

export const LeaguesManagementPanel: React.FC = () => {
  const [catalog, setCatalog] = useState<CustomChampionshipEntry[]>(() => getCustomCatalog());
  const [standaloneTeams, setStandaloneTeams] = useState<Record<string, string>>(() => getCustomTeams());

  // Search & Sport Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<'all' | CustomSportType>('all');

  // Accordion open state
  const [expandedChampId, setExpandedChampId] = useState<string | null>(() => {
    const initial = getCustomCatalog();
    return initial.length > 0 ? initial[0].id : null;
  });

  // "+ Nouveau championnat" / Edit championship form
  const [isChampFormOpen, setIsChampFormOpen] = useState(false);
  const [editingChampId, setEditingChampId] = useState<string | null>(null);
  const [champName, setChampName] = useState('');
  const [champSport, setChampSport] = useState<CustomSportType>('foot');
  const [champLogoUrl, setChampLogoUrl] = useState('');
  const [champPreviewErr, setChampPreviewErr] = useState(false);
  const [champUploadingFile, setChampUploadingFile] = useState(false);
  const champFileInputRef = useRef<HTMLInputElement | null>(null);

  // Per-championship inline "+ Ajouter une équipe" / Edit team form
  const [activeTeamFormChampId, setActiveTeamFormChampId] = useState<string | null>(null);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamLogoUrl, setTeamLogoUrl] = useState('');
  const [teamPreviewErr, setTeamPreviewErr] = useState(false);
  const [teamUploadingFile, setTeamUploadingFile] = useState(false);
  const teamFileInputRef = useRef<HTMLInputElement | null>(null);

  // Batch upload per championship
  const [batchChampId, setBatchChampId] = useState<string | null>(null);
  const [batchItems, setBatchItems] = useState<BatchLogoDraft[]>([]);
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const batchAddMoreInputRef = useRef<HTMLInputElement | null>(null);
  const batchObjectUrlsRef = useRef<string[]>([]);

  // Collapsible helpers
  const [showQuickGithubHelper, setShowQuickGithubHelper] = useState(false);
  const [showSupabaseSetup, setShowSupabaseSetup] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [syncingSupabase, setSyncingSupabase] = useState(false);

  // Confirmations & feedback
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteChampId, setConfirmDeleteChampId] = useState<string | null>(null);
  const [confirmDeleteTeamKey, setConfirmDeleteTeamKey] = useState<string | null>(null);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  const notifySuccess = (msg: string) => {
    setSuccessMsg(msg);
    setErrorMsg('');
    window.setTimeout(() => setSuccessMsg(''), 4500);
  };

  const refreshAll = (nextCatalog?: CustomChampionshipEntry[]) => {
    setCatalog(nextCatalog || getCustomCatalog());
    setStandaloneTeams(getCustomTeams());
  };

  useEffect(() => {
    const handleLogosUpdated = () => {
      refreshAll();
    };
    window.addEventListener(LOGOS_UPDATED_EVENT, handleLogosUpdated);
    return () => {
      window.removeEventListener(LOGOS_UPDATED_EVENT, handleLogosUpdated);
    };
  }, []);

  // Cleanup any created object URLs on unmount
  useEffect(() => {
    return () => {
      batchObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      batchObjectUrlsRef.current = [];
    };
  }, []);

  const clearBatchDraft = () => {
    batchObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    batchObjectUrlsRef.current = [];
    setBatchItems([]);
    setBatchChampId(null);
    setBatchProgress({ done: 0, total: 0 });
  };

  const handleSyncSupabaseNow = async () => {
    if (!isSupabaseConfigured()) {
      setErrorMsg(
        'Vos équipes sont bien sauvegardées en local dans ce navigateur. Pour les envoyer vers Supabase depuis cet aperçu AI Studio, ajoutez votre clé « VITE_SUPABASE_ANON_KEY » dans les Secrets AI Studio (ou ouvrez votre site Netlify si la clé y est déjà), puis recliquez sur « Synchro Supabase ».'
      );
      return;
    }
    setSyncingSupabase(true);
    setErrorMsg('');
    const res = await syncLogosFromSupabase();
    setSyncingSupabase(false);
    if (res.ok) {
      refreshAll(res.catalog);
      const migratedNote =
        res.migratedCount && res.migratedCount > 0
          ? ` (dont ${res.migratedCount} logo${res.migratedCount > 1 ? 's' : ''} local${res.migratedCount > 1 ? 'aux' : ''} envoyé${res.migratedCount > 1 ? 's' : ''} vers Supabase Storage)`
          : '';
      notifySuccess(
        `Catalogue synchronisé avec Supabase (${res.catalog.length} championnat${res.catalog.length > 1 ? 's' : ''})${migratedNote}.`
      );
    } else {
      setErrorMsg(`Synchro Supabase : ${res.error || 'table ou dossier introuvable'}. Exécutez le SQL ci-dessous une seule fois.`);
      setShowSupabaseSetup(true);
    }
  };

  const openNewChampionshipForm = () => {
    setEditingChampId(null);
    setChampName('');
    setChampSport('foot');
    setChampLogoUrl('');
    setChampPreviewErr(false);
    setErrorMsg('');
    setIsChampFormOpen(true);
  };

  const openEditChampionshipForm = (entry: CustomChampionshipEntry) => {
    setEditingChampId(entry.id);
    setChampName(entry.name);
    setChampSport(entry.sport);
    setChampLogoUrl(entry.logoUrl || getLeagueLogoUrl(entry.name) || '');
    setChampPreviewErr(false);
    setErrorMsg('');
    setIsChampFormOpen(true);
  };

  const handleUploadChampionshipLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const hint = champName.trim() || extractTeamNameFromFilename(file.name) || 'championnat';
    if (!champName.trim()) {
      const inferred = extractTeamNameFromFilename(file.name);
      if (inferred) setChampName(inferred);
    }

    setChampUploadingFile(true);
    setErrorMsg('');
    const res = await uploadLogoAssetToSupabase(file, 'championships', hint);
    setChampUploadingFile(false);

    setChampLogoUrl(res.url);
    setChampPreviewErr(false);

    if (res.storedIn === 'supabase') {
      notifySuccess('Logo du championnat envoyé sur Supabase Storage ! Cliquez sur Enregistrer.');
    } else if (!isSupabaseConfigured()) {
      setErrorMsg(
        'Logo enregistré en local dans ce navigateur. Pour l’envoyer directement sur Supabase depuis AI Studio, ajoutez « VITE_SUPABASE_ANON_KEY » dans les Secrets AI Studio (les logos locaux seront envoyés automatiquement lors du clic sur « Synchro Supabase »).'
      );
    } else {
      setErrorMsg(
        `Logo chargé en local uniquement (${res.errorMessage || 'bucket Supabase « logos » non créé'}). Exécutez le SQL ci-dessous pour le rendre permanent.`
      );
      setShowSupabaseSetup(true);
    }
  };

  const handleSaveChampionship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!champName.trim()) {
      setErrorMsg('Veuillez entrer un nom de championnat.');
      return;
    }

    const updated = upsertCustomChampionship({
      id: editingChampId || undefined,
      name: champName.trim(),
      sport: champSport,
      logoUrl: champLogoUrl.trim(),
    });

    const createdOrEdited = updated.find(
      (c) => c.name.trim().toLowerCase() === champName.trim().toLowerCase()
    );
    if (createdOrEdited) {
      setExpandedChampId(createdOrEdited.id);
      setBrokenLogos((prev) => ({ ...prev, [`champ_${createdOrEdited.id}`]: false }));
    }

    refreshAll(updated);
    notifySuccess(
      editingChampId
        ? `Championnat « ${champName.trim()} » modifié !`
        : `Championnat « ${champName.trim()} » ajouté !`
    );
    setIsChampFormOpen(false);
    setEditingChampId(null);
    setChampName('');
    setChampLogoUrl('');
  };

  const handleDeleteChampionship = (id: string, name: string) => {
    const updated = deleteCustomChampionship(id);
    if (expandedChampId === id) {
      setExpandedChampId(updated.length > 0 ? updated[0].id : null);
    }
    if (activeTeamFormChampId === id) {
      setActiveTeamFormChampId(null);
      setEditingTeamId(null);
    }
    if (batchChampId === id) {
      clearBatchDraft();
    }
    setConfirmDeleteChampId(null);
    refreshAll(updated);
    notifySuccess(`Championnat « ${name} » supprimé.`);
  };

  const openAddTeamForm = (champId: string) => {
    setExpandedChampId(champId);
    setActiveTeamFormChampId(champId);
    setEditingTeamId(null);
    setTeamName('');
    setTeamLogoUrl('');
    setTeamPreviewErr(false);
    setErrorMsg('');
  };

  const openEditTeamForm = (champId: string, team: CustomTeamEntry) => {
    setExpandedChampId(champId);
    setActiveTeamFormChampId(champId);
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setTeamLogoUrl(team.logoUrl);
    setTeamPreviewErr(false);
    setErrorMsg('');
  };

  const handleUploadSingleTeamLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const extracted = extractTeamNameFromFilename(file.name);
    const hint = teamName.trim() || extracted || 'equipe';
    if (!teamName.trim() && extracted) {
      setTeamName(extracted);
    }

    setTeamUploadingFile(true);
    setErrorMsg('');
    const res = await uploadLogoAssetToSupabase(file, 'teams', hint);
    setTeamUploadingFile(false);

    setTeamLogoUrl(res.url);
    setTeamPreviewErr(false);

    if (res.storedIn === 'supabase') {
      notifySuccess('Logo équipe envoyé sur Supabase Storage !');
    } else if (!isSupabaseConfigured()) {
      setErrorMsg(
        'Logo chargé en local dans ce navigateur. Ajoutez « VITE_SUPABASE_ANON_KEY » dans les Secrets AI Studio pour le transférer sur Supabase Storage avec « Synchro Supabase ».'
      );
    } else {
      setErrorMsg(
        `Logo chargé en local uniquement (${res.errorMessage || 'bucket Supabase non prêt'}). Exécutez le SQL ci-dessous.`
      );
      setShowSupabaseSetup(true);
    }
  };

  const handleSaveTeam = (e: React.FormEvent, champId: string) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setErrorMsg("Veuillez saisir le nom de l'équipe.");
      return;
    }
    if (!teamLogoUrl.trim()) {
      setErrorMsg("Veuillez téléverser un logo ou coller son URL.");
      return;
    }

    const updated = upsertCustomTeamInChampionship(champId, {
      id: editingTeamId || undefined,
      name: teamName.trim(),
      logoUrl: teamLogoUrl.trim(),
    });

    setBrokenLogos((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`team_${champId}_`)) {
          delete next[k];
        }
      });
      return next;
    });
    refreshAll(updated);
    notifySuccess(
      editingTeamId
        ? `Équipe « ${teamName.trim()} » modifiée !`
        : `Équipe « ${teamName.trim()} » ajoutée !`
    );
    setActiveTeamFormChampId(null);
    setEditingTeamId(null);
    setTeamName('');
    setTeamLogoUrl('');
  };

  const handleDeleteTeam = (champId: string, teamId: string, name: string) => {
    const updated = deleteCustomTeamFromChampionship(champId, teamId);
    setConfirmDeleteTeamKey(null);
    refreshAll(updated);
    notifySuccess(`Équipe « ${name} » supprimée.`);
  };

  const handleSelectBatchFiles = (champId: string, fileList: FileList | null, append = false) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((f) => {
      const lower = f.name.toLowerCase();
      return (
        f.type.startsWith('image/') ||
        /\.(svg|png|webp|jpe?g|gif|avif)$/i.test(lower)
      );
    });

    if (files.length === 0) {
      setErrorMsg('Aucun fichier image valide (.svg, .png, .webp, .jpg) sélectionné.');
      return;
    }

    const drafts: BatchLogoDraft[] = files.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      batchObjectUrlsRef.current.push(previewUrl);
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: extractTeamNameFromFilename(file.name) || `Équipe ${idx + 1}`,
        previewUrl,
      };
    });

    setExpandedChampId(champId);
    setErrorMsg('');

    if (append && batchChampId === champId) {
      setBatchItems((prev) => [...prev, ...drafts]);
    } else {
      batchObjectUrlsRef.current = drafts.map((d) => d.previewUrl);
      setBatchChampId(champId);
      setBatchItems(drafts);
    }
  };

  const handleUpdateBatchItemName = (draftId: string, nextName: string) => {
    setBatchItems((prev) =>
      prev.map((item) => (item.id === draftId ? { ...item, name: nextName } : item))
    );
  };

  const handleRemoveBatchItem = (draftId: string) => {
    setBatchItems((prev) => {
      const target = prev.find((i) => i.id === draftId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        batchObjectUrlsRef.current = batchObjectUrlsRef.current.filter((u) => u !== target.previewUrl);
      }
      const next = prev.filter((i) => i.id !== draftId);
      if (next.length === 0) {
        setBatchChampId(null);
      }
      return next;
    });
  };

  const handleConfirmBatchImport = async (champ: CustomChampionshipEntry) => {
    const validDrafts = batchItems.filter((item) => item.name.trim().length > 0);
    if (validDrafts.length === 0) {
      setErrorMsg("Veuillez garder au moins un logo avec un nom d'équipe valide.");
      return;
    }

    setBatchUploading(true);
    setBatchProgress({ done: 0, total: validDrafts.length });
    setErrorMsg('');

    const uploadedTeams: Array<{ name: string; logoUrl: string }> = new Array(validDrafts.length);
    let supabaseCount = 0;
    let localCount = 0;
    let lastStorageError = '';
    let completed = 0;

    // Upload with bounded concurrency (3 files at a time)
    const concurrency = 3;
    let nextIdx = 0;

    const worker = async () => {
      while (nextIdx < validDrafts.length) {
        const currentIdx = nextIdx++;
        const draft = validDrafts[currentIdx];
        const cleanName = draft.name.trim();
        const res = await uploadLogoAssetToSupabase(draft.file, 'teams', cleanName);
        uploadedTeams[currentIdx] = { name: cleanName, logoUrl: res.url };
        if (res.storedIn === 'supabase') {
          supabaseCount++;
        } else {
          localCount++;
          if (res.errorMessage) lastStorageError = res.errorMessage;
        }
        completed++;
        setBatchProgress({ done: completed, total: validDrafts.length });
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrency, validDrafts.length) }, () => worker())
    );

    const updatedCatalog = upsertCustomTeamsBatchInChampionship(
      champ.id,
      uploadedTeams.filter(Boolean)
    );
    const syncRes = await syncLogosToSupabase(updatedCatalog);

    setBatchUploading(false);
    setBrokenLogos((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`team_${champ.id}_`)) {
          delete next[k];
        }
      });
      return next;
    });

    clearBatchDraft();
    refreshAll(updatedCatalog);

    if (localCount === 0 && syncRes.ok) {
      notifySuccess(
        `✅ ${validDrafts.length} logo${validDrafts.length > 1 ? 's' : ''} importé${validDrafts.length > 1 ? 's' : ''} dans « ${champ.name} » et synchronisé${validDrafts.length > 1 ? 's' : ''} sur Supabase !`
      );
    } else if (!isSupabaseConfigured()) {
      setErrorMsg(
        `✅ ${validDrafts.length} équipe(s) enregistrée(s) localement dans « ${champ.name} » (rien n’est perdu !). La clé « VITE_SUPABASE_ANON_KEY » manque dans cet aperçu AI Studio : ajoutez-la dans les Secrets AI Studio puis cliquez sur « Synchro Supabase » pour tout envoyer vers Supabase.`
      );
    } else if (supabaseCount > 0 && !syncRes.ok) {
      setErrorMsg(
        `Images envoyées (${supabaseCount}), mais la table « logo_catalog » n’existe pas encore (${syncRes.error || 'erreur SQL'}). Exécutez le SQL ci-dessous puis cliquez sur « Synchro Supabase ».`
      );
      setShowSupabaseSetup(true);
    } else {
      setErrorMsg(
        `${validDrafts.length} équipe(s) enregistrée(s) en local uniquement (${lastStorageError || syncRes.error || 'Supabase non initialisé'}). Exécutez le SQL ci-dessous pour activer Supabase Storage.`
      );
      setShowSupabaseSetup(true);
    }
  };

  const handleQuickActivateGithubLeague = (item: typeof QUICK_GITHUB_LEAGUES[number]) => {
    const existing = catalog.find(
      (c) => c.name.trim().toLowerCase() === item.name.toLowerCase() || c.id === item.key
    );
    let targetId = existing?.id;
    let updated = catalog;
    if (!existing) {
      updated = upsertCustomChampionship({
        name: item.name,
        sport: item.sport,
        logoUrl: getLeagueLogoUrl(item.key) || item.val,
      });
      const created = updated.find((c) => c.name.toLowerCase() === item.name.toLowerCase());
      targetId = created?.id;
      refreshAll(updated);
    }
    if (targetId) {
      setSportFilter('all');
      setSearchQuery('');
      setExpandedChampId(targetId);
      openAddTeamForm(targetId);
      setShowQuickGithubHelper(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_LOGOS_SETUP_SQL);
      setSqlCopied(true);
      window.setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      setErrorMsg('Impossible de copier automatiquement — sélectionnez le SQL manuellement.');
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((c) => {
      if (sportFilter !== 'all' && c.sport !== sportFilter) return false;
      if (!q) return true;
      const champMatches = c.name.toLowerCase().includes(q);
      const teamMatches = c.teams.some((t) => t.name.toLowerCase().includes(q));
      return champMatches || teamMatches;
    });
  }, [catalog, sportFilter, searchQuery]);

  // Teams added directly from a ticket (outside any championship group)
  const ungroupedTeams = useMemo(() => {
    const catalogTeamKeys = new Set<string>();
    catalog.forEach((c) => {
      c.teams.forEach((t) => {
        catalogTeamKeys.add(t.name.trim().toLowerCase());
        catalogTeamKeys.add(t.id.trim().toLowerCase());
      });
    });

    const dedup = new Map<string, { name: string; logoUrl: string }>();
    (Object.entries(standaloneTeams) as Array<[string, string]>).forEach(([k, url]) => {
      const clean = k.trim().toLowerCase();
      if (!clean || catalogTeamKeys.has(clean) || typeof url !== 'string') return;
      if (!dedup.has(url)) {
        dedup.set(url, {
          name: k.charAt(0).toUpperCase() + k.slice(1),
          logoUrl: normalizeDirectLogoUrl(url),
        });
      }
    });
    return Array.from(dedup.values());
  }, [catalog, standaloneTeams]);

  const normalizedChampPreview = normalizeDirectLogoUrl(champLogoUrl);
  const normalizedTeamPreview = normalizeDirectLogoUrl(teamLogoUrl);

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* EN-TÊTE : Titre à gauche + Synchro Supabase + Bouton + Nouveau championnat à droite */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[19px] sm:text-[21px] font-extrabold text-white tracking-tight">
            Championnats &amp; Équipes
          </h2>
          <p className="text-[12px] text-[#9aa7bd] mt-0.5">
            Téléversez vos logos (fichier unique ou par lot) — stockés sur Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSyncSupabaseNow}
            disabled={syncingSupabase}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#151518] hover:bg-[#1d1d21] border border-[#313137] text-[#cbd5e1] hover:text-white text-[12px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            title="Synchroniser le catalogue avec Supabase"
          >
            <RefreshCw size={14} className={syncingSupabase ? 'animate-spin text-[#34d399]' : ''} />
            <span>Synchro Supabase</span>
          </button>

          <button
            type="button"
            onClick={openNewChampionshipForm}
            className="min-h-[42px] px-4 rounded-xl bg-[#34d399] hover:bg-[#2ec48e] text-[#0e0e11] text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>Nouveau championnat</span>
          </button>
        </div>
      </div>

      {/* BARRE RECHERCHE + FILTRE SPORT */}
      <div className="bg-[#151518] border border-[#27272c] rounded-xl p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7c8ba3] pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un championnat ou une équipe..."
            className="w-full min-h-[40px] pl-9 pr-3 rounded-lg bg-[#0e0e11] border border-[#27272c] text-[13px] text-white placeholder-[#6b7b94] focus:outline-none focus:border-[#34d399]"
          />
        </div>

        <select
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value as 'all' | CustomSportType)}
          className="min-h-[40px] px-3.5 rounded-lg bg-[#0e0e11] border border-[#27272c] text-[13px] font-semibold text-white focus:outline-none focus:border-[#34d399] cursor-pointer"
        >
          <option value="all">Tous les sports</option>
          <option value="foot">⚽️ Football</option>
          <option value="basket">🏀 Basketball</option>
          <option value="tennis">🎾 Tennis</option>
          <option value="sport_us">🇺🇸 Sports US</option>
          <option value="autre">🏆 Autre sport</option>
        </select>
      </div>

      {/* MESSAGES FEEDBACK */}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[12px] px-4 py-2.5 rounded-xl flex items-center gap-2 font-semibold">
          <Check size={15} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-[12px] px-4 py-2.5 rounded-xl flex items-center gap-2 font-semibold">
          <AlertCircle size={15} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* FORMULAIRE + NOUVEAU CHAMPIONNAT (ou Modification) */}
      {isChampFormOpen && (
        <div className="bg-[#151518] border border-[#34d399]/50 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#27272c] pb-3">
            <h3 className="text-[13px] font-extrabold text-[#34d399] uppercase tracking-wider flex items-center gap-2">
              <Plus size={15} />
              <span>{editingChampId ? 'Modifier le championnat' : 'Nouveau championnat'}</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setIsChampFormOpen(false);
                setEditingChampId(null);
              }}
              className="text-[#9aa7bd] hover:text-white p-1 cursor-pointer"
              aria-label="Fermer"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSaveChampionship} className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#9aa7bd] font-semibold mb-1">
                Nom du championnat *
              </label>
              <input
                type="text"
                value={champName}
                onChange={(e) => setChampName(e.target.value)}
                placeholder="ex: Ligue 1, Premier League, Pro A..."
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[13px] text-white focus:outline-none focus:border-[#34d399]"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#9aa7bd] font-semibold mb-1">
                Type de sport *
              </label>
              <select
                value={champSport}
                onChange={(e) => setChampSport(e.target.value as CustomSportType)}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[13px] text-white focus:outline-none focus:border-[#34d399] cursor-pointer"
              >
                <option value="foot">⚽️ Football</option>
                <option value="basket">🏀 Basketball</option>
                <option value="tennis">🎾 Tennis</option>
                <option value="sport_us">🇺🇸 Sports US</option>
                <option value="autre">🏆 Autre sport</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-[#9aa7bd] font-semibold mb-1">
                Logo (Téléverser un fichier ou URL)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={champLogoUrl}
                  onChange={(e) => {
                    setChampLogoUrl(e.target.value);
                    setChampPreviewErr(false);
                  }}
                  placeholder="URL ou cliquez sur Téléverser →"
                  className="flex-1 min-w-0 min-h-[40px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[13px] text-white focus:outline-none focus:border-[#34d399]"
                />
                <input
                  ref={champFileInputRef}
                  type="file"
                  accept=".svg,.png,.webp,.jpg,.jpeg,image/*"
                  onChange={handleUploadChampionshipLogoFile}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={champUploadingFile}
                  onClick={() => champFileInputRef.current?.click()}
                  className="shrink-0 min-h-[40px] px-3 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  title="Téléverser un fichier SVG, PNG ou WebP"
                >
                  {champUploadingFile ? (
                    <Loader2 size={14} className="animate-spin text-[#34d399]" />
                  ) : (
                    <Upload size={14} className="text-[#34d399]" />
                  )}
                  <span>Téléverser</span>
                </button>
              </div>
            </div>

            {normalizedChampPreview && (
              <div className="md:col-span-3 flex items-center gap-3 bg-[#0e0e11] border border-[#27272c] rounded-lg px-3 py-2">
                <div className="w-9 h-9 rounded-lg bg-[#151518] border border-[#313137] flex items-center justify-center shrink-0">
                  {!champPreviewErr ? (
                    <img
                      src={normalizedChampPreview}
                      alt="Aperçu"
                      referrerPolicy="no-referrer"
                      onError={() => setChampPreviewErr(true)}
                      className="w-6 h-6 object-contain"
                    />
                  ) : (
                    <Award size={16} className="text-[#f7c600]" />
                  )}
                </div>
                <span className={`text-[12px] ${champPreviewErr ? 'text-red-400' : 'text-emerald-400'}`}>
                  {champPreviewErr
                    ? 'Lien inaccessible — téléversez le fichier directement avec le bouton Téléverser.'
                    : 'Aperçu logo OK'}
                </span>
              </div>
            )}

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                disabled={champUploadingFile}
                className="min-h-[40px] px-4 rounded-lg bg-[#34d399] hover:bg-[#2ec48e] text-[#0e0e11] text-[13px] font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check size={15} />
                <span>{editingChampId ? 'Enregistrer' : 'Créer le championnat'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsChampFormOpen(false);
                  setEditingChampId(null);
                }}
                className="min-h-[40px] px-4 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-[#e8edf5] text-[13px] font-bold cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LISTE EN ACCORDÉON DES CHAMPIONNATS & ÉQUIPES */}
      {filteredCatalog.length === 0 ? (
        <div className="bg-[#151518] border border-dashed border-[#313137] rounded-xl p-8 text-center space-y-3">
          <Award className="w-8 h-8 text-[#34d399] mx-auto" />
          <div className="space-y-1">
            <p className="text-[14px] font-bold text-white">
              {catalog.length === 0
                ? 'Aucun championnat personnalisé ajouté pour le moment'
                : 'Aucun résultat pour cette recherche'}
            </p>
            <p className="text-[12px] text-[#9aa7bd] max-w-lg mx-auto">
              Commencez par créer vos championnats avec{' '}
              <strong className="text-[#34d399]">« + Nouveau championnat »</strong>, puis cliquez sur un championnat pour téléverser ses logos d’équipes par lot.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCatalog.map((champ) => {
            const isExpanded = expandedChampId === champ.id;
            const isAddingHere = activeTeamFormChampId === champ.id;
            const isBatchHere = batchChampId === champ.id && batchItems.length > 0;
            const resolvedChampLogo = champ.logoUrl || getLeagueLogoUrl(champ.name) || '';
            const champHasLogoErr = brokenLogos[`champ_${champ.id}`];
            const needsChampLogo = !resolvedChampLogo || champHasLogoErr;
            const sportMeta = SPORT_LABELS[champ.sport] || SPORT_LABELS.autre;

            // Existing normalized team keys in this championship for New vs Update detection
            const existingTeamKeys = new Set<string>();
            champ.teams.forEach((t) => {
              const nk = normalizeCompareKey(t.name);
              if (nk) existingTeamKeys.add(nk);
              existingTeamKeys.add(t.name.trim().toLowerCase());
            });

            return (
              <div
                key={champ.id}
                className="bg-[#151518] border border-[#27272c] rounded-xl overflow-hidden transition"
              >
                {/* Ligne en-tête cliquable du championnat */}
                <div className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#1d1d21] transition">
                  <button
                    type="button"
                    onClick={() => setExpandedChampId(isExpanded ? null : champ.id)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer bg-transparent border-0 p-0"
                  >
                    <span className="text-lg shrink-0" aria-hidden="true">
                      {sportMeta.emoji}
                    </span>

                    <div className="w-9 h-9 rounded-lg bg-[#0e0e11] border border-[#27272c] flex items-center justify-center shrink-0">
                      {resolvedChampLogo && !champHasLogoErr ? (
                        <img
                          src={resolvedChampLogo}
                          alt={champ.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenLogos((prev) => ({ ...prev, [`champ_${champ.id}`]: true }))
                          }
                          className="w-6 h-6 object-contain"
                        />
                      ) : (
                        <Award size={16} className="text-[#f7c600]" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[14px] sm:text-[15px] font-extrabold text-white truncate">
                        {champ.name}
                      </p>
                      <p className="text-[11px] text-[#9aa7bd]">
                        {sportMeta.label} · {champ.teams.length} équipe{champ.teams.length > 1 ? 's' : ''}
                      </p>
                    </div>
                  </button>

                  {/* Actions à droite */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {needsChampLogo && (
                      <button
                        type="button"
                        onClick={() => openEditChampionshipForm(champ)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[11px] font-bold cursor-pointer hidden sm:inline-flex items-center gap-1"
                        title="Remplacer le logo cassé ou manquant"
                      >
                        <Upload size={12} />
                        <span>Remplacer logo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditChampionshipForm(champ)}
                      className="p-2 rounded-lg text-[#9aa7bd] hover:text-white hover:bg-[#1d1d21] transition cursor-pointer"
                      title="Modifier ce championnat"
                    >
                      <Pencil size={15} />
                    </button>

                    {confirmDeleteChampId === champ.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteChampionship(champ.id, champ.name)}
                          className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Supprimer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteChampId(null)}
                          className="px-2 py-1 rounded bg-[#1d1d21] text-[#cbd5e1] text-[11px] cursor-pointer"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteChampId(champ.id)}
                        className="p-2 rounded-lg text-[#9aa7bd] hover:text-red-400 hover:bg-[#1d1d21] transition cursor-pointer"
                        title="Supprimer ce championnat"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedChampId(isExpanded ? null : champ.id)}
                      className="p-2 rounded-lg text-[#9aa7bd] hover:text-white hover:bg-[#1d1d21] transition cursor-pointer"
                      aria-label={isExpanded ? 'Replier' : 'Déplier'}
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {/* Contenu déplié du championnat */}
                {isExpanded && (
                  <div className="border-t border-[#27272c] bg-[#0e0e11] p-4 space-y-3.5">
                    {/* Barre "Équipes de ..." + Boutons Batch & Ajouter */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-[#e8edf5]">
                        <span>Équipes de</span>
                        {resolvedChampLogo && !champHasLogoErr && (
                          <img
                            src={resolvedChampLogo}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-4 h-4 object-contain"
                          />
                        )}
                        <span className="text-white font-extrabold">{champ.name}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 text-[12px] font-extrabold flex items-center gap-1.5 transition cursor-pointer">
                          <FolderUp size={14} />
                          <span>Importer des logos en lot</span>
                          <input
                            type="file"
                            multiple
                            accept=".svg,.png,.webp,.jpg,.jpeg,image/*"
                            onChange={(e) => {
                              handleSelectBatchFiles(champ.id, e.target.files, false);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => openAddTeamForm(champ.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#34d399]/15 hover:bg-[#34d399]/25 border border-[#34d399]/40 text-[#34d399] text-[12px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>Ajouter une équipe</span>
                        </button>
                      </div>
                    </div>

                    {/* ZONE D'IMPORT PAR LOT (APERÇU + ÉDITION DES NOMS ABRÉGÉS) */}
                    {isBatchHere && (
                      <div className="bg-[#151518] border border-sky-500/40 rounded-xl p-3.5 sm:p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272c] pb-2.5">
                          <div>
                            <h4 className="text-[13px] font-extrabold text-sky-300 flex items-center gap-1.5">
                              <FolderUp size={15} />
                              <span>
                                Import par lot — {batchItems.length} logo{batchItems.length > 1 ? 's' : ''} prêt{batchItems.length > 1 ? 's' : ''}
                              </span>
                            </h4>
                            <p className="text-[11px] text-[#9aa7bd] mt-0.5">
                              Vérifiez ou abrégez les noms d’équipes avant d’enregistrer (ex : PSG, OM, OL…). Les équipes déjà existantes seront mises à jour automatiquement.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              ref={batchAddMoreInputRef}
                              type="file"
                              multiple
                              accept=".svg,.png,.webp,.jpg,.jpeg,image/*"
                              onChange={(e) => {
                                handleSelectBatchFiles(champ.id, e.target.files, true);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                            <button
                              type="button"
                              disabled={batchUploading}
                              onClick={() => batchAddMoreInputRef.current?.click()}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-[#e8edf5] text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Plus size={13} />
                              <span>Ajouter fichiers</span>
                            </button>
                            <button
                              type="button"
                              disabled={batchUploading}
                              onClick={clearBatchDraft}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-[#cbd5e1] text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Annuler
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                          {batchItems.map((draft) => {
                            const draftKey = normalizeCompareKey(draft.name);
                            const isUpdate =
                              Boolean(draftKey && existingTeamKeys.has(draftKey)) ||
                              existingTeamKeys.has(draft.name.trim().toLowerCase());

                            return (
                              <div
                                key={draft.id}
                                className="flex items-center gap-2.5 bg-[#0e0e11] border border-[#27272c] rounded-lg p-2"
                              >
                                <div className="w-9 h-9 rounded-lg bg-[#151518] border border-[#27272c] flex items-center justify-center shrink-0">
                                  <img
                                    src={draft.previewUrl}
                                    alt={draft.name}
                                    className="w-7 h-7 object-contain"
                                  />
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <input
                                    type="text"
                                    value={draft.name}
                                    disabled={batchUploading}
                                    onChange={(e) => handleUpdateBatchItemName(draft.id, e.target.value)}
                                    placeholder="Nom exact / abrégé"
                                    className="w-full px-2 py-1 rounded bg-[#151518] border border-[#313137] text-[12px] font-bold text-white focus:outline-none focus:border-sky-400"
                                  />
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-[10px] text-[#7c8ba3] truncate">
                                      {draft.file.name}
                                    </span>
                                    <span
                                      className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        isUpdate
                                          ? 'bg-amber-500/15 text-amber-300'
                                          : 'bg-emerald-500/15 text-emerald-400'
                                      }`}
                                    >
                                      {isUpdate ? 'Mise à jour' : 'Nouveau'}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={batchUploading}
                                  onClick={() => handleRemoveBatchItem(draft.id)}
                                  className="p-1 text-[#7c8ba3] hover:text-red-400 cursor-pointer shrink-0 disabled:opacity-40"
                                  title="Retirer du lot"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {batchUploading ? (
                            <div className="flex-1 min-w-[200px] space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
                                <span className="flex items-center gap-1.5">
                                  <Loader2 size={13} className="animate-spin" />
                                  <span>Envoi et optimisation en cours...</span>
                                </span>
                                <span>
                                  {batchProgress.done} / {batchProgress.total}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#0e0e11] overflow-hidden">
                                <div
                                  className="h-full bg-sky-400 transition-all duration-200"
                                  style={{
                                    width: `${batchProgress.total > 0 ? Math.round((batchProgress.done / batchProgress.total) * 100) : 0}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#9aa7bd]">
                              SVG conservés nets · PNG/JPG optimisés automatiquement
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={batchUploading || batchItems.length === 0}
                            onClick={() => handleConfirmBatchImport(champ)}
                            className="min-h-[38px] px-4 rounded-lg bg-[#34d399] hover:bg-[#2ec48e] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {batchUploading ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Check size={14} strokeWidth={2.5} />
                            )}
                            <span>
                              {batchUploading
                                ? `Import (${batchProgress.done}/${batchProgress.total})...`
                                : `Enregistrer tout le lot (${batchItems.filter((i) => i.name.trim()).length})`}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* FORMULAIRE AJOUT / MODIFICATION D'UNE ÉQUIPE UNIQUE */}
                    {isAddingHere && (
                      <form
                        onSubmit={(e) => handleSaveTeam(e, champ.id)}
                        className="bg-[#151518] border border-[#313137] rounded-xl p-3.5 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={teamName}
                            onChange={(e) => setTeamName(e.target.value)}
                            placeholder="Nom de l'équipe (ex: PSG, OM...)"
                            className="w-full min-h-[40px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[13px] text-white placeholder-[#7c8ba3] focus:outline-none focus:border-[#34d399]"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={teamLogoUrl}
                              onChange={(e) => {
                                setTeamLogoUrl(e.target.value);
                                setTeamPreviewErr(false);
                              }}
                              placeholder="URL logo ou Téléverser un fichier →"
                              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-lg bg-[#0e0e11] border border-[#313137] text-[13px] text-white placeholder-[#7c8ba3] focus:outline-none focus:border-[#34d399]"
                            />
                            <input
                              ref={teamFileInputRef}
                              type="file"
                              accept=".svg,.png,.webp,.jpg,.jpeg,image/*"
                              onChange={handleUploadSingleTeamLogoFile}
                              className="hidden"
                            />
                            <button
                              type="button"
                              disabled={teamUploadingFile}
                              onClick={() => teamFileInputRef.current?.click()}
                              className="shrink-0 min-h-[40px] px-3 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-[#e8edf5] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                              title="Téléverser le logo depuis votre ordinateur"
                            >
                              {teamUploadingFile ? (
                                <Loader2 size={14} className="animate-spin text-[#34d399]" />
                              ) : (
                                <Upload size={14} className="text-[#34d399]" />
                              )}
                              <span>Fichier</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              disabled={teamUploadingFile}
                              className="min-h-[38px] px-4 rounded-lg bg-[#34d399] hover:bg-[#2ec48e] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Check size={14} strokeWidth={2.5} />
                              <span>{editingTeamId ? 'Enregistrer' : 'Ajouter'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTeamFormChampId(null);
                                setEditingTeamId(null);
                              }}
                              className="min-h-[38px] px-3.5 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-[#e8edf5] text-[12px] font-bold cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>

                          {normalizedTeamPreview && (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded bg-[#0e0e11] border border-[#313137] flex items-center justify-center shrink-0">
                                {!teamPreviewErr ? (
                                  <img
                                    src={normalizedTeamPreview}
                                    alt="Aperçu"
                                    referrerPolicy="no-referrer"
                                    onError={() => setTeamPreviewErr(true)}
                                    className="w-6 h-6 object-contain"
                                  />
                                ) : (
                                  <Shield size={14} className="text-red-400" />
                                )}
                              </div>
                              <span
                                className={`text-[11px] ${
                                  teamPreviewErr ? 'text-red-400' : 'text-emerald-400'
                                }`}
                              >
                                {teamPreviewErr ? 'Image inaccessible' : 'Logo prêt'}
                              </span>
                            </div>
                          )}
                        </div>
                      </form>
                    )}

                    {/* Grille 3 colonnes des équipes du championnat */}
                    {champ.teams.length === 0 ? (
                      <p className="text-[12px] text-[#9aa7bd] py-2 text-center">
                        Aucune équipe dans ce championnat. Utilisez « Importer des logos en lot » ou « + Ajouter une équipe ».
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {champ.teams.map((team) => {
                          const teamErrKey = `team_${champ.id}_${team.id}`;
                          const teamDeleteKey = `${champ.id}_${team.id}`;
                          const hasErr = brokenLogos[teamErrKey];

                          return (
                            <div
                              key={team.id}
                              className="flex items-center justify-between gap-2 bg-[#151518] border border-[#27272c] hover:border-[#404048] rounded-lg px-3 py-2 transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded flex items-center justify-center shrink-0 bg-[#0e0e11]">
                                  {team.logoUrl && !hasErr ? (
                                    <img
                                      src={normalizeDirectLogoUrl(team.logoUrl)}
                                      alt={team.name}
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setBrokenLogos((prev) => ({ ...prev, [teamErrKey]: true }))
                                      }
                                      className="w-6 h-6 object-contain"
                                    />
                                  ) : (
                                    <Shield size={14} className="text-[#f7c600]" />
                                  )}
                                </div>
                                <span className="text-[13px] font-bold text-white truncate">
                                  {team.name}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditTeamForm(champ.id, team)}
                                  className="p-1.5 rounded text-[#7c8ba3] hover:text-white hover:bg-[#1d1d21] transition cursor-pointer"
                                  title="Modifier le nom ou remplacer le logo"
                                >
                                  <Pencil size={13} />
                                </button>

                                {confirmDeleteTeamKey === teamDeleteKey ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTeam(champ.id, team.id, team.name)}
                                      className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                                    >
                                      Oui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTeamKey(null)}
                                      className="px-1.5 py-0.5 rounded bg-[#1d1d21] text-[#cbd5e1] text-[10px] cursor-pointer"
                                    >
                                      Non
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTeamKey(teamDeleteKey)}
                                    className="p-1.5 rounded text-[#7c8ba3] hover:text-red-400 hover:bg-[#1d1d21] transition cursor-pointer"
                                    title="Supprimer cette équipe"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Accès rapide optionnel pour activer un championnat du dépôt GitHub */}
      <div className="bg-[#151518]/70 border border-[#27272c] rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowQuickGithubHelper((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-[#1d1d21] transition"
        >
          <span className="text-[12px] font-bold text-[#9aa7bd]">
            Compléter un championnat déjà présent dans le dépôt GitHub (Bundesliga, Ligue 1, Premier League…)
          </span>
          {showQuickGithubHelper ? (
            <ChevronUp size={15} className="text-[#9aa7bd]" />
          ) : (
            <ChevronDown size={15} className="text-[#9aa7bd]" />
          )}
        </button>

        {showQuickGithubHelper && (
          <div className="px-4 pb-4 pt-1 border-t border-[#27272c] grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {QUICK_GITHUB_LEAGUES.map((item) => {
              const logo = getLeagueLogoUrl(item.key) || item.val;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleQuickActivateGithubLeague(item)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0e0e11] border border-[#27272c] hover:border-[#34d399] text-left transition cursor-pointer"
                >
                  <img
                    src={logo}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <span className="text-[12px] font-semibold text-[#e8edf5] truncate flex-1">
                    {item.name}
                  </span>
                  <Plus size={13} className="text-[#34d399] shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Configuration Supabase Logos (1 seule fois dans SQL Editor) */}
      <div className="bg-[#151518]/70 border border-[#27272c] rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSupabaseSetup((prev) => !prev)}
          className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-[#1d1d21] transition"
        >
          <span className="text-[12px] font-bold text-[#9aa7bd] flex items-center gap-2">
            <Database size={14} className="text-[#34d399]" />
            <span>Configuration Supabase Storage &amp; Catalogue (à exécuter 1 seule fois)</span>
          </span>
          {showSupabaseSetup ? (
            <ChevronUp size={15} className="text-[#9aa7bd]" />
          ) : (
            <ChevronDown size={15} className="text-[#9aa7bd]" />
          )}
        </button>

        {showSupabaseSetup && (
          <div className="px-4 pb-4 pt-3 border-t border-[#27272c] space-y-3">
            <p className="text-[12px] text-[#cbd5e1] leading-relaxed">
              Pour activer l’hébergement permanent des logos sur Supabase et les rendre visibles pour tous vos visiteurs, collez ce script dans{' '}
              <strong className="text-white">Supabase → SQL Editor</strong> et cliquez sur <strong className="text-[#34d399]">Run</strong> :
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySql}
                className="px-3.5 py-2 rounded-lg bg-[#34d399] hover:bg-[#2ec48e] text-[#0e0e11] text-[12px] font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                {sqlCopied ? <Check size={14} /> : <Copy size={14} />}
                <span>{sqlCopied ? 'SQL copié !' : 'Copier le script SQL'}</span>
              </button>

              {isSupabaseConfigured() && (
                <button
                  type="button"
                  onClick={handleSyncSupabaseNow}
                  disabled={syncingSupabase}
                  className="px-3.5 py-2 rounded-lg bg-[#1d1d21] hover:bg-[#313137] border border-[#404048] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw size={13} className={syncingSupabase ? 'animate-spin text-[#34d399]' : ''} />
                  <span>Tester &amp; synchroniser</span>
                </button>
              )}
            </div>

            <pre className="bg-[#0e0e11] border border-[#27272c] rounded-lg p-3 text-[11px] text-[#cbd5e1] overflow-x-auto max-h-[240px] leading-relaxed select-all">
              {SUPABASE_LOGOS_SETUP_SQL}
            </pre>
          </div>
        )}
      </div>

      {/* Équipes enregistrées directement depuis la saisie manuelle d'un ticket */}
      {ungroupedTeams.length > 0 && (
        <div className="bg-[#151518] border border-[#27272c] rounded-xl p-4 space-y-2.5">
          <p className="text-[12px] font-bold text-[#9aa7bd]">
            Équipes ajoutées directement depuis un ticket ({ungroupedTeams.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ungroupedTeams.map((ut) => (
              <div
                key={ut.name}
                className="flex items-center justify-between gap-2 bg-[#0e0e11] border border-[#27272c] rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={ut.logoUrl}
                    alt={ut.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 object-contain shrink-0"
                  />
                  <span className="text-[13px] font-bold text-white truncate">{ut.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteCustomTeam(ut.name);
                    refreshAll();
                    notifySuccess(`Équipe « ${ut.name} » supprimée.`);
                  }}
                  className="p-1.5 text-[#7c8ba3] hover:text-red-400 cursor-pointer"
                  title="Supprimer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
