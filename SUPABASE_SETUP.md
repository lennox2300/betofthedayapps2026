# 🚀 Guide de Configuration : Supabase + Netlify + GitHub

Ce guide contient toutes les instructions et le code nécessaire pour déployer votre projet de paris sportifs de **A à Z** en utilisant **Supabase** comme base de données interactive et **Netlify** pour l'hébergement continu via votre compte GitHub (`lennox2300`).

---

## 📅 Étape 1 : Créer le Projet sur Supabase

1. Connectez-vous sur [Supabase](https://supabase.com/).
2. Cliquez sur **"New Project"**.
3. Sélectionnez votre organisation, choisissez un nom de projet (ex: `betofday-db`), définissez un mot de passe sécurisé pour la base de données PostgreSQL, et choisissez la région la plus proche (ex: *Europe (Paris)*).
4. Attendez environ 1 à 2 minutes pendant la création du projet.

---

## 🗄️ Étape 2 : Créer les Tables SQL (SQL Editor)

Dans votre projet Supabase, allez dans le menu vertical gauche et cliquez sur **SQL Editor**, puis sur **"New Query"**. Copiez-collez l'intégralité du script SQL ci-dessous et cliquez sur **"Run"** :

```sql
-- =====================================================================
-- 1. TABLE : members (Membres & Admin)
-- =====================================================================
CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    join_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    duration INTEGER NOT NULL DEFAULT 30,
    status TEXT NOT NULL CHECK (status IN ('active', 'expiring', 'expired', 'pending_approval')),
    expiration_date TIMESTAMP WITH TIME ZONE,
    is_tipster BOOLEAN DEFAULT FALSE,
    tipster_agent_id TEXT CHECK (tipster_agent_id IN ('nba', 'foot', 'safe'))
);

-- =====================================================================
-- 2. TABLE : sport_agents (Les Tipsters)
-- =====================================================================
CREATE TABLE IF NOT EXISTS sport_agents (
    id TEXT PRIMARY KEY CHECK (id IN ('nba', 'foot', 'safe')),
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    specialty TEXT NOT NULL,
    description TEXT,
    success_rate INTEGER DEFAULT 0,
    roi NUMERIC DEFAULT 0.0,
    bankroll_units NUMERIC DEFAULT 3333.3,
    streak TEXT DEFAULT '0-',
    recent_picks TEXT[] DEFAULT '{}', -- stocke la liste ('W' ou 'L')
    system_instructions TEXT,
    facebook_url TEXT,
    twitter_url TEXT,
    instagram_url TEXT,
    tiktok_url TEXT,
    youtube_url TEXT,
    telegram_url TEXT
);

-- Insérer les agents initiaux s'ils n'existent pas
INSERT INTO sport_agents (id, name, avatar, specialty, description, success_rate, roi, bankroll_units, streak, recent_picks, system_instructions, facebook_url, twitter_url, instagram_url, tiktok_url, youtube_url, telegram_url)
VALUES 
('foot', 'Frank', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', 'Sûreté & Analyses (Tipster 1)', 'Analyste senior de notre équipe. Approche stratégique basée sur la forme physique consolidée et les dynamiques de vestiaires.', 74, 12.4, 3333, '3-', '{}', 'tu es Frank...', 'https://facebook.com', 'https://x.com', 'https://instagram.com', 'https://tiktok.com', 'https://youtube.com', 'https://t.me/'),
('nba', 'Andy', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 'Projections & Statistiques (Tipster 2)', 'Ancien chercheur en modèle de probabilités. Chasseur d''anomalies de cotes mondiales sur tous types de sports.', 69, 9.8, 3333, '2-', '{}', 'tu es Andy...', 'https://facebook.com', 'https://x.com', 'https://instagram.com', 'https://tiktok.com', 'https://youtube.com', 'https://t.me/'),
('safe', 'Marie', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80', 'Paris Long-Terme & Combinés (Tipster 3)', 'Spécialiste de la minimisation des risques. Maximise le taux de réussite brut de sa bankroll par une discipline de fer.', 82, 15.1, 3334, '5-', '{}', 'tu es Marie...', 'https://facebook.com', 'https://x.com', 'https://instagram.com', 'https://tiktok.com', 'https://youtube.com', 'https://t.me/')
ON CONFLICT (id) DO NOTHING;

-- =====================================================================
-- 3. TABLE : picks (Pronostics)
-- =====================================================================
CREATE TABLE IF NOT EXISTS picks (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES sport_agents(id) ON DELETE CASCADE,
    match_name TEXT NOT NULL,
    bet_type TEXT NOT NULL,
    odds NUMERIC NOT NULL,
    stake_units INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'win', 'loss', 'won', 'lost', 'void', 'refunded')),
    analysis TEXT,
    date_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_public BOOLEAN DEFAULT FALSE,
    sport TEXT NOT NULL,
    pick_type TEXT NOT NULL CHECK (pick_type IN ('simple', 'combiné', 'perso')),
    league TEXT,
    selections JSONB DEFAULT '[]'::jsonb, -- contient les sélections pour les combinés
    score TEXT,
    image_url TEXT,
    ticket_title TEXT
);

-- Mise à jour non destructive si la table picks existe déjà
ALTER TABLE public.picks ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.picks ADD COLUMN IF NOT EXISTS ticket_title TEXT;
ALTER TABLE public.picks DROP CONSTRAINT IF EXISTS picks_status_check;
ALTER TABLE public.picks ADD CONSTRAINT picks_status_check CHECK (status IN ('pending', 'win', 'loss', 'won', 'lost', 'void', 'refunded'));
ALTER TABLE public.picks DROP CONSTRAINT IF EXISTS picks_pick_type_check;
ALTER TABLE public.picks ADD CONSTRAINT picks_pick_type_check CHECK (pick_type IN ('simple', 'combiné', 'perso'));

-- =====================================================================
-- 4. TABLE : broadcasts (Canal Telegram / Infos)
-- =====================================================================
CREATE TABLE IF NOT EXISTS broadcasts (
    id TEXT PRIMARY KEY,
    agent_id TEXT REFERENCES sport_agents(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    video_url TEXT,
    audio_url TEXT,
    date_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_public BOOLEAN DEFAULT FALSE,
    is_analysis BOOLEAN DEFAULT FALSE,
    likes INTEGER DEFAULT 0,
    votes_good INTEGER DEFAULT 0,
    votes_bad INTEGER DEFAULT 0
);

-- =====================================================================
-- 5. TABLE : chat_messages (Messages d'intelligence artificielle)
-- =====================================================================
CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES sport_agents(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'agent')),
    content TEXT NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- 6. TABLE : super_bankers (Tickets VIP Live & Archives)
-- =====================================================================
CREATE TABLE IF NOT EXISTS super_bankers (
    id TEXT PRIMARY KEY,
    match_name TEXT NOT NULL,
    title TEXT,
    sport TEXT NOT NULL DEFAULT 'foot',
    odds NUMERIC NOT NULL,
    stake_euros NUMERIC NOT NULL DEFAULT 100,
    stake_units NUMERIC,
    image_url TEXT NOT NULL,
    date_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_vip BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    result_status TEXT NOT NULL DEFAULT 'live' CHECK (result_status IN ('live', 'win', 'loss', 'void', 'refund', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Mise à jour non destructive si la table super_bankers existe déjà
ALTER TABLE public.super_bankers ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.super_bankers ADD COLUMN IF NOT EXISTS stake_units NUMERIC;
ALTER TABLE public.super_bankers ADD COLUMN IF NOT EXISTS is_vip BOOLEAN DEFAULT TRUE;
ALTER TABLE public.super_bankers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE public.super_bankers DROP CONSTRAINT IF EXISTS super_bankers_result_status_check;
ALTER TABLE public.super_bankers ADD CONSTRAINT super_bankers_result_status_check CHECK (result_status IN ('live', 'win', 'loss', 'void', 'refund', 'archived', 'pending'));

-- =====================================================================
-- 7. TABLE : app_configurations & logo_catalog
-- =====================================================================
CREATE TABLE IF NOT EXISTS app_configurations (
    key TEXT PRIMARY KEY, -- 'ads', 'site_config' (NE JAMAIS stocker de clés secrètes Stripe/PayPal/OneSignal ici)
    value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS logo_catalog (
    id TEXT PRIMARY KEY,
    catalog JSONB NOT NULL DEFAULT '[]'::jsonb,
    standalone_teams JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 🔒 Étape 2.5 : Politiques de Sécurité Supabase (Row Level Security - RLS Strict)

Exécutez ce script complet dans le **SQL Editor** de Supabase. Il garantit :
- Aucun visiteur ne peut lire les e-mails des autres membres ni les configurations privées.
- Un membre ne peut lire/modifier que ses propres infos de base et **ne peut jamais s'auto-attribuer le rôle `admin`, `tipster` ou `VIP actif`** (bloqué par RLS + Trigger PostgreSQL).
- Seul l'administrateur vérifié par JWT (`mfktim@gmail.com`) peut créer, modifier ou supprimer les pronostics, membres, tickets, paramètres et images Storage (et les tipsters actifs uniquement sur leur propre agent).

```sql
-- =====================================================================
-- FONCTIONS D'AUTORISATION SERVEUR (JWT & Base de données)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(LOWER(auth.jwt() ->> 'email') = 'mfktim@gmail.com', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_active_vip()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR EXISTS (
    SELECT 1 FROM public.members m
    WHERE LOWER(m.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      AND m.status IN ('active', 'expiring')
      AND (m.expiration_date IS NULL OR m.expiration_date > NOW())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_tipster_for_agent(target_agent_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR EXISTS (
    SELECT 1 FROM public.members m
    WHERE LOWER(m.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      AND m.status = 'active'
      AND m.is_tipster = TRUE
      AND m.tipster_agent_id = target_agent_id
  );
$$;

-- =====================================================================
-- ACTIVER LE RLS SUR TOUTES LES TABLES
-- =====================================================================
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sport_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.super_bankers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logo_catalog ENABLE ROW LEVEL SECURITY;

-- Nettoyage d'éventuelles anciennes politiques permissives
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.members;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.members;
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.sport_agents;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.sport_agents;
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.picks;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.picks;
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.broadcasts;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.broadcasts;
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.chat_messages;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.chat_messages;
DROP POLICY IF EXISTS "Lecture publique pour tous" ON public.app_configurations;
DROP POLICY IF EXISTS "Modifications réservées aux admins connectés" ON public.app_configurations;

-- =====================================================================
-- 1. MEMBERS : confidentialité + anti-auto-promotion
-- =====================================================================
CREATE POLICY "members_select_own_or_admin" ON public.members
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );

-- Inscription autorisée uniquement pour son propre email en statut pending_approval (non VIP, non tipster)
CREATE POLICY "members_insert_self_pending" ON public.members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
      AND status = 'pending_approval'
      AND COALESCE(is_tipster, FALSE) = FALSE
      AND tipster_agent_id IS NULL
    )
  );

-- L'utilisateur ne peut modifier que son propre profil (prénom/nom) ; l'admin peut tout gérer
CREATE POLICY "members_update_own_or_admin" ON public.members
  FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  )
  WITH CHECK (
    public.is_admin()
    OR LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY "members_delete_admin_only" ON public.members
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Trigger anti-escalade : empêche tout utilisateur non-admin de modifier status, is_tipster, expiration, duration
CREATE OR REPLACE FUNCTION public.prevent_member_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.status := OLD.status;
    NEW.is_tipster := OLD.is_tipster;
    NEW.tipster_agent_id := OLD.tipster_agent_id;
    NEW.duration := OLD.duration;
    NEW.expiration_date := OLD.expiration_date;
    NEW.email := OLD.email;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_member_privilege_escalation ON public.members;
CREATE TRIGGER trg_prevent_member_privilege_escalation
  BEFORE UPDATE ON public.members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_member_privilege_escalation();

-- =====================================================================
-- 2. SPORT_AGENTS : lecture publique, écriture admin
-- =====================================================================
CREATE POLICY "sport_agents_public_read" ON public.sport_agents
  FOR SELECT USING (true);

CREATE POLICY "sport_agents_admin_write" ON public.sport_agents
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 3. PICKS : public si is_public=true (ou résolu), sinon VIP/Admin ; écriture Admin ou Tipster dédié
-- =====================================================================
DROP POLICY IF EXISTS "picks_read_public_or_vip" ON public.picks;
CREATE POLICY "picks_read_public_or_vip" ON public.picks
  FOR SELECT
  USING (
    is_public = TRUE
    OR status IN ('win', 'loss', 'won', 'lost', 'void', 'refunded')
    OR public.is_active_vip()
  );

CREATE POLICY "picks_insert_admin_or_tipster" ON public.picks
  FOR INSERT TO authenticated
  WITH CHECK (public.is_tipster_for_agent(agent_id));

CREATE POLICY "picks_update_admin_or_tipster" ON public.picks
  FOR UPDATE TO authenticated
  USING (public.is_tipster_for_agent(agent_id))
  WITH CHECK (public.is_tipster_for_agent(agent_id));

CREATE POLICY "picks_delete_admin_or_tipster" ON public.picks
  FOR DELETE TO authenticated
  USING (public.is_tipster_for_agent(agent_id));

-- =====================================================================
-- 4. BROADCASTS : lecture publique si is_public=true, sinon VIP/Admin ; écriture Admin/Tipster
-- =====================================================================
CREATE POLICY "broadcasts_read_public_or_vip" ON public.broadcasts
  FOR SELECT
  USING (is_public = TRUE OR public.is_active_vip());

CREATE POLICY "broadcasts_write_admin_or_tipster" ON public.broadcasts
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR (agent_id IS NOT NULL AND public.is_tipster_for_agent(agent_id))
  )
  WITH CHECK (
    public.is_admin()
    OR (agent_id IS NOT NULL AND public.is_tipster_for_agent(agent_id))
  );

