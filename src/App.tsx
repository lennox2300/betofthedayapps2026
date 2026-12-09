/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { dbStore } from './utils/db';
import { Member, SubscriptionDuration, SportAgent } from './types';
import VisitorView from './components/VisitorView';
import AdminPanel from './components/AdminPanel';
import { MentionsLegales, CGU, Confidentialite, FAQsPage, AboutPage, ContactPage } from './components/LegalPages';
import { Shield, Key, AlertCircle, X, Check, Lock, Bell } from 'lucide-react';
import { supabase, signInWithGoogle, signOutFromSupabase, isSupabaseConfigured } from './utils/supabaseClient';
import { syncLogosFromSupabase } from './utils/logoUtils';
import { DB_UPDATED_EVENT, subscribeToRealtimeUpdates, syncAllFromSupabase } from './utils/supabaseSync';
import {
  FOREGROUND_PUSH_EVENT,
  ForegroundPushPayload,
  initOneSignalIfConfigured,
} from './utils/pushNotifications';
import {
  FOOTER_PAGE_PATHS,
  FooterPageKey,
  applyDocumentBranding,
  getSiteConfig,
  resolveFooterPageFromPath,
  syncSiteConfigFromSupabase,
  useSiteConfig,
} from './utils/siteBranding';
import { cleanBareUrlHash, updateRouteSeoMeta } from './utils/seo';
import { CookieConsentBanner } from './components/CookieConsentBanner';

type AppView = 'visitor' | 'vip' | 'admin' | FooterPageKey;

