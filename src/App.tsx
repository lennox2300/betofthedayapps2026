/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { dbStore } from './utils/db';
import { Member, SubscriptionDuration, SportAgent } from './types';
import VisitorView from './components/VisitorView';
import VIPDashboard from './components/VIPDashboard';
import AdminPanel from './components/AdminPanel';
import { MentionsLegales, CGU, Confidentialite } from './components/LegalPages';
import { Shield, Key, AlertCircle, X, Check, Lock } from 'lucide-react';

export default function App() {
  // Global View and Auth states
  const [currentView, setCurrentView] = useState<'visitor' | 'vip' | 'admin' | 'mentions' | 'cgu' | 'conf'>('visitor');
  const [sessionUser, setSessionUser] = useState<Member | null>(null);
  
  // Modals for Visiteurs
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Form Inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Register Inputs
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regErrorMsg, setRegErrorMsg] = useState('');

  // Initialize DB data once
  useEffect(() => {
    dbStore.init();
    
    // Check for cached 30-day VIP user or Admin session
    const cachedUser = localStorage.getItem('betofday_active_session');
    const cachedAdmin = localStorage.getItem('betofday_admin_session');

    if (cachedUser) {
      try {
        const uObj = JSON.parse(cachedUser) as Member;
        if (uObj.email.toLowerCase() === 'mfktim@gmail.com') {
          setSessionUser(uObj);
          setCurrentView('admin');
          return;
        }
        
        // Verify expiration again
        const members = dbStore.getMembers();
        const activeM = members.find(m => m.id === uObj.id);
        if (activeM) {
          setSessionUser(activeM);
          setCurrentView('vip');
        }
      } catch (e) {
        console.error(e);
      }
    } else if (cachedAdmin === 'true') {
      const adminMember: Member = {
        id: 'm-admin',
        firstName: 'Boss',
        lastName: 'Admin',
        email: 'mfktim@gmail.com',
        joinDate: new Date().toISOString(),
        duration: 365,
        status: 'active',
        expirationDate: null
      };
      setSessionUser(adminMember);
      setCurrentView('admin');
    }
  }, []);

  // Handler: Standard Member Login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail || !loginPassword) {
      setLoginError("Tous les champs sont obligatoires.");
      return;
    }

    // Checking Admin custom login request
    if (loginEmail.toLowerCase() === 'mfktim@gmail.com') {
      if (loginPassword === '187Ann@ba23') {
        const adminMember: Member = {
          id: 'm-admin',
          firstName: 'Boss',
          lastName: 'Admin',
          email: 'mfktim@gmail.com',
          joinDate: new Date().toISOString(),
          duration: 365,
          status: 'active',
          expirationDate: null
        };
        setSessionUser(adminMember);
        localStorage.setItem('betofday_admin_session', 'true');
        localStorage.setItem('betofday_active_session', JSON.stringify(adminMember));
        setShowLoginModal(false);
        setCurrentView('admin');
        return;
      } else {
        setLoginError("Mot de passe incorrect pour le compte administrateur.");
        return;
      }
    }

    // Checking Tipsters custom logins
    if (loginEmail.toLowerCase() === 'frank@tipster.com') {
      if (loginPassword === 'frank') {
        const tipsterMember: Member = {
          id: 'm-tipster-frank',
          firstName: 'Frank',
          lastName: 'Tipster',
          email: 'frank@tipster.com',
          joinDate: new Date().toISOString(),
          duration: 365,
          status: 'active',
          expirationDate: null,
          isTipster: true,
          tipsterAgentId: 'foot'
        };
        setSessionUser(tipsterMember);
        localStorage.setItem('betofday_admin_session', 'true'); // let them boot the admin framework
        localStorage.setItem('betofday_active_session', JSON.stringify(tipsterMember));
        setShowLoginModal(false);
        setCurrentView('admin');
        return;
      } else {
        setLoginError("Mot de passe incorrect pour Frank.");
        return;
      }
    }

    if (loginEmail.toLowerCase() === 'andy@tipster.com') {
      if (loginPassword === 'andy') {
        const tipsterMember: Member = {
          id: 'm-tipster-andy',
          firstName: 'Andy',
          lastName: 'Tipster',
          email: 'andy@tipster.com',
          joinDate: new Date().toISOString(),
          duration: 365,
          status: 'active',
          expirationDate: null,
          isTipster: true,
          tipsterAgentId: 'nba'
        };
        setSessionUser(tipsterMember);
        localStorage.setItem('betofday_admin_session', 'true');
        localStorage.setItem('betofday_active_session', JSON.stringify(tipsterMember));
        setShowLoginModal(false);
        setCurrentView('admin');
        return;
      } else {
        setLoginError("Mot de passe incorrect pour Andy.");
        return;
      }
    }

    if (loginEmail.toLowerCase() === 'marie@tipster.com') {
      if (loginPassword === 'marie') {
        const tipsterMember: Member = {
          id: 'm-tipster-marie',
          firstName: 'Marie',
          lastName: 'Tipster',
          email: 'marie@tipster.com',
          joinDate: new Date().toISOString(),
          duration: 365,
          status: 'active',
          expirationDate: null,
          isTipster: true,
          tipsterAgentId: 'safe'
        };
        setSessionUser(tipsterMember);
        localStorage.setItem('betofday_admin_session', 'true');
        localStorage.setItem('betofday_active_session', JSON.stringify(tipsterMember));
        setShowLoginModal(false);
        setCurrentView('admin');
        return;
      } else {
        setLoginError("Mot de passe incorrect pour Marie.");
        return;
      }
    }

    const members = dbStore.getMembers();
    const user = members.find(m => m.email.toLowerCase() === loginEmail.toLowerCase());

    if (!user) {
      setLoginError("Identifiants incorrects. Pour tester, inscrivez-vous !");
      return;
    }

    if (user.status === 'pending_approval') {
      setLoginError("🔒 Votre compte est en attente d'approbation par le Directeur Général.");
      return;
    }

    // Success login
    setSessionUser(user);
    localStorage.setItem('betofday_active_session', JSON.stringify(user));
    setShowLoginModal(false);
    setCurrentView('vip');
  };

  // Handler: Member Registration
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');
    setRegSuccessMsg('');

    if (!regFirstName || !regLastName || !regEmail || !regPassword) {
      setRegErrorMsg("Toutes les spécifications sont obligatoires.");
      return;
    }

    const members = dbStore.getMembers();
    const existing = members.find(m => m.email.toLowerCase() === regEmail.toLowerCase());
    if (existing) {
      setRegErrorMsg("Un utilisateur utilise déjà cet e-mail.");
      return;
    }

    // Build pending approval user
    const newMember: Member = {
      id: `m-user-${Date.now()}`,
      firstName: regFirstName,
      lastName: regLastName,
      email: regEmail,
      joinDate: new Date().toISOString(),
      duration: 30, // default placeholder, approved can adjust
      status: 'pending_approval',
      expirationDate: null
    };

    dbStore.saveMember(newMember);

    setRegSuccessMsg("Demande envoyée — l'admin validera votre accès IP");
    
    // Clear registration fields
    setRegFirstName('');
    setRegLastName('');
    setRegEmail('');
    setRegPassword('');
  };

  // Handler: Signout trigger
  const handleLogoutAction = () => {
    localStorage.removeItem('betofday_active_session');
    localStorage.removeItem('betofday_admin_session');
    setSessionUser(null);
    setCurrentView('visitor');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      
      {/* ADMIN CONSOLE VIEW SWITCHER FOR ACCOUNT mfktim@gmail.com */}
      {sessionUser?.email.toLowerCase() === 'mfktim@gmail.com' && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#151515]/90 backdrop-blur border border-[#f7c600]/40 rounded px-3 py-2 flex items-center space-x-3 text-xs shadow-[0_0_15px_rgba(247,198,0,0.15)]">
          <span className="text-gray-400 font-mono text-[11px]">Mode Admin :</span>
          <button
            onClick={() => setCurrentView(currentView === 'admin' ? 'vip' : 'admin')}
            className="font-black text-black bg-[#f7c600] px-2.5 py-1 text-[10px] rounded uppercase hover:scale-105 transition-transform duration-100 font-mono cursor-pointer"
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
            setShowLoginModal(true);
          }}
          onOpenRegister={() => {
            setRegErrorMsg('');
            setRegSuccessMsg('');
            setShowRegisterModal(true);
          }}
          onSelectPage={(page) => setCurrentView(page)}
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
                
                <div className="bg-black/40 p-3 rounded mb-6 text-xs text-amber-500 border border-[#2a2a2a]">
                  💡 <strong>Démo Tipster :</strong> Rendez-vous sur la section d'administration en vous déconnectant, repérez l'utilisateur <strong>{sessionUser.firstName}</strong> et cliquez sur <strong>+30j</strong> ou <strong>+90j</strong> pour prolonger l'accès instantanément !
                </div>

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
            <VIPDashboard
              memberEmail={sessionUser.email}
              memberFirstName={sessionUser.firstName}
              onLogout={handleLogoutAction}
              onSelectPage={(page) => setCurrentView(page)}
            />
          )}
        </>
      )}

      {currentView === 'admin' && (
        <AdminPanel
          sessionUser={sessionUser}
          onLogout={handleLogoutAction}
          onSelectPage={(page) => setCurrentView(page)}
        />
      )}

      {/* Pages Légales direct views */}
      {currentView === 'mentions' && (
        <div className="bg-[#0a0a0a] min-h-screen py-10">
          <MentionsLegales onBack={() => setCurrentView(sessionUser ? 'vip' : 'visitor')} />
        </div>
      )}

      {currentView === 'cgu' && (
        <div className="bg-[#0a0a0a] min-h-screen py-10">
          <CGU onBack={() => setCurrentView(sessionUser ? 'vip' : 'visitor')} />
        </div>
      )}

      {currentView === 'conf' && (
        <div className="bg-[#0a0a0a] min-h-screen py-10">
          <Confidentialite onBack={() => setCurrentView(sessionUser ? 'vip' : 'visitor')} />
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
              <span className="font-display text-2xl font-black text-[#f7c600] tracking-tighter">
                CONNEXION <span className="text-white">VIP</span>
              </span>
              <p className="text-xs text-gray-400 mt-1">Connectez-vous pour voir les 3 picks actifs de la journée.</p>
            </div>

            {loginError && (
              <div className="bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#ef4444] text-xs p-3 rounded mb-4">
                {loginError}
              </div>
            )}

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
                <label className="block text-[10px] text-gray-400 uppercase tracking-wider mb-1">Mot de Passe :</label>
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
                className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition"
              >
                S'authentifier
              </button>
            </form>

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
              <span className="font-display text-2xl font-black text-[#f7c600] tracking-tighter">
                REJOINDRE <span className="text-white">GRATUITEMENT</span>
              </span>
              <p className="text-xs text-gray-400 mt-1">L'administrateur validera immédiatement votre accès VIP.</p>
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
                <h4 className="font-bold text-white uppercase text-xs tracking-wider mb-1">Inscription enregistrée</h4>
                <p className="text-[11px] text-gray-400 leading-relaxed mb-4">{regSuccessMsg}</p>
                <div className="bg-black/30 p-2 text-[10px] rounded border border-white/5 text-amber-500 mb-2">
                  💡 <strong>Démo Tipster :</strong> Ouvrez l'accès Directeur / Admin (Bouton en bas à droite de l'écran), allez sous l'onglet <strong>Gestion Membres</strong> et cliquez sur <strong>Ap. 30j</strong> ou <strong>90j</strong> pour approuver instantanément votre propre compte !
                </div>
                <button
                  id="btn-close-reg-success"
                  onClick={() => {
                    setShowRegisterModal(false);
                    setShowLoginModal(true);
                  }}
                  className="bg-[#f7c600] text-black font-semibold text-xs py-2 px-4 rounded w-full uppercase"
                >
                  Aller vers la connexion
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div className="bg-[#003b21]/20 border border-[#126e51] rounded p-3 text-amber-500 text-[10px] font-mono leading-relaxed space-y-1 shadow-inner">
                  <p className="font-bold flex items-center gap-1 text-[#ffdf00]">⚠️ INFORMATION COMPTE VIP :</p>
                  <p className="text-gray-200 font-sans text-[11px] leading-relaxed">
                    Il faut obligatoirement s'inscrire avec un <strong>email valide</strong> pour que l'admin prenne contact avec vous afin de vous rajouter <strong>gratuitement en VIP !</strong>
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

                <p className="text-[9px] text-gray-500 leading-tight">
                  En vous inscrivant, vous confirmez être majeur (18+) et acceptez d'être recontacté pour d'éventuels renouvellements de période VIP.
                </p>

                <button
                  id="btn-register-submit"
                  type="submit"
                  className="w-full bg-[#f7c600] text-black font-display font-black text-xs uppercase py-2.5 rounded hover:bg-[#f7c600]/90 transition"
                >
                  Créer mon compte Gratuit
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



    </div>
  );
}
