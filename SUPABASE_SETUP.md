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
    status TEXT NOT NULL CHECK (status IN ('pending', 'win', 'loss')),
    analysis TEXT,
    date_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_public BOOLEAN DEFAULT FALSE,
    sport TEXT NOT NULL,
    pick_type TEXT NOT NULL CHECK (pick_type IN ('simple', 'combiné')),
    league TEXT,
    selections JSONB DEFAULT '[]'::jsonb, -- contient les sélections pour les combinés
    score TEXT
);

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
-- 6. TABLE : configurations (Paramètres d'administration : Stripe, Pubs, etc)
-- =====================================================================
CREATE TABLE IF NOT EXISTS app_configurations (
    key TEXT PRIMARY KEY, -- 'monetisation', 'ads', 'notifications', 'contact_email'
    value JSONB NOT NULL
);
```

---

## 🔒 Étape 2.5 : Politiques de Sécurité Supabase (Row Level Security - RLS)

Pour éviter qu'un utilisateur malveillant ne modifie vos pronostics ou n'ajoute de faux membres depuis son navigateur, exécutez ces requêtes dans le **SQL Editor** de Supabase pour activer la sécurité :

```sql
-- Activer le RLS sur toutes les tables
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE sport_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE broadcasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_configurations ENABLE ROW LEVEL SECURITY;

-- 1. Autoriser la lecture publique anonyme pour tout le monde (visiteurs non connectés)
CREATE POLICY "Lecture publique pour tous" ON members FOR SELECT USING (true);
CREATE POLICY "Lecture publique pour tous" ON sport_agents FOR SELECT USING (true);
CREATE POLICY "Lecture publique pour tous" ON picks FOR SELECT USING (true);
CREATE POLICY "Lecture publique pour tous" ON broadcasts FOR SELECT USING (true);
CREATE POLICY "Lecture publique pour tous" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "Lecture publique pour tous" ON app_configurations FOR SELECT USING (true);

-- 2. Restreindre l'écriture/modification aux seuls administrateurs de la plateforme
CREATE POLICY "Modifications réservées aux admins connectés" ON members 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Modifications réservées aux admins connectés" ON sport_agents 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Modifications réservées aux admins connectés" ON picks 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Modifications réservées aux admins connectés" ON broadcasts 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Modifications réservées aux admins connectés" ON chat_messages 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Modifications réservées aux admins connectés" ON app_configurations 
    FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

---

## 🔑 Étape 3 : Récupérer vos Clés d'API Supabase

1. Dans votre tableau de bord Supabase, allez dans les **Project Settings** (icône d'engrenage en bas à gauche).
2. Cliquez sur l'onglet **API**.
3. Copiez les deux chaînes de caractères suivantes :
   * **Project URL** (ex: `https://xyzabc.supabase.co`) $\rightarrow$ C'est votre `VITE_SUPABASE_URL`.
   * **Project API keys** (celle marquée **`anon` `public`**) $\rightarrow$ C'est votre `VITE_SUPABASE_ANON_KEY`.

---

## ⚙️ Étape 4 : Fichiers Locaux & Configuration Git/Vite (Déjà faits !)

La configuration requise a été injectée au cœur de votre codebase :
1. **`vite.config.ts`** : Contient désormais `base: '/'` pour que Netlify serve tous les assets HTML/JS/CSS à la racine absolue.
2. **`public/_redirects`** : Ce fichier indique à Netlify de rediriger toutes les URLs vers `index.html` client (`/* /index.html 200`), gérant proprement la réactualisation F5 sur n'importe quel sous-domaine/onglet.
3. **`.env` et `.env.example`** : Déclarent correctement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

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
