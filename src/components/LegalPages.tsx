import React, { useEffect, useState } from 'react';
import {
  FooterPageKey,
  getSiteConfig,
  saveAndSyncSiteConfig,
  useSiteConfig,
} from '../utils/siteBranding';
import { AlertTriangle, Check, Loader2, Pencil, X } from 'lucide-react';

interface LegalPageProps {
  onBack: () => void;
  isAdmin?: boolean;
}

interface EditableLegalPageProps extends LegalPageProps {
  pageKey: FooterPageKey;
}

export const EditableFooterPage: React.FC<EditableLegalPageProps> = ({
  pageKey,
  onBack,
  isAdmin = false,
}) => {
  const siteConfig = useSiteConfig();
  const pageData = siteConfig.pages[pageKey];

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(pageData.title);
  const [draftContent, setDraftContent] = useState(pageData.content);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setDraftTitle(pageData.title);
    setDraftContent(pageData.content);
  }, [pageKey, pageData.title, pageData.content]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const latest = getSiteConfig();
    const res = await saveAndSyncSiteConfig({
      ...latest,
      pages: {
        ...latest.pages,
        [pageKey]: {
          title: draftTitle.trim() || pageData.title,
          content: draftContent,
        },
      },
    });
    setSaving(false);
    setIsEditing(false);
    setSavedNotice(
      res.ok
        ? 'Page enregistrée et synchronisée sur Supabase !'
        : 'Page enregistrée localement.'
    );
    window.setTimeout(() => setSavedNotice(''), 3500);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 text-gray-300">
      <div className="mb-5 flex items-center justify-between gap-3">
        <button
          id={`btn-back-${pageKey}`}
          type="button"
          onClick={onBack}
          className="flex items-center text-xs font-semibold text-[#f7c600] uppercase tracking-wider hover:opacity-80 transition cursor-pointer"
        >
          ← Retour au site
        </button>

        {isAdmin && !isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[13px] font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Pencil size={14} />
            <span>Modifier</span>
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
          <Check size={14} />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="bg-[#151518] border border-[#1d1d21] rounded-2xl p-5 sm:p-8 shadow-xl">
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#27272c] pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#60a5fa]">
                Mode édition Admin
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setDraftTitle(pageData.title);
                  setDraftContent(pageData.content);
                }}
                className="text-gray-400 hover:text-white p-1 cursor-pointer"
                aria-label="Annuler"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Titre de la page
              </label>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-lg bg-[#0e0e11] border border-[#313137] text-white font-bold text-base focus:outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                Contenu
              </label>
              <textarea
                rows={14}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                className="w-full p-3.5 rounded-lg bg-[#0e0e11] border border-[#313137] text-gray-200 text-sm leading-relaxed focus:outline-none focus:border-[#2563eb]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setDraftTitle(pageData.title);
                  setDraftContent(pageData.content);
                }}
                className="px-4 py-2 rounded-lg bg-[#1d1d21] hover:bg-[#313137] text-gray-200 text-xs font-bold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                <span>Enregistrer</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            <h1 className="text-2xl sm:text-3xl font-sans font-bold text-white mb-6 border-b border-[#27272c] pb-4">
              {pageData.title}
            </h1>
            <div className="text-sm sm:text-[15px] text-gray-300 leading-relaxed whitespace-pre-line">
              {pageData.content}
            </div>
          </>
        )}
      </div>

      {siteConfig.texts.footerWarningText && (
        <div className="mt-5 pt-3 border-t border-[#1d1d21] flex items-start gap-2 text-[9.5px] sm:text-[10px] text-[#7e8a9e] leading-snug">
          <AlertTriangle size={12} className="text-amber-400/80 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="whitespace-pre-line">{siteConfig.texts.footerWarningText}</p>
        </div>
      )}
    </div>
  );
};

export function MentionsLegales({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="mentions" onBack={onBack} isAdmin={isAdmin} />;
}

export function CGU({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="cgu" onBack={onBack} isAdmin={isAdmin} />;
}

export function Confidentialite({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="conf" onBack={onBack} isAdmin={isAdmin} />;
}

export function FAQsPage({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="faqs" onBack={onBack} isAdmin={isAdmin} />;
}

export function AboutPage({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="about" onBack={onBack} isAdmin={isAdmin} />;
}

export function ContactPage({ onBack, isAdmin }: LegalPageProps) {
  return <EditableFooterPage pageKey="contact" onBack={onBack} isAdmin={isAdmin} />;
}