-- =====================================================================
-- 5. SUPER_BANKERS : lecture VIP/Admin (ou tickets gagnés archivés), écriture Admin
-- =====================================================================
CREATE POLICY "super_bankers_read_vip_or_won" ON public.super_bankers
  FOR SELECT
  USING (result_status = 'win' OR public.is_active_vip());

CREATE POLICY "super_bankers_admin_write" ON public.super_bankers
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 6. CHAT_MESSAGES : lecture/écriture VIP ou Admin uniquement
-- =====================================================================
CREATE POLICY "chat_messages_vip_read" ON public.chat_messages
  FOR SELECT TO authenticated
  USING (public.is_active_vip());

CREATE POLICY "chat_messages_vip_insert" ON public.chat_messages
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_vip());

CREATE POLICY "chat_messages_admin_manage" ON public.chat_messages
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "chat_messages_admin_delete" ON public.chat_messages
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- =====================================================================
-- 7. APP_CONFIGURATIONS & LOGO_CATALOG
-- =====================================================================
-- Seules les clés publiques non sensibles sont lisibles publiquement (jamais de clés secrètes Stripe/PayPal/REST API)
DROP POLICY IF EXISTS "app_configurations_public_safe_read" ON public.app_configurations;
CREATE POLICY "app_configurations_public_safe_read" ON public.app_configurations
  FOR SELECT
  USING (
    key IN (
      'ads',
      'site_config',
      'vip_open',
      'season_archives',
      'superbanker_archives',
      'contact_email',
      'notifications_public',
      'superbanker_public_teaser'
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "app_configurations_admin_write" ON public.app_configurations;
CREATE POLICY "app_configurations_admin_write" ON public.app_configurations
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "logo_catalog_public_read" ON public.logo_catalog
  FOR SELECT USING (true);

CREATE POLICY "logo_catalog_admin_write" ON public.logo_catalog
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 8. STORAGE BUCKETS ('logos' & 'super-banker')
-- =====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true), ('super-banker', 'super-banker', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read logos" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Admin update logos" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete logos" ON storage.objects;

CREATE POLICY "storage_public_read_assets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('logos', 'super-banker'));

CREATE POLICY "storage_admin_insert_assets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('logos', 'super-banker') AND public.is_admin());

CREATE POLICY "storage_admin_update_assets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id IN ('logos', 'super-banker') AND public.is_admin())
  WITH CHECK (bucket_id IN ('logos', 'super-banker') AND public.is_admin());

CREATE POLICY "storage_admin_delete_assets" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id IN ('logos', 'super-banker') AND public.is_admin());

-- =====================================================================
-- 9. SYNCHRONISATION TEMPS RÉEL (SUPABASE REALTIME)
-- =====================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['picks', 'broadcasts', 'super_bankers', 'sport_agents', 'app_configurations', 'members']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
```

---

## 🔑 Étape 3 : Récupérer vos Clés d'API Supabase

1. Dans votre tableau de bord Supabase (projet **betofday**), allez dans les **Project Settings** (icône d'engrenage en bas à gauche).
2. Cliquez sur l'onglet **API**.
3. Vous y trouverez vos 2 valeurs :
   * **Project URL** : `https://ionezxlqdjhviugozwme.supabase.co` $\rightarrow$ C'est votre `VITE_SUPABASE_URL`.
   * **Project API keys** (celle marquée **`Publishable key`** ou **`anon` `public`**) $\rightarrow$ C'est votre `VITE_SUPABASE_ANON_KEY`.
   *(⚠️ Attention : Ne prenez surtout PAS la `Secret key` / `service_role` qui doit rester strictement côté serveur !)*

---

## 🌐 Étape 3.5 : Activer la Connexion avec un Compte Google (Google OAuth)

Pour permettre à vos utilisateurs et à vous-même de vous connecter en 1 clic avec un compte Google :

### A. Dans la Google Cloud Console (Identifiants OAuth)
1. Allez sur **[console.cloud.google.com](https://console.cloud.google.com/)**.
2. Créez un nouveau projet ou sélectionnez votre projet existant.
3. Dans le menu de gauche, allez dans **API et services** $\rightarrow$ **Identifiants** (Credentials).
4. Cliquez sur **"+ Créer des identifiants"** $\rightarrow$ **"ID client OAuth"**.
   *(Si demandé, configurez rapidement l'écran de consentement OAuth en type "Externe" avec le nom "Bet of the Day").*
5. Choisissez le type d'application : **Application Web**.
6. Dans la section **"Origines JavaScript autorisées"**, ajoutez uniquement votre domaine de production :
   * `https://betoftheday.netlify.app` *(+ votre domaine personnalisé si vous en ajoutez un)*
7. Dans la section **"URI de redirection autorisés"**, collez très exactement l'URL de redirection de votre Supabase :
   * `https://ionezxlqdjhviugozwme.supabase.co/auth/v1/callback`
8. Cliquez sur **Créer**. Copiez votre **ID client** et votre **Code secret du client**.

### B. Dans votre Tableau de Bord Supabase
1. Dans Supabase, allez dans **Authentication** $\rightarrow$ **Providers** $\rightarrow$ **Google**.
2. Activez **"Enable Google provider"**, collez votre **Client ID** et **Client Secret**, puis cliquez sur **Save**.
3. Dans **Authentication** $\rightarrow$ **URL Configuration** :
   * **Site URL** : mettez `https://betoftheday.netlify.app` (pas de `localhost` en production !)
   * **Redirect URLs** : mettez `https://betoftheday.netlify.app/**` (retirez `http://localhost:3000/**` avant l'ouverture publique).
   * Cliquez sur **"Save"**.

---

## ⚙️ Étape 4 : Fichiers Locaux & Déploiement Netlify (Déjà configurés !)

La configuration de déploiement et sécurité HTTP est en place :
1. **`vite.config.ts`** : Contient `base: '/'`.
2. **`public/_redirects`** : Contient `/* /index.html 200` pour le routage SPA.
3. **`netlify.toml`** : Ajoute `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` et désactive le cache sur `/sw.js` et `/index.html`.
4. **`public/sw.js`** : Service Worker avec `skipWaiting()` et `clients.claim()` pour que chaque déploiement Netlify s'applique immédiatement chez les utilisateurs.
5. **`.env.example`** et **`.gitignore`** : `.env*` est ignoré par Git et aucune clé secrète n'est commitée.

---

## ⚡ Étape 5 : Connecter à Netlify & Variables d'environnement

1. Connectez-vous sur votre compte **Netlify**.
2. Cliquez sur **"Add new site"** $\rightarrow$ **"Import from existing project"**.
3. Connectez votre compte GitHub **lennox2300** et choisissez le dépôt correspondant à ce projet.
4. Dans l'écran de configuration du build, laissez les valeurs par défaut qui sont détectées par Netlify :
   * **Build command** : `npm run build`
   * **Publish directory** : `dist`
5. **CRITICAL : Ajouter les variables d'environnement dans Netlify** :
   * Avant de cliquer sur "Deploy site", cliquez sur le bouton **"Advanced build settings"** ou allez dans **"Site configuration"** $\rightarrow$ **"Environment variables"**.
   * Ajoutez les 2 clés d'API récupérées à l'Étape 3 :
     * Clé : `VITE_SUPABASE_URL` | Valeur : `https://your-project-id.supabase.co`
     * Clé : `VITE_SUPABASE_ANON_KEY` | Valeur : `eyJhbGciOi...`
6. Cliquez sur **"Deploy site"**. Netlify va compiler votre application React et la mettre en ligne instantanément.

---

## 🔌 Étape 6 (Optionnelle) : Raccorder le code React à Supabase

Si vous souhaitez débrancher le `localStorage` actuel pour interagir en temps réel avec Supabase, vous pouvez installer l'excellent kit de connexion Supabase JS officiel :

```bash
npm install @supabase/supabase-js
```

Puis instanciez votre client Supabase n'importe où (ex: dans un fichier `src/utils/supabaseClient.ts`) :

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

Et remplacez vos fonctions dans `src/utils/db.ts` par des appels asynchrones en temps réel, par exemple :
```typescript
// Récupérer les membres en temps réel
export async function fetchMembersFromSupabase() {
  const { data, error } = await supabase.from('members').select('*');
  if (error) console.error(error);
  return data;
}
```
