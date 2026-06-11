import React from 'react';

interface LegalPageProps {
  onBack: () => void;
}

export function MentionsLegales({ onBack }: LegalPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 text-gray-300">
      <button 
        id="btn-back-mentions"
        onClick={onBack} 
        className="mb-6 flex items-center text-xs font-semibold text-[#f7c600] uppercase tracking-wider hover:opacity-80 transition"
      >
        ← Retour au site
      </button>
      <h1 className="text-3xl font-sans font-bold text-white mb-6 border-b border-[#2a2a2a] pb-4">Mentions Légales</h1>
      
      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">1. Éditeur du Site</h2>
        <p className="leading-relaxed mb-2 text-sm text-gray-400">
          Le site <strong>BetTipster SaaS</strong> est édité par la société <strong>BetTipster Network SAS</strong>.
        </p>
        <p className="leading-relaxed text-sm text-gray-400">
          Capital social : 15 000 €<br />
          Siège social : 75 Avenue des Champs-Élysées, 75008 Paris, France<br />
          RCS Paris : 849 203 109<br />
          Numéro TVA intracommunautaire : FR 84 849203109<br />
          Directeur de la publication : mfktim@gmail.com
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">2. Hébergeur</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Ce site est hébergé par la plateforme Cloud Run de Google Cloud Platform (GCP).<br />
          Google Cloud Infrastructure, Commanditaire d'hébergement européen :<br />
          Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irlande.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">3. Propriété Intellectuelle</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          La structure générale ainsi que les textes, images animées ou non, son savoir-faire et tous les autres éléments composant le site sont la propriété exclusive de BetTipster Network SAS. Toute représentation totale ou partielle de ce site par quelle que personne que ce soit, sans l'autorisation expresse de l'éditeur est interdite et constituerait une contrefaçon sanctionnée par les articles L. 335-2 et suivants du Code de la propriété intellectuelle.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">4. Limitation de Responsabilité</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          BetTipster SaaS diffuse des analyses, statistiques et pronostics d'ordre purement informatif ou récréatif. L'éditeur ne saurait être tenu pour responsable de toute perte financière subie par l'utilisateur du fait de l'interprétation ou de la mise en œuvre des informations diffusées sur le site. Les paris sportifs comportent des risques inhérents majeurs dont l'abonné assume l'entière charge et responsabilité.
        </p>
      </section>
    </div>
  );
}

export function CGU({ onBack }: LegalPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 text-gray-300">
      <button 
        id="btn-back-cgu"
        onClick={onBack} 
        className="mb-6 flex items-center text-xs font-semibold text-[#f7c600] uppercase tracking-wider hover:opacity-80 transition"
      >
        ← Retour au site
      </button>
      <h1 className="text-3xl font-sans font-bold text-white mb-6 border-b border-[#2a2a2a] pb-4">Conditions Générales d'Utilisation (CGU)</h1>
      
      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">1. Objet et acceptation des CGU</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Les présentes Conditions Générales d'Utilisation (ci-après "CGU") déterminent les règles d'accès au site et les conditions d'utilisation des services d'analyse et de pronostics sportifs proposés par BetTipster SaaS. Tout accès ou inscription implique l'acceptation sans réserve des présentes CGU par l'utilisateur.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">2. Description des Services</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          BetTipster SaaS propose aux abonnés agréés un accès à un tableau de bord regroupant des pronostics de paris sportifs établis par nos agents experts (NBA, Football, Safe combinés).
          Nos services n'incluent pas l'organisation de jeux d'argent ou de paris en ligne. Nous ne sommes pas un opérateur de jeux de cercle ou de paris sportifs au sens de l'ANJ.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">3. Obligations de l'Utilisateur</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          L'utilisateur s'engage à être majeur (plus de 18 ans en France) et à ne pas partager ses identifiants personnels d'accès avec des tiers. Toute diffusion publique des analyses réservées ou des captures d'écran du canal VIP est strictement interdite et donnera lieu à la résiliation immédiate du compte sans remboursement, sans préjudice de poursuites juridiques supplémentaires.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">4. Modalités de Résiliation</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          L'accès de l'abonné VIP expire automatiquement au terme du forfait choisi (30, 90 ou 365 jours), à moins qu'un renouvellement ne soit validé par l'administration. Un utilisateur dont le comportement enfreint les règles d'éthique de la communauté peut se voir révoqué par le gestionnaire sans délai.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">5. Loi Applicable</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Les présentes CGU sont régies par le droit français. En cas de contestation ou de litige survenant à l'occasion de l'exécution ou de l'interprétation des présentes, et à défaut de médiation à l'amiable, compétence exclusive est attribuée aux tribunaux compétents de Paris.
        </p>
      </section>
    </div>
  );
}

export function Confidentialite({ onBack }: LegalPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 text-gray-300">
      <button 
        id="btn-back-conf"
        onClick={onBack} 
        className="mb-6 flex items-center text-xs font-semibold text-[#f7c600] uppercase tracking-wider hover:opacity-80 transition"
      >
        ← Retour au site
      </button>
      <h1 className="text-3xl font-sans font-bold text-white mb-6 border-b border-[#2a2a2a] pb-4">Politique de Confidentialité</h1>
      
      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">1. Données Collectées</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Lors du processus d'inscription et de connexion de nos membres, nous collectons les données suivantes :
        </p>
        <ul className="list-disc pl-6 text-sm text-gray-400 space-y-1 my-2">
          <li>Prénom et Nom de l'utilisateur</li>
          <li>Adresse e-mail valide</li>
          <li>Mot de passe individuel d'accès (chiffré de manière irréversible)</li>
          <li>Données de connexion (adresse IP anonymisée, date et heure)</li>
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">2. Utilisation et Partage des Données</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Vos informations sont traitées uniquement pour administrer vos droits d'accès VIP au SaaS sportif (calcul de l'expiration du plan) et assurer le support. Nous ne procédons à **aucun transfert, aucune revente, aucun ciblage publicitaire tiers** de vos données personnelles.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">3. Durée de Conservation</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Les comptes "Inactifs" ou "Expirés" dont l'utilisateur ne demande pas la suppression sont archivés pendant un délai maximal de 3 ans avant destruction automatique. En cas de suppression demandée par le membre, toutes les métadonnées nominatives sont purgées dans le respect des dispositions légales.
        </p>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-3">4. Vos Droits (RGPD)</h2>
        <p className="leading-relaxed text-sm text-gray-400">
          Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez de droits d'accès, de rectification, de portabilité et de suppression de vos données personnelles. Vous pouvez également vous opposer ou demander la limitation du traitement.
        </p>
        <p className="leading-relaxed mt-2 text-sm text-gray-400">
          Pour exercer ces droits, vous pouvez contacter directement notre Délégué à la Protection des Données (DPO) par e-mail : <strong>mfktim@gmail.com</strong>.
        </p>
      </section>
    </div>
  );
}