export default function App() {
  const siteConfig = useSiteConfig();
  const [showMobileSplash, setShowMobileSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const cfg = getSiteConfig();
      if (!cfg.mobileSplashUrl) return false;
      const isMobileOrApp =
        window.innerWidth < 1024 ||
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
      if (!isMobileOrApp) return false;
      if (window.sessionStorage.getItem('betofday_splash_seen') === '1') return false;
      window.sessionStorage.setItem('betofday_splash_seen', '1');
      return true;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !siteConfig.mobileSplashUrl) return;
    try {
      const isMobileOrApp =
        window.innerWidth < 1024 ||
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
      if (!isMobileOrApp) return;
      if (window.sessionStorage.getItem('betofday_splash_seen') === '1') return;
      window.sessionStorage.setItem('betofday_splash_seen', '1');
      setShowMobileSplash(true);
    } catch {
      // ignore
    }
  }, [siteConfig.mobileSplashUrl]);

  useEffect(() => {
    if (!showMobileSplash) return;
    const timer = window.setTimeout(() => setShowMobileSplash(false), 1200);
    return () => window.clearTimeout(timer);
  }, [showMobileSplash]);

  // Global View and Auth states (supports direct public URLs like /confidentialite, /cgu, /faqs, etc.)
  const [currentView, setCurrentView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const matchedPage = resolveFooterPageFromPath(window.location.pathname);
      if (matchedPage) return matchedPage;
    }
    return 'visitor';
  });
  const [returnView, setReturnView] = useState<'visitor' | 'vip' | 'admin'>('visitor');
  const returnViewRef = React.useRef<'visitor' | 'vip' | 'admin'>('visitor');
  useEffect(() => {
    returnViewRef.current = returnView;
  }, [returnView]);
  const [sessionUser, setSessionUser] = useState<Member | null>(null);
  
  // Modals for Visiteurs
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Form Inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginSuccess, setLoginSuccess] = useState('');
  const [forgotMode, setForgotMode] = useState(false);

  // Register Inputs
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regErrorMsg, setRegErrorMsg] = useState('');

  // Supabase Password Recovery Modal
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryConfirm, setRecoveryConfirm] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState('');
  const [foregroundPushToast, setForegroundPushToast] = useState<ForegroundPushPayload | null>(null);

  useEffect(() => {
    let dismissTimer: number | undefined;
    const handleForegroundPush = (ev: Event) => {
      const detail = (ev as CustomEvent<ForegroundPushPayload>).detail;
      if (!detail) return;
      setForegroundPushToast(detail);
      if (dismissTimer) window.clearTimeout(dismissTimer);
      dismissTimer = window.setTimeout(() => setForegroundPushToast(null), 6500);
    };
    window.addEventListener(FOREGROUND_PUSH_EVENT, handleForegroundPush);
    return () => {
      window.removeEventListener(FOREGROUND_PUSH_EVENT, handleForegroundPush);
      if (dismissTimer) window.clearTimeout(dismissTimer);
    };
  }, []);

  const ADMIN_EMAIL = 'mfktim@gmail.com';
  const PREVIEW_PASS_HASH_KEY = 'betofday_preview_admin_hash';

  const hashPassphrase = async (email: string, pass: string): Promise<string> => {
    const raw = `${email.trim().toLowerCase()}::${pass}`;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(raw);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Deterministic non-empty fallback when crypto.subtle is unavailable
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < raw.length; i++) {
      const c = raw.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    }
    return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  };

  // Process a user authenticated via Supabase (e.g. Google Login or Email/Password)
  const handleSupabaseUser = async (user: { id: string; email?: string; user_metadata?: Record<string, any> }) => {
    const userEmail = (user.email || '').trim().toLowerCase();
    if (!userEmail) return;

    // 1. Admin account (verified via Supabase Auth JWT/session, never localStorage alone)
    if (userEmail === ADMIN_EMAIL) {
      const adminMember: Member = {
        id: 'm-admin',
        firstName: 'Boss',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        joinDate: new Date().toISOString(),
        duration: 365,
        status: 'active',
        expirationDate: null,
      };
      setSessionUser(adminMember);
      setShowLoginModal(false);
      setShowRegisterModal(false);
      setReturnView('admin');
      if (!resolveFooterPageFromPath(window.location.pathname)) {
        setCurrentView('admin');
      }
      if (isSupabaseConfigured()) {
        void syncAllFromSupabase();
      }
      return;
    }

    // 2. Fetch member record from Supabase DB first, then fallback to local cache
    let member: Member | undefined;
    if (isSupabaseConfigured()) {
      try {
        const { data } = await supabase
          .from('members')
          .select('*')
          .ilike('email', userEmail)
          .maybeSingle();
        if (data) {
          member = {
            id: data.id,
            firstName: data.first_name,
            lastName: data.last_name,
            email: data.email,
            joinDate: data.join_date,
            duration: data.duration,
            status: data.status,
            expirationDate: data.expiration_date,
            isTipster: Boolean(data.is_tipster),
            tipsterAgentId: data.tipster_agent_id || undefined,
          };
        }
      } catch {
        // fallback to local list below
      }
    }

    if (!member) {
      const members = dbStore.getMembers();
      member = members.find((m) => m.email.toLowerCase() === userEmail);
    }

    if (!member) {
      // Security: Never auto-grant VIP active pass on self-signup or OAuth — require Admin validation
      const meta = user.user_metadata || {};
      const fullName = String(meta.full_name || meta.name || '').trim();
      const parts = fullName.split(' ');
      const firstName = (meta.given_name || parts[0] || 'Membre').slice(0, 60);
      const lastName = (meta.family_name || (parts.length > 1 ? parts.slice(1).join(' ') : 'Google')).slice(0, 60);

      member = {
        id: `m-google-${user.id.slice(0, 8)}`,
        firstName,
        lastName,
        email: userEmail,
        joinDate: new Date().toISOString(),
        duration: 30,
        status: 'pending_approval',
        expirationDate: null,
      };
      dbStore.saveMember(member, { skipCloudSync: isSupabaseConfigured() });
      if (isSupabaseConfigured()) {
        try {
          await supabase.from('members').upsert(
            {
              id: member.id,
              first_name: member.firstName,
              last_name: member.lastName,
              email: member.email,
              join_date: member.joinDate,
              duration: member.duration,
              status: 'pending_approval',
              expiration_date: null,
              is_tipster: false,
            },
            { onConflict: 'email', ignoreDuplicates: true }
          );
        } catch {
          // ignored if already exists
        }
      }
    }

    // Standard member (status === 'pending_approval' means logged in with free access, VIP locked until admin validates)
    setSessionUser(member);
    setLoginError('');
    setLoginSuccess('');
    setShowLoginModal(false);
    setShowRegisterModal(false);
    if (isSupabaseConfigured()) {
      void syncAllFromSupabase();
    }

    if (member.isTipster && member.status === 'active') {
      setReturnView('admin');
      if (!resolveFooterPageFromPath(window.location.pathname)) {
        setCurrentView('admin');
      }
      return;
    }

    setReturnView('vip');
    if (!resolveFooterPageFromPath(window.location.pathname)) {
      setCurrentView('vip');
    }
  };

  // Google Sign-In action handler
  const handleGoogleSignIn = async () => {
    setLoginError('');
    setLoginSuccess('');
    setRegErrorMsg('');
    try {
      if (!isSupabaseConfigured()) {
        const errorNote = "⚠️ Clé Supabase (VITE_SUPABASE_ANON_KEY) à configurer dans Netlify pour activer Google Login.";
        setLoginError(errorNote);
        setRegErrorMsg(errorNote);
        return;
      }
      await signInWithGoogle();
    } catch (err: any) {
      const msg = err?.message || "Erreur de connexion Google.";
      setLoginError(msg);
      setRegErrorMsg(msg);
    }
  };

  // Initialize DB data once & sync branding/logos/data from Supabase + Realtime + OneSignal
  useEffect(() => {
    dbStore.init();
    applyDocumentBranding(getSiteConfig());
    initOneSignalIfConfigured();

    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const oauthErrDesc = searchParams.get('error_description') || hashParams.get('error_description');
      const oauthErr = searchParams.get('error') || hashParams.get('error');
      if (oauthErrDesc || oauthErr) {
        setLoginError(`Erreur connexion Google : ${oauthErrDesc || oauthErr}`);
        setShowLoginModal(true);
        window.history.replaceState({}, '', window.location.pathname || '/');
      } else {
        cleanBareUrlHash();
      }
    }

    let unsubscribeRealtime = () => {};
    if (isSupabaseConfigured()) {
      void syncLogosFromSupabase();
      void syncSiteConfigFromSupabase();
      void syncAllFromSupabase().then(() => {
        initOneSignalIfConfigured();
      });
      unsubscribeRealtime = subscribeToRealtimeUpdates();
    }

    const handleDbUpdated = () => {
      initOneSignalIfConfigured();
      setSessionUser((prev) => {
        if (!prev || prev.email.toLowerCase() === ADMIN_EMAIL) return prev;
        const fresh = dbStore.getMembers().find((m) => m.email.toLowerCase() === prev.email.toLowerCase());
        if (!fresh) return prev;
        if (
          fresh.status !== prev.status ||
          fresh.expirationDate !== prev.expirationDate ||
          fresh.isTipster !== prev.isTipster
        ) {
          return fresh;
        }
        return prev;
      });
    };
    window.addEventListener(DB_UPDATED_EVENT, handleDbUpdated);

    const initialFooterPage =
      typeof window !== 'undefined' ? resolveFooterPageFromPath(window.location.pathname) : null;

    // Security: Clean up legacy unverified admin bypass flags when Supabase Auth is active
    if (isSupabaseConfigured()) {
      localStorage.removeItem('betofday_admin_session');
      localStorage.removeItem('betofday_active_session');
    } else {
      // Local preview fallback (no Supabase configured yet)
      const cachedUser = localStorage.getItem('betofday_active_session');
      if (cachedUser) {
        try {
          const uObj = JSON.parse(cachedUser) as Member;
          if (uObj.email.toLowerCase() === ADMIN_EMAIL && localStorage.getItem(PREVIEW_PASS_HASH_KEY)) {
            setSessionUser(uObj);
            setReturnView('admin');
            if (!initialFooterPage) setCurrentView('admin');
          } else {
            const members = dbStore.getMembers();
            const activeM = members.find((m) => m.id === uObj.id && m.status !== 'pending_approval');
            if (activeM) {
              setSessionUser(activeM);
              const target = activeM.isTipster ? 'admin' : 'vip';
              setReturnView(target);
              if (!initialFooterPage) setCurrentView(target);
            }
          }
        } catch {
          localStorage.removeItem('betofday_active_session');
        }
      }
    }

    const handlePopState = () => {
      cleanBareUrlHash();
      const matched = resolveFooterPageFromPath(window.location.pathname);
      if (matched) {
        setCurrentView(matched);
        return;
      }
      setCurrentView(returnViewRef.current);
    };
    const handleHashChange = () => {
      cleanBareUrlHash();
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);

    // Verify real Supabase session (Google OAuth callback or Email/Password)
    if (isSupabaseConfigured()) {
      supabase.auth
        .getSession()
        .then(({ data: { session } }) => {
          if (session?.user) {
            void handleSupabaseUser(session.user);
          }
          window.setTimeout(cleanBareUrlHash, 80);
        })
        .catch(() => {
          cleanBareUrlHash();
        });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setRecoveryPassword('');
          setRecoveryConfirm('');
          setRecoveryError('');
          setRecoverySuccess('');
          setShowRecoveryModal(true);
        }
        if (session?.user) {
          void handleSupabaseUser(session.user);
        }
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'SIGNED_OUT') {
          window.setTimeout(cleanBareUrlHash, 80);
        }
      });

      return () => {
        window.removeEventListener('popstate', handlePopState);
        window.removeEventListener('hashchange', handleHashChange);
        window.removeEventListener(DB_UPDATED_EVENT, handleDbUpdated);
        unsubscribeRealtime();
        subscription.unsubscribe();
      };
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener(DB_UPDATED_EVENT, handleDbUpdated);
      unsubscribeRealtime();
    };
  }, []);

  useEffect(() => {
    if (
      currentView === 'faqs' ||
      currentView === 'conf' ||
      currentView === 'cgu' ||
      currentView === 'mentions' ||
      currentView === 'about' ||
      currentView === 'contact'
    ) {
      updateRouteSeoMeta(currentView, siteConfig.siteName);
    }
  }, [currentView, siteConfig.siteName]);

  // Handler: Complete Supabase Password Recovery
  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');
    setRecoverySuccess('');

    if (recoveryPassword.length < 6) {
      setRecoveryError("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (recoveryPassword !== recoveryConfirm) {
      setRecoveryError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: recoveryPassword });
      if (error) {
        setRecoveryError(error.message || "Impossible de mettre à jour le mot de passe.");
        return;
      }
      setRecoverySuccess("Nouveau mot de passe enregistré ! Vous êtes maintenant connecté.");
      setRecoveryPassword('');
      setRecoveryConfirm('');
      setTimeout(() => {
        setShowRecoveryModal(false);
      }, 1500);
    } catch {
      setRecoveryError("Erreur lors de la mise à jour du mot de passe.");
    }
  };

  // Handler: Forgot Password ("Mot de passe oublié ?")
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLoginError("Veuillez saisir une adresse e-mail valide.");
      return;
    }

    if (!isSupabaseConfigured()) {
      if (cleanEmail === ADMIN_EMAIL) {
        localStorage.removeItem(PREVIEW_PASS_HASH_KEY);
        localStorage.removeItem('betofday_active_session');
        setForgotMode(false);
        setLoginPassword('');
        setLoginSuccess(
          "Accès d'aperçu local réinitialisé : vous pouvez maintenant vous connecter avec le nouveau mot de passe de votre choix (6 caractères min.)."
        );
        return;
      }
      const members = dbStore.getMembers();
      const target = members.find((m) => m.email.toLowerCase() === cleanEmail);
      if (target) {
        localStorage.removeItem(`betofday_preview_pw_${target.id}`);
      }
      setForgotMode(false);
      setLoginPassword('');
      setLoginSuccess(
        "Si ce compte existe dans l'aperçu local, son mot de passe local a été réinitialisé."
      );
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setLoginError(error.message || "Impossible d'envoyer le lien de réinitialisation.");
        return;
      }
      setLoginSuccess(
        "Demande envoyée à Supabase. Vérifiez vos spams ; si rien n'arrive, créez d'abord ce compte dans Supabase → Authentication → Users (ou connectez-vous avec Google)."
      );
    } catch {
      setLoginError("Erreur lors de l'envoi de l'e-mail de réinitialisation.");
    }
  };

  // Handler: Standard Member / Admin Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginSuccess('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setLoginError("Tous les champs sont obligatoires.");
      return;
    }

    // Production path: verify credentials against Supabase Auth
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: loginPassword,
        });
        if (error || !data.user) {
          setLoginError(
            cleanEmail === ADMIN_EMAIL
              ? "Identifiants non reconnus par Supabase Auth. Si vous utilisez d'habitude Google, cliquez sur « Continuer avec Google » ci-dessous ou sur « Mot de passe oublié ? » pour créer votre mot de passe Supabase."
              : "E-mail ou mot de passe incorrect."
          );
          return;
        }
        await handleSupabaseUser(data.user);
        return;
      } catch {
        setLoginError("Erreur de connexion. Veuillez réessayer.");
        return;
      }
    }

    // Local preview path (no Supabase key configured): SHA-256 passphrase verification (zero hardcoded passwords)
    const enteredHash = await hashPassphrase(cleanEmail, loginPassword);

    if (cleanEmail === ADMIN_EMAIL) {
      if (loginPassword.length < 6) {
        setLoginError("Le mot de passe administrateur doit contenir au moins 6 caractères.");
        return;
      }
      const storedAdminHash = localStorage.getItem(PREVIEW_PASS_HASH_KEY);
      if (!storedAdminHash) {
        // First local preview login initializes the browser's preview passphrase hash
        localStorage.setItem(PREVIEW_PASS_HASH_KEY, enteredHash);
      } else if (storedAdminHash !== enteredHash) {
        setLoginError(
          "Mot de passe différent de celui mémorisé dans cet aperçu. Cliquez sur « Mot de passe oublié ? » juste au-dessus pour le réinitialiser."
        );
        return;
      }

      const adminMember: Member = {
        id: 'm-admin',
        firstName: 'Boss',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        joinDate: new Date().toISOString(),
        duration: 365,
        status: 'active',
        expirationDate: null,
      };
      setSessionUser(adminMember);
      localStorage.setItem('betofday_active_session', JSON.stringify(adminMember));
      setShowLoginModal(false);
      setReturnView('admin');
      setCurrentView('admin');
      return;
    }

    const members = dbStore.getMembers();
    const user = members.find((m) => m.email.toLowerCase() === cleanEmail);

    if (!user) {
      setLoginError("Identifiants incorrects. Pour tester, inscrivez-vous !");
      return;
    }

    const pwKey = `betofday_preview_pw_${user.id}`;
    const storedUserHash = localStorage.getItem(pwKey);
    if (storedUserHash && storedUserHash !== enteredHash) {
      setLoginError("E-mail ou mot de passe incorrect.");
      return;
    }
    if (!storedUserHash) {
      localStorage.setItem(pwKey, enteredHash);
    }

    setSessionUser(user);
    localStorage.setItem('betofday_active_session', JSON.stringify(user));
    setShowLoginModal(false);
    const nextView = user.isTipster ? 'admin' : 'vip';
    setReturnView(nextView);
    setCurrentView(nextView);
  };

  // Handler: Member Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');
    setRegSuccessMsg('');

    const cleanFirst = regFirstName.trim().slice(0, 60);
    const cleanLast = regLastName.trim().slice(0, 60);
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!cleanFirst || !cleanLast || !cleanEmail || !regPassword) {
      setRegErrorMsg("Tous les champs sont obligatoires.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setRegErrorMsg("Adresse e-mail invalide.");
      return;
    }
    if (regPassword.length < 6) {
      setRegErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    const members = dbStore.getMembers();
    const existing = members.find((m) => m.email.toLowerCase() === cleanEmail);
    if (existing) {
      setRegErrorMsg("Un utilisateur utilise déjà cet e-mail.");
      return;
    }

    const newMember: Member = {
      id: `m-user-${Date.now()}`,
      firstName: cleanFirst,
      lastName: cleanLast,
      email: cleanEmail,
      joinDate: new Date().toISOString(),
      duration: 30,
      status: 'pending_approval',
      expirationDate: null,
    };

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: regPassword,
          options: {
            data: { first_name: cleanFirst, last_name: cleanLast },
          },
        });
        if (error) {
          setRegErrorMsg(error.message || "Erreur lors de l'inscription.");
          return;
        }
        await supabase.from('members').insert({
          id: newMember.id,
          first_name: newMember.firstName,
          last_name: newMember.lastName,
          email: newMember.email,
          join_date: newMember.joinDate,
          duration: newMember.duration,
          status: 'pending_approval',
          expiration_date: null,
          is_tipster: false,
        });
      } catch {
        setRegErrorMsg("Impossible de créer le compte pour le moment.");
        return;
      }
    } else {
      const pwHash = await hashPassphrase(cleanEmail, regPassword);
      if (pwHash) {
        localStorage.setItem(`betofday_preview_pw_${newMember.id}`, pwHash);
      }
    }

    dbStore.saveMember(newMember, { skipCloudSync: isSupabaseConfigured() });

    setRegSuccessMsg(
      "Votre demande d'accès VIP a bien été prise en compte. Un administrateur activera votre compte sous 24 heures."
    );

    setRegFirstName('');
    setRegLastName('');
    setRegEmail('');
    setRegPassword('');
  };

  // Handler: Signout trigger
  const handleLogoutAction = async () => {
    localStorage.removeItem('betofday_active_session');
    localStorage.removeItem('betofday_admin_session');
    setSessionUser(null);
    setReturnView('visitor');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setCurrentView('visitor');
    await signOutFromSupabase();
  };

  const openFooterPage = (page: FooterPageKey) => {
    if (currentView === 'visitor' || currentView === 'vip' || currentView === 'admin') {
      setReturnView(currentView);
    }
    const targetPath = FOOTER_PAGE_PATHS[page];
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({ page }, '', targetPath);
    }
    setCurrentView(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeFooterPage = () => {
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    if (returnView === 'admin' && sessionUser?.email?.toLowerCase() === 'mfktim@gmail.com') {
      setCurrentView('admin');
    } else if (sessionUser) {
      setCurrentView('vip');
    } else {
      setCurrentView('visitor');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAdminUser = sessionUser?.email?.toLowerCase() === 'mfktim@gmail.com';

  return (
    <div className="min-h-screen bg-[#09090b] text-white overflow-x-hidden">
      
      {/* ADMIN CONSOLE VIEW SWITCHER FOR ACCOUNT mfktim@gmail.com */}
      {isAdminUser && (
        <div
          className={`fixed right-3 lg:right-4 z-50 bg-[#151518]/95 backdrop-blur-md border border-[#fbbf24]/50 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 flex items-center gap-2 sm:gap-3 text-xs shadow-[0_6px_16px_rgba(0,0,0,0.45)] ${
            currentView === 'admin' ? 'bottom-4' : 'bottom-[72px] lg:bottom-4'
          }`}
        >
          <span className="text-[#c3ccdb] font-mono text-[11px] font-bold">Mode Admin :</span>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                window.history.pushState({}, '', '/');
              }
              const next = currentView === 'admin' ? 'vip' : 'admin';
              setReturnView(next);
              setCurrentView(next);
            }}
            className="min-h-[34px] font-black text-[#111827] bg-[#fbbf24] hover:bg-[#fcd34d] px-2.5 py-1 text-[11px] rounded-lg uppercase transition-colors duration-100 font-mono cursor-pointer whitespace-nowrap"
          >
            {currentView === 'admin' ? "👁️ Voir en tant que VIP" : "🛡️ Accès Panel Admin"}
          </button>
        </div>
      )}

      {/* CORE ROUTER LAYOUT MANAGER */}
      {currentView === 'visitor' && (
        <VisitorView
          onOpenLogin={() => {
            setLoginError('');
            setLoginSuccess('');
            setForgotMode(false);
            setShowLoginModal(true);
          }}
          onOpenRegister={() => {
            setRegErrorMsg('');
            setRegSuccessMsg('');
            setShowRegisterModal(true);
          }}
          onSelectPage={openFooterPage}
        />
      )}

      {currentView === 'vip' && sessionUser && (
        <>
          {/* SUBSCRIPTION EXPIRED INTERCEPTOR BANNER */}
          {sessionUser.status === 'expired' ? (
            <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-4">
              <div className="bg-[#111111] max-w-md w-full border border-red-500/30 rounded-lg p-6 text-center text-gray-300 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-red-500"></div>
                <div className="bg-[#ef4444]/15 text-[#ef4444] p-3 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4 border border-red-500/30">
                  <Lock size={22} className="animate-pulse" />
                </div>
                
                <h2 className="text-xl font-display font-black text-white mb-2 uppercase">Votre accès a expiré</h2>
                <p className="text-sm text-gray-400 leading-relaxed mb-6">
                  Le forfait de votre compte membre VIP (<strong>{sessionUser.email}</strong>) est arrivé au terme de validité et votre accès a été automatiquement verrouillé par mesure d'éthique.
                </p>
                
                {!isSupabaseConfigured() && (
                  <div className="bg-black/40 p-3 rounded mb-6 text-xs text-amber-500 border border-[#2a2a2a]">
                    💡 <strong>Aperçu local :</strong> Prolongez la durée dans l'onglet Gestion Membres de l'Admin.
                  </div>
                )}

                <div className="space-y-2">
                  <a
                    href="mailto:mfktim@gmail.com"
                    className="block w-full text-center bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded-md hover:bg-[#f7c600]/90 transition"
                  >
                    Contacter l'administrateur
                  </a>
                  <button
                    id="btn-expired-logout"
                    onClick={handleLogoutAction}
                    className="block w-full text-center bg-zinc-800 text-gray-300 hover:text-white font-display text-xs uppercase py-2 rounded-md transition"
                  >
                    Retour aux fiches publiques
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <VisitorView
              sessionUser={sessionUser}
              onLogout={handleLogoutAction}
              onOpenAdmin={() => {
                if (isAdminUser || sessionUser.isTipster) setCurrentView('admin');
              }}
              onOpenLogin={() => {
                setLoginError('');
                setLoginSuccess('');
                setForgotMode(false);
                setShowLoginModal(true);
              }}
              onOpenRegister={() => {
                setRegErrorMsg('');
                setRegSuccessMsg('');
                setShowRegisterModal(true);
              }}
              onSelectPage={openFooterPage}
            />
          )}
        </>
      )}

      {currentView === 'admin' && sessionUser && (isAdminUser || sessionUser.isTipster) && (
        <AdminPanel
          sessionUser={sessionUser}
          onLogout={handleLogoutAction}
          onSelectPage={openFooterPage}
        />
      )}

      {/* Pages Publiques / Légales (accessibles en URL directe et éditables en Admin) */}
      {currentView === 'mentions' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <MentionsLegales onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {currentView === 'cgu' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <CGU onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {currentView === 'conf' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <Confidentialite onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {currentView === 'faqs' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <FAQsPage onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {currentView === 'about' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <AboutPage onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {currentView === 'contact' && (
        <div className="bg-[#09090b] min-h-screen py-6 sm:py-10">
          <ContactPage onBack={closeFooterPage} isAdmin={isAdminUser} />
        </div>
      )}

      {/* MODAL: LOGIN MEMBER */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-start justify-center p-4 z-[100] animate-fadeIn overflow-y-auto">
          <div className="bg-[#111111] max-w-sm w-full border border-[#2a2a2a] rounded-xl p-6 my-8 sm:my-12 relative shadow-2xl">
            <button
              id="btn-close-login"
              onClick={() => setShowLoginModal(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-white transition p-1.5 bg-[#070707]/90 rounded-full border border-white/10 z-20 hover:border-white/20 cursor-pointer flex items-center justify-center"
              title="Fermer"
            >
              <X size={16} />
            </button>

            <div className="text-center mb-6">
              <span className="font-display text-2xl font-black text-[#f7c600] tracking-tighter uppercase">
                {siteConfig.texts.loginTitle}
              </span>
              <p className="text-xs text-gray-400 mt-1 whitespace-pre-line">{siteConfig.texts.loginSubtitle}</p>
            </div>

            {loginError && (
              <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#ef4444] text-xs p-3 rounded mb-4">
                {loginError}
              </div>
            )}

            {loginSuccess && (
              <div className="bg-[#22c55e]/15 border border-[#22c55e]/30 text-[#86efac] text-xs p-3 rounded mb-4">
                {loginSuccess}
              </div>
            )}

            {forgotMode ? (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Adresse E-mail du compte :</label>
                  <input
                    type="email"
                    placeholder="ex: jean.dupont@gmail.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
                >
                  Envoyer le lien de réinitialisation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setLoginError('');
                    setLoginSuccess('');
                  }}
                  className="w-full text-center text-[11px] text-gray-400 hover:text-white cursor-pointer"
                >
                  ← Retour à la connexion
                </button>
              </form>
            ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Adresse E-mail :</label>
                <input
                  id="login-email-input"
                  type="email"
                  placeholder="ex: jean.dupont@gmail.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider">Mot de Passe :</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setLoginError('');
                      setLoginSuccess('');
                    }}
                    className="text-[10px] text-[#f7c600] hover:underline font-bold cursor-pointer"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <input
                  id="login-password-input"
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>

              <button
                id="btn-login-submit"
                type="submit"
                className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
              >
                {siteConfig.texts.loginSubmitLabel}
              </button>

              <div className="relative my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#2a2a2a]"></div>
                </div>
                <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
                  <span className="bg-[#111111] px-2 text-gray-500 font-mono">OU</span>
                </div>
              </div>

              <button
                id="btn-google-login"
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-gray-100 text-gray-900 font-bold text-xs py-2.5 px-4 rounded transition shadow cursor-pointer border border-white/20 hover:scale-[1.01]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                Continuer avec Google
              </button>
            </form>
            )}

            <div className="mt-5 text-center text-[11px] text-gray-400 border-t border-[#2a2a2a] pt-4">
              Pas encore de compte ?{' '}
              <button
                id="btn-switch-to-register"
                onClick={() => {
                  setShowLoginModal(false);
                  setShowRegisterModal(true);
                }}
                className="text-[#f7c600] hover:underline font-bold"
              >
                S'inscrire gratuitement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER MEMBER */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-start justify-center p-4 z-[100] animate-fadeIn overflow-y-auto">
          <div className="bg-[#111111] max-w-sm w-full border border-[#2a2a2a] rounded-xl p-6 my-8 sm:my-12 relative shadow-2xl">
            <button
              id="btn-close-register"
              onClick={() => setShowRegisterModal(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-white transition p-1.5 bg-[#070707]/90 rounded-full border border-white/10 z-20 hover:border-white/20 cursor-pointer flex items-center justify-center"
              title="Fermer"
            >
              <X size={16} />
            </button>

            <div className="text-center mb-6">
              <span className="font-display text-2xl font-black text-[#f7c600] tracking-tighter uppercase">
                {siteConfig.texts.registerTitle}
              </span>
              <p className="text-xs text-gray-400 mt-1">{siteConfig.texts.registerSubtitle}</p>
            </div>

            {regErrorMsg && (
              <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#ef4444] text-xs p-3 rounded mb-4">
                {regErrorMsg}
              </div>
            )}

            {regSuccessMsg ? (
              <div className="bg-[#22c55e]/15 border border-[#22c55e]/30 p-4 rounded text-center relative max-w-sm mb-4">
                <div className="bg-[#22c55e]/15 text-[#22c55e] p-2.5 rounded-full w-10 h-10 flex items-center justify-center mx-auto mb-2 border border-[#22c55e]/30">
                  <Check size={18} />
                </div>
                <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-1">Demande enregistrée</h4>
                <p className="text-[11px] text-gray-400 leading-relaxed mb-4">{regSuccessMsg}</p>
                {!isSupabaseConfigured() && (
                  <div className="bg-black/30 p-2 text-[10px] rounded border border-white/5 text-amber-500 mb-2">
                    💡 <strong>Aperçu local :</strong> Validez ce compte dans l'onglet Gestion Membres de l'Admin.
                  </div>
                )}
                <button
                  id="btn-close-reg-success"
                  onClick={() => {
                    setShowRegisterModal(false);
                    if (!sessionUser) {
                      setShowLoginModal(true);
                    }
                  }}
                  className="bg-[#f7c600] text-black font-semibold text-xs py-2 px-4 rounded w-full uppercase cursor-pointer"
                >
                  {sessionUser ? 'Continuer sur le site' : 'Aller vers la connexion'}
                </button>
              </div>
            ) : sessionUser && sessionUser.status === 'pending_approval' ? (
              <div className="space-y-4">
                <div className="bg-black/40 border border-[#2a2a2a] rounded-lg p-3.5 text-xs space-y-1">
                  <p className="text-gray-400 uppercase text-[10px] tracking-wider">Compte connecté</p>
                  <p className="text-white font-bold">
                    {sessionUser.firstName} {sessionUser.lastName}
                  </p>
                  <p className="text-gray-400 font-mono text-[11px]">{sessionUser.email}</p>
                  <p className="text-[#f7c600] font-bold text-[11px] pt-1">
                    Statut actuel : Membre Standard (VIP verrouillé)
                  </p>
                </div>

                <div className="bg-[#003b21]/20 border border-[#126e51] rounded p-3 text-amber-500 text-[10px] font-mono leading-relaxed space-y-1 shadow-inner">
                  <p className="font-bold flex items-center gap-1 text-[#ffdf00]">{siteConfig.texts.registerInfoTitle}</p>
                  <p className="text-gray-200 font-sans text-[11px] leading-relaxed whitespace-pre-line">
                    {siteConfig.texts.registerInfoBody}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    setRegErrorMsg('');
                    const nowIso = new Date().toISOString();
                    if (isSupabaseConfigured()) {
                      try {
                        await supabase
                          .from('members')
                          .update({ join_date: nowIso })
                          .ilike('email', sessionUser.email);
                      } catch {
                        // non-blocking
                      }
                    }
                    dbStore.saveMember({ ...sessionUser, joinDate: nowIso }, { skipCloudSync: isSupabaseConfigured() });
                    setRegSuccessMsg(
                      `Votre demande d'accès VIP pour ${sessionUser.email} a bien été transmise. L'administrateur activera votre accès VIP sous 24 heures.`
                    );
                  }}
                  className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
                >
                  Demander l'accès VIP
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="bg-[#003b21]/20 border border-[#126e51] rounded p-3 text-amber-500 text-[10px] font-mono leading-relaxed space-y-1 shadow-inner">
                  <p className="font-bold flex items-center gap-1 text-[#ffdf00]">{siteConfig.texts.registerInfoTitle}</p>
                  <p className="text-gray-200 font-sans text-[11px] leading-relaxed whitespace-pre-line">
                    {siteConfig.texts.registerInfoBody}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Prénom :</label>
                    <input
                      id="reg-first-name-input"
                      type="text"
                      placeholder="Jean"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Nom de Famille :</label>
                    <input
                      id="reg-last-name-input"
                      type="text"
                      placeholder="Dupont"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Adresse E-mail :</label>
                  <input
                    id="reg-email-input"
                    type="email"
                    placeholder="ex: jean.dupont@gmail.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Mot de Passe d'Accès :</label>
                  <input
                    id="reg-password-input"
                    type="password"
                    placeholder="••••••••"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                  />
                </div>

                <p className="text-[9px] text-gray-500 leading-tight whitespace-pre-line">
                  {siteConfig.texts.registerLegalNote}
                </p>

                <button
                  id="btn-register-submit"
                  type="submit"
                  className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
                >
                  {siteConfig.texts.registerSubmitLabel}
                </button>

                <div className="relative my-3">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#2a2a2a]"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
                    <span className="bg-[#111111] px-2 text-gray-500 font-mono">OU S'INSCRIRE AVEC</span>
                  </div>
                </div>

                <button
                  id="btn-google-register"
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-gray-100 text-gray-900 font-bold text-xs py-2.5 px-4 rounded transition shadow cursor-pointer border border-white/20 hover:scale-[1.01]"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  Continuer avec Google
                </button>
              </form>
            )}

            {!regSuccessMsg && (
              <div className="mt-5 text-center text-[11px] text-gray-400 border-t border-[#2a2a2a] pt-4">
                Déjà inscrit ?{' '}
                <button
                  id="btn-switch-to-login"
                  onClick={() => {
                    setShowRegisterModal(false);
                    setShowLoginModal(true);
                  }}
                  className="text-[#f7c600] hover:underline font-bold"
                >
                  Se connecter
                </button>
              </div>
            )}
          </div>
        </div>
      )}



      {/* MODAL: SUPABASE PASSWORD RECOVERY */}
      {showRecoveryModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-[110]">
          <div className="bg-[#111111] max-w-sm w-full border border-[#2a2a2a] rounded-xl p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowRecoveryModal(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-white transition p-1.5 bg-[#070707]/90 rounded-full border border-white/10 cursor-pointer"
              title="Fermer"
            >
              <X size={16} />
            </button>

            <div className="text-center mb-5">
              <span className="font-display text-xl font-black text-[#f7c600] uppercase">
                Nouveau mot de passe
              </span>
              <p className="text-xs text-gray-400 mt-1">
                Définissez votre nouveau mot de passe Supabase pour accéder à votre espace.
              </p>
            </div>

            {recoveryError && (
              <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#ef4444] text-xs p-3 rounded mb-4">
                {recoveryError}
              </div>
            )}
            {recoverySuccess && (
              <div className="bg-[#22c55e]/15 border border-[#22c55e]/30 text-[#86efac] text-xs p-3 rounded mb-4">
                {recoverySuccess}
              </div>
            )}

            <form onSubmit={handleRecoverySubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">
                  Nouveau mot de passe (min. 6 caractères) :
                </label>
                <input
                  type="password"
                  value={recoveryPassword}
                  onChange={(e) => setRecoveryPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">
                  Confirmer le mot de passe :
                </label>
                <input
                  type="password"
                  value={recoveryConfirm}
                  onChange={(e) => setRecoveryConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs bg-black/40 border border-[#2a2a2a] rounded px-3 py-2 text-white focus:outline-none focus:border-[#f7c600]"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition cursor-pointer"
              >
                Enregistrer le mot de passe
              </button>
            </form>
          </div>
        </div>
      )}

      <CookieConsentBanner
        onOpenPrivacy={openFooterPage}
        onConsentChange={(choice) => {
          if (choice === 'accepted') {
            initOneSignalIfConfigured();
          }
        }}
      />

      {foregroundPushToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[180] w-[calc(100%-24px)] max-w-[420px] rounded-xl bg-[#151518]/95 backdrop-blur-md border border-[#f7c600]/60 shadow-[0_12px_30px_rgba(0,0,0,0.75)] px-3.5 py-3 flex items-start gap-2.5 animate-fadeIn"
        >
          <div className="w-8 h-8 rounded-lg bg-[#f7c600]/15 border border-[#f7c600]/40 text-[#f7c600] flex items-center justify-center shrink-0 mt-0.5">
            <Bell size={15} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-black text-white leading-tight truncate">
              {foregroundPushToast.title}
            </p>
            {foregroundPushToast.body && (
              <p className="text-[11px] text-[#cbd5e1] leading-snug mt-0.5 line-clamp-2">
                {foregroundPushToast.body}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setForegroundPushToast(null)}
            className="text-gray-400 hover:text-white p-1 shrink-0 cursor-pointer"
            aria-label="Fermer l'alerte"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {showMobileSplash && siteConfig.mobileSplashUrl && (
        <div
          onClick={() => setShowMobileSplash(false)}
          className="fixed inset-0 z-[200] bg-[#09090b] flex items-center justify-center cursor-pointer"
          aria-label="Chargement de l'application"
        >
          <img
            src={siteConfig.mobileSplashUrl}
            alt={siteConfig.siteName}
            className="w-full h-full object-cover sm:object-contain"
          />
        </div>
      )}
    </div>
  );
}
