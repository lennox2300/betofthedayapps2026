/**
 * Utility for mapping team / club names to high-quality logos
 * from the public CDN of luukhopman/football-logos repository
 * and custom championships/teams stored in Supabase.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient';

export interface TeamLogoInfo {
  leagueFolder: string;
  filename: string;
}

// Map common names and variations to the exact filenames in the repository
export const TEAM_LOGOS_MAP: Record<string, TeamLogoInfo> = {
  // France - Ligue 1
  'psg': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  'paris': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  'paris sg': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  'paris saint germain': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  'paris saint-germain': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  'psg (m)': { leagueFolder: 'France - Ligue 1', filename: 'Paris Saint-Germain' },
  
  'marseille': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Marseille' },
  'olympique marseille': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Marseille' },
  'om': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Marseille' },
  
  'monaco': { leagueFolder: 'France - Ligue 1', filename: 'AS Monaco' },
  'as monaco': { leagueFolder: 'France - Ligue 1', filename: 'AS Monaco' },
  'monaco fc': { leagueFolder: 'France - Ligue 1', filename: 'AS Monaco' },
  
  'lyon': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Lyon' },
  'olympique lyon': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Lyon' },
  'olympique lyonnais': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Lyon' },
  'ol': { leagueFolder: 'France - Ligue 1', filename: 'Olympique Lyon' },
  
  'lens': { leagueFolder: 'France - Ligue 1', filename: 'RC Lens' },
  'rc lens': { leagueFolder: 'France - Ligue 1', filename: 'RC Lens' },
  
  'lille': { leagueFolder: 'France - Ligue 1', filename: 'LOSC Lille' },
  'losc': { leagueFolder: 'France - Ligue 1', filename: 'LOSC Lille' },
  'losc lille': { leagueFolder: 'France - Ligue 1', filename: 'LOSC Lille' },
  
  'nice': { leagueFolder: 'France - Ligue 1', filename: 'OGC Nice' },
  'ogc nice': { leagueFolder: 'France - Ligue 1', filename: 'OGC Nice' },
  
  'brest': { leagueFolder: 'France - Ligue 1', filename: 'Stade Brestois 29' },
  'stade brestois': { leagueFolder: 'France - Ligue 1', filename: 'Stade Brestois 29' },
  'stade brestois 29': { leagueFolder: 'France - Ligue 1', filename: 'Stade Brestois 29' },
  
  'rennes': { leagueFolder: 'France - Ligue 1', filename: 'Stade Rennais FC' },
  'stade rennais': { leagueFolder: 'France - Ligue 1', filename: 'Stade Rennais FC' },
  'rennes fc': { leagueFolder: 'France - Ligue 1', filename: 'Stade Rennais FC' },
  
  'nantes': { leagueFolder: 'France - Ligue 1', filename: 'FC Nantes' },
  'fc nantes': { leagueFolder: 'France - Ligue 1', filename: 'FC Nantes' },

  'toulouse': { leagueFolder: 'France - Ligue 1', filename: 'FC Toulouse' },
  'fc toulouse': { leagueFolder: 'France - Ligue 1', filename: 'FC Toulouse' },

  'auxerre': { leagueFolder: 'France - Ligue 1', filename: 'AJ Auxerre' },
  'aj auxerre': { leagueFolder: 'France - Ligue 1', filename: 'AJ Auxerre' },

  'angers': { leagueFolder: 'France - Ligue 1', filename: 'Angers SCO' },
  'angers sco': { leagueFolder: 'France - Ligue 1', filename: 'Angers SCO' },

  'lorient': { leagueFolder: 'France - Ligue 1', filename: 'FC Lorient' },
  'fc lorient': { leagueFolder: 'France - Ligue 1', filename: 'FC Lorient' },

  'metz': { leagueFolder: 'France - Ligue 1', filename: 'FC Metz' },
  'fc metz': { leagueFolder: 'France - Ligue 1', filename: 'FC Metz' },

  'strasbourg': { leagueFolder: 'France - Ligue 1', filename: 'RC Strasbourg Alsace' },
  'rc strasbourg': { leagueFolder: 'France - Ligue 1', filename: 'RC Strasbourg Alsace' },
  
  'reims': { leagueFolder: 'France - Ligue 1', filename: 'Stade de Reims' },
  'stade de reims': { leagueFolder: 'France - Ligue 1', filename: 'Stade de Reims' },
  
  'saint etienne': { leagueFolder: 'France - Ligue 1', filename: 'AS Saint-Étienne' },
  'saint-etienne': { leagueFolder: 'France - Ligue 1', filename: 'AS Saint-Étienne' },
  'as saint-etienne': { leagueFolder: 'France - Ligue 1', filename: 'AS Saint-Étienne' },
  'st etienne': { leagueFolder: 'France - Ligue 1', filename: 'AS Saint-Étienne' },

  // England - Premier League
  'arsenal': { leagueFolder: 'England - Premier League', filename: 'Arsenal' },
  'aston villa': { leagueFolder: 'England - Premier League', filename: 'Aston Villa' },
  'chelsea': { leagueFolder: 'England - Premier League', filename: 'Chelsea' },
  'liverpool': { leagueFolder: 'England - Premier League', filename: 'Liverpool' },
  'man city': { leagueFolder: 'England - Premier League', filename: 'Manchester City' },
  'mancity': { leagueFolder: 'England - Premier League', filename: 'Manchester City' },
  'manchester city': { leagueFolder: 'England - Premier League', filename: 'Manchester City' },
  'man united': { leagueFolder: 'England - Premier League', filename: 'Manchester United' },
  'man utd': { leagueFolder: 'England - Premier League', filename: 'Manchester United' },
  'manchester united': { leagueFolder: 'England - Premier League', filename: 'Manchester United' },
  'tottenham': { leagueFolder: 'England - Premier League', filename: 'Tottenham Hotspur' },
  'spurs': { leagueFolder: 'England - Premier League', filename: 'Tottenham Hotspur' },
  'newcastle': { leagueFolder: 'England - Premier League', filename: 'Newcastle United' },
  'newcastle united': { leagueFolder: 'England - Premier League', filename: 'Newcastle United' },
  'west ham': { leagueFolder: 'England - Premier League', filename: 'West Ham United' },
  'west ham united': { leagueFolder: 'England - Premier League', filename: 'West Ham United' },
  'everton': { leagueFolder: 'England - Premier League', filename: 'Everton' },
  'leicester': { leagueFolder: 'England - Premier League', filename: 'Leicester City' },
  'leicester city': { leagueFolder: 'England - Premier League', filename: 'Leicester City' },
  'brighton': { leagueFolder: 'England - Premier League', filename: 'Brighton & Hove Albion' },
  'crystal palace': { leagueFolder: 'England - Premier League', filename: 'Crystal Palace' },
  'ipswich': { leagueFolder: 'England - Premier League', filename: 'Ipswich Town' },
  'wolves': { leagueFolder: 'England - Premier League', filename: 'Wolverhampton Wanderers' },
  'wolverhampton': { leagueFolder: 'England - Premier League', filename: 'Wolverhampton Wanderers' },
  'southampton': { leagueFolder: 'England - Premier League', filename: 'Southampton' },
  'bournemouth': { leagueFolder: 'England - Premier League', filename: 'AFC Bournemouth' },
  'brentford': { leagueFolder: 'England - Premier League', filename: 'Brentford' },
  'nottingham': { leagueFolder: 'England - Premier League', filename: 'Nottingham Forest' },
  'nottingham forest': { leagueFolder: 'England - Premier League', filename: 'Nottingham Forest' },
  'fulham': { leagueFolder: 'England - Premier League', filename: 'Fulham' },

  // Spain - LaLiga
  'real madrid': { leagueFolder: 'Spain - LaLiga', filename: 'Real Madrid' },
  'real': { leagueFolder: 'Spain - LaLiga', filename: 'Real Madrid' },
  'madrid': { leagueFolder: 'Spain - LaLiga', filename: 'Real Madrid' },
  'barcelona': { leagueFolder: 'Spain - LaLiga', filename: 'FC Barcelona' },
  'barca': { leagueFolder: 'Spain - LaLiga', filename: 'FC Barcelona' },
  'fc barcelona': { leagueFolder: 'Spain - LaLiga', filename: 'FC Barcelona' },
  'barcelone': { leagueFolder: 'Spain - LaLiga', filename: 'FC Barcelona' },
  'atletico': { leagueFolder: 'Spain - LaLiga', filename: 'Atletico Madrid' },
  'atletico madrid': { leagueFolder: 'Spain - LaLiga', filename: 'Atletico Madrid' },
  'girona': { leagueFolder: 'Spain - LaLiga', filename: 'Girona FC' },
  'villarreal': { leagueFolder: 'Spain - LaLiga', filename: 'Villarreal CF' },
  'real sociedad': { leagueFolder: 'Spain - LaLiga', filename: 'Real Sociedad' },
  'sociedad': { leagueFolder: 'Spain - LaLiga', filename: 'Real Sociedad' },
  'sevilla': { leagueFolder: 'Spain - LaLiga', filename: 'Sevilla FC' },
  'seville': { leagueFolder: 'Spain - LaLiga', filename: 'Sevilla FC' },
  'athletic bilbao': { leagueFolder: 'Spain - LaLiga', filename: 'Athletic Club' },
  'bilbao': { leagueFolder: 'Spain - LaLiga', filename: 'Athletic Club' },
  'real betis': { leagueFolder: 'Spain - LaLiga', filename: 'Real Betis' },
  'betis': { leagueFolder: 'Spain - LaLiga', filename: 'Real Betis' },
  'valencia': { leagueFolder: 'Spain - LaLiga', filename: 'Valencia CF' },
  'valence': { leagueFolder: 'Spain - LaLiga', filename: 'Valencia CF' },

  // Italy - Serie A
  'inter': { leagueFolder: 'Italy - Serie A', filename: 'Inter Milan' },
  'inter milan': { leagueFolder: 'Italy - Serie A', filename: 'Inter Milan' },
  'juventus': { leagueFolder: 'Italy - Serie A', filename: 'Juventus FC' },
  'juve': { leagueFolder: 'Italy - Serie A', filename: 'Juventus FC' },
  'ac milan': { leagueFolder: 'Italy - Serie A', filename: 'AC Milan' },
  'milan': { leagueFolder: 'Italy - Serie A', filename: 'AC Milan' },
  'napoli': { leagueFolder: 'Italy - Serie A', filename: 'SSC Napoli' },
  'naples': { leagueFolder: 'Italy - Serie A', filename: 'SSC Napoli' },
  'roma': { leagueFolder: 'Italy - Serie A', filename: 'AS Roma' },
  'as roma': { leagueFolder: 'Italy - Serie A', filename: 'AS Roma' },
  'lazio': { leagueFolder: 'Italy - Serie A', filename: 'SS Lazio' },
  'atalanta': { leagueFolder: 'Italy - Serie A', filename: 'Atalanta BC' },
  'fiorentina': { leagueFolder: 'Italy - Serie A', filename: 'ACF Fiorentina' },
  'bologna': { leagueFolder: 'Italy - Serie A', filename: 'Bologna FC 1909' },
  'torino': { leagueFolder: 'Italy - Serie A', filename: 'Torino FC' },

  // Germany - Bundesliga
  'bayern': { leagueFolder: 'Germany - Bundesliga', filename: 'Bayern Munich' },
  'bayern munich': { leagueFolder: 'Germany - Bundesliga', filename: 'Bayern Munich' },
  'dortmund': { leagueFolder: 'Germany - Bundesliga', filename: 'Borussia Dortmund' },
  'borussia dortmund': { leagueFolder: 'Germany - Bundesliga', filename: 'Borussia Dortmund' },
  'leverkusen': { leagueFolder: 'Germany - Bundesliga', filename: 'Bayer Leverkusen' },
  'bayer leverkusen': { leagueFolder: 'Germany - Bundesliga', filename: 'Bayer Leverkusen' },
  'leipzig': { leagueFolder: 'Germany - Bundesliga', filename: 'RB Leipzig' },
  'rb leipzig': { leagueFolder: 'Germany - Bundesliga', filename: 'RB Leipzig' },
  'stuttgart': { leagueFolder: 'Germany - Bundesliga', filename: 'VfB Stuttgart' },
  'frankfurt': { leagueFolder: 'Germany - Bundesliga', filename: 'Eintracht Frankfurt' },
  'eintracht': { leagueFolder: 'Germany - Bundesliga', filename: 'Eintracht Frankfurt' },
  'gladbach': { leagueFolder: 'Germany - Bundesliga', filename: 'Borussia Mönchengladbach' },
  'werder': { leagueFolder: 'Germany - Bundesliga', filename: 'Werder Bremen' },
  'bremen': { leagueFolder: 'Germany - Bundesliga', filename: 'Werder Bremen' },
};

// Map common country names to flagcdn ISO codes
export const COUNTRY_FLAGS_MAP: Record<string, string> = {
  'france': 'fr',
  'cote d\'ivoire': 'ci',
  'cote d ivoire': 'ci',
  'côte d\'ivoire': 'ci',
  'côte d’ivoire': 'ci',
  'cote d\'ivoir': 'ci',
  'cote divoire': 'ci',
  'belgique': 'be',
  'belgium': 'be',
  'allemagne': 'de',
  'germany': 'de',
  'espagne': 'es',
  'spain': 'es',
  'italie': 'it',
  'italy': 'it',
  'angleterre': 'gb-eng',
  'england': 'gb-eng',
  'portugal': 'pt',
  'pays-bas': 'nl',
  'netherlands': 'nl',
  'hollande': 'nl',
  'bresil': 'br',
  'brésil': 'br',
  'brazil': 'br',
  'argentine': 'ar',
  'argentina': 'ar',
  'maroc': 'ma',
  'morocco': 'ma',
  'algerie': 'dz',
  'algérie': 'dz',
  'algeria': 'dz',
  'tunisie': 'tn',
  'tunisia': 'tn',
  'senegal': 'sn',
  'sénégal': 'sn',
  'cameroun': 'cm',
  'cameroon': 'cm',
  'suisse': 'ch',
  'switzerland': 'ch',
  'croatie': 'hr',
  'croatia': 'hr',
  'uruguay': 'uy',
  'colombie': 'co',
  'colombia': 'co',
  'usa': 'us',
  'états-unis': 'us',
  'etats-unis': 'us',
  'united states': 'us',
  'canada': 'ca',
  'suède': 'se',
  'suede': 'se',
  'sweden': 'se',
  'norvège': 'no',
  'norvege': 'no',
  'norway': 'no',
  'danemark': 'dk',
  'denmark': 'dk',
  'pologne': 'pl',
  'poland': 'pl',
  'turquie': 'tr',
  'turkey': 'tr',
  'ukraine': 'ua',
  'autriche': 'at',
  'austria': 'at',
  'mali': 'ml',
  'egypte': 'eg',
  'égypte': 'eg',
  'egypt': 'eg',
  'ghana': 'gh',
  'japon': 'jp',
  'japan': 'jp',
  'coree du sud': 'kr',
  'corée du sud': 'kr',
  'south korea': 'kr',
  'australie': 'au',
  'australia': 'au',
  'hongrie': 'hu',
  'hungary': 'hu',
  'finlande': 'fi',
  'finland': 'fi',
  'islande': 'is',
  'island': 'is',
  'irlande': 'ie',
  'ireland': 'ie',
  'pays de galles': 'gb-wls',
  'wales': 'gb-wls',
  'ecosse': 'gb-sct',
  'écosse': 'gb-sct',
  'scotland': 'gb-sct',
  'republique tcheque': 'cz',
  'république tchèque': 'cz',
  'czech republic': 'cz',
  'czechia': 'cz',
  'roumanie': 'ro',
  'romania': 'ro',
  'slovaquie': 'sk',
  'slovakia': 'sk',
  'slovenie': 'si',
  'slovénie': 'si',
  'slovenia': 'si',
  'grece': 'gr',
  'grèce': 'gr',
  'greece': 'gr',
  'serbie': 'rs',
  'serbia': 'rs',
  'bulgarie': 'bg',
  'bulgaria': 'bg',
  'israël': 'il',
  'israel': 'il',
  'chypre': 'cy',
  'cyprus': 'cy',
  'géorgie': 'ge',
  'georgie': 'ge',
  'georgia': 'ge',
  'russie': 'ru',
  'russia': 'ru',
};

// Map NBA team names to high-res ESPN CDN abbreviations
export const NBA_LOGOS_MAP: Record<string, string> = {
  'atlanta hawks': 'atl',
  'atlanta': 'atl',
  'hawks': 'atl',
  'boston celtics': 'bos',
  'boston': 'bos',
  'celtics': 'bos',
  'brooklyn nets': 'bkn',
  'brooklyn': 'bkn',
  'nets': 'bkn',
  'charlotte hornets': 'cha',
  'charlotte': 'cha',
  'hornets': 'cha',
  'chicago bulls': 'chi',
  'chicago': 'chi',
  'bulls': 'chi',
  'cleveland cavaliers': 'cle',
  'cleveland': 'cle',
  'cavaliers': 'cle',
  'cavs': 'cle',
  'dallas mavericks': 'dal',
  'dallas': 'dal',
  'mavericks': 'dal',
  'mavs': 'dal',
  'denver nuggets': 'den',
  'denver': 'den',
  'nuggets': 'den',
  'detroit pistons': 'det',
  'detroit': 'det',
  'pistons': 'det',
  'golden state warriors': 'gsw',
  'golden state': 'gsw',
  'warriors': 'gsw',
  'gsw': 'gsw',
  'houston rockets': 'hou',
  'houston': 'hou',
  'rockets': 'hou',
  'indiana pacers': 'ind',
  'indiana': 'ind',
  'pacers': 'ind',
  'la clippers': 'lac',
  'los angeles clippers': 'lac',
  'clippers': 'lac',
  'la lakers': 'lal',
  'los angeles lakers': 'lal',
  'lakers': 'lal',
  'lal': 'lal',
  'memphis grizzlies': 'mem',
  'memphis': 'mem',
  'grizzlies': 'mem',
  'miami heat': 'mia',
  'miami': 'mia',
  'heat': 'mia',
  'milwaukee bucks': 'mil',
  'milwaukee': 'mil',
  'bucks': 'mil',
  'minnesota timberwolves': 'min',
  'minnesota': 'min',
  'timberwolves': 'min',
  'new orleans pelicans': 'nop',
  'new orleans': 'nop',
  'pelicans': 'nop',
  'new york knicks': 'nyk',
  'new york': 'nyk',
  'knicks': 'nyk',
  'oklahoma city thunder': 'okc',
  'okc thunder': 'okc',
  'oklahoma city': 'okc',
  'thunder': 'okc',
  'okc': 'okc',
  'orlando magic': 'orl',
  'orlando': 'orl',
  'magic': 'orl',
  'philadelphia 76ers': 'phi',
  'philadelphia': 'phi',
  'sixers': 'phi',
  '76ers': 'phi',
  'phoenix suns': 'phx',
  'phoenix': 'phx',
  'suns': 'phx',
  'portland trail blazers': 'por',
  'portland': 'por',
  'trail blazers': 'por',
  'blazers': 'por',
  'sacramento kings': 'sac',
  'sacramento': 'sac',
  'kings': 'sac',
  'san antonio spurs': 'sas',
  'san antonio': 'sas',
  'spurs': 'sas',
  'toronto raptors': 'tor',
  'toronto': 'tor',
  'raptors': 'tor',
  'utah jazz': 'uta',
  'utah': 'uta',
  'jazz': 'uta',
  'washington wizards': 'was',
  'washington': 'was',
  'wizards': 'was'
};

export const EUROLEAGUE_LOGOS_MAP: Record<string, string> = {
  'real madrid': 'https://upload.wikimedia.org/wikipedia/en/f/f4/Real_Madrid_CF.svg',
  'madrid': 'https://upload.wikimedia.org/wikipedia/en/f/f4/Real_Madrid_CF.svg',
  'barcelona': 'https://upload.wikimedia.org/wikipedia/commons/e/ec/FCB__B%C3%A1squet_logo.png',
  'fc barcelona': 'https://upload.wikimedia.org/wikipedia/commons/e/ec/FCB__B%C3%A1squet_logo.png',
  'barca': 'https://upload.wikimedia.org/wikipedia/commons/e/ec/FCB__B%C3%A1squet_logo.png',
  'olympiacos': 'https://upload.wikimedia.org/wikipedia/en/2/2a/Olympiacos_BC_logo.svg',
  'panathinaikos': 'https://upload.wikimedia.org/wikipedia/en/c/c5/Panathinaikos_BC_logo.svg',
  'fenerbahce': 'https://upload.wikimedia.org/wikipedia/en/c/c0/Fenerbah%C3%A7e_Beko_logo.svg',
  'fenerbahçe': 'https://upload.wikimedia.org/wikipedia/en/c/c0/Fenerbah%C3%A7e_Beko_logo.svg',
  'maccabi': 'https://upload.wikimedia.org/wikipedia/en/5/52/Maccabi_Tel_Aviv_BC.svg',
  'maccabi tel aviv': 'https://upload.wikimedia.org/wikipedia/en/5/52/Maccabi_Tel_Aviv_BC.svg',
  'anadolu efes': 'https://upload.wikimedia.org/wikipedia/en/b/b3/Anadolu_Efes_SK_logo.svg',
  'monaco': 'https://upload.wikimedia.org/wikipedia/en/4/4b/AS_Monaco_Basket_logo.svg',
  'as monaco': 'https://upload.wikimedia.org/wikipedia/en/4/4b/AS_Monaco_Basket_logo.svg',
  'virtus bologna': 'https://upload.wikimedia.org/wikipedia/en/b/b1/Virtus_Bologna_logo.svg',
  'partizan': 'https://upload.wikimedia.org/wikipedia/en/f/fd/KK_Partizan_logo.svg',
  'partizan belgrade': 'https://upload.wikimedia.org/wikipedia/en/f/fd/KK_Partizan_logo.svg',
  'crvena zvezda': 'https://upload.wikimedia.org/wikipedia/en/1/16/KK_Crvena_zvezda_logo.svg',
  'red star': 'https://upload.wikimedia.org/wikipedia/en/1/16/KK_Crvena_zvezda_logo.svg',
  'etoile rouge': 'https://upload.wikimedia.org/wikipedia/en/1/16/KK_Crvena_zvezda_logo.svg',
  'olimpia milano': 'https://upload.wikimedia.org/wikipedia/en/a/a2/Olimpia_Milano_logo.svg',
  'milano': 'https://upload.wikimedia.org/wikipedia/en/a/a2/Olimpia_Milano_logo.svg',
  'baskonia': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Saski_Baskonia_logo.png',
  'saski baskonia': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Saski_Baskonia_logo.png',
  'bayern munich': 'https://upload.wikimedia.org/wikipedia/commons/1/1b/FC_Bayern_M%C3%BCnchen_Basketball_logo.svg',
  'bayern': 'https://upload.wikimedia.org/wikipedia/commons/1/1b/FC_Bayern_M%C3%BCnchen_Basketball_logo.svg',
  'asvel': 'https://upload.wikimedia.org/wikipedia/en/a/a3/LDLC_ASVEL_logo.svg',
  'alba berlin': 'https://upload.wikimedia.org/wikipedia/en/9/90/Alba_Berlin_logo.svg',
  'paris': 'https://upload.wikimedia.org/wikipedia/en/1/17/Paris_Basketball_logo.svg',
  'paris basketball': 'https://upload.wikimedia.org/wikipedia/en/1/17/Paris_Basketball_logo.svg',
  'zalgiris': 'https://upload.wikimedia.org/wikipedia/en/9/94/BC_Zalgiris_logo.svg',
  'zalgiris kaunas': 'https://upload.wikimedia.org/wikipedia/en/9/94/BC_Zalgiris_logo.svg',
  'valencia': 'https://upload.wikimedia.org/wikipedia/en/f/f6/Valencia_Basket_logo.svg',
  'unicaja': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Logo_Unicaja_Baloncesto.png',
  'unicaja malaga': 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Logo_Unicaja_Baloncesto.png',
  'joventut': 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Logo_Club_Joventut_Badalona.png',
  'joventut badalona': 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Logo_Club_Joventut_Badalona.png',
  'badalona': 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Logo_Club_Joventut_Badalona.png',
  'gran canaria': 'https://upload.wikimedia.org/wikipedia/commons/6/6f/Logo_Gran_Canaria_Baloncesto.png',
  'ucam murcia': 'https://upload.wikimedia.org/wikipedia/commons/5/52/Logo_UCAM_Murcia_Club_de_Baloncesto.png',
  'murcia': 'https://upload.wikimedia.org/wikipedia/commons/5/52/Logo_UCAM_Murcia_Club_de_Baloncesto.png',
  'lenovo tenerife': 'https://upload.wikimedia.org/wikipedia/commons/2/23/Logo_CB_Canarias.png',
  'cb canarias': 'https://upload.wikimedia.org/wikipedia/commons/2/23/Logo_CB_Canarias.png',
  'tenerife': 'https://upload.wikimedia.org/wikipedia/commons/2/23/Logo_CB_Canarias.png',
  'baxi manresa': 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Logo_B%C3%A1squet_Manresa.png',
  'manresa': 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Logo_B%C3%A1squet_Manresa.png',
  'casademont zaragoza': 'https://upload.wikimedia.org/wikipedia/commons/b/b3/Logo_Basket_Zaragoza_2002.png',
  'zaragoza': 'https://upload.wikimedia.org/wikipedia/commons/b/b3/Logo_Basket_Zaragoza_2002.png',
  'bilbao basket': 'https://upload.wikimedia.org/wikipedia/commons/2/26/Logo_Bilbao_Basket.png',
  'bilbao': 'https://upload.wikimedia.org/wikipedia/commons/2/26/Logo_Bilbao_Basket.png',
};

export const ESPN_SOCCER_TEAMS_MAP: Record<string, string> = {
  // England
  'arsenal': '359',
  'man united': '360',
  'manchester united': '360',
  'man utd': '360',
  'aston villa': '362',
  'astonvilla': '362',
  'aston': '362',
  'chelsea': '363',
  'liverpool': '364',
  'liverpol': '364',
  'man city': '382',
  'manchester city': '382',
  'mancity': '382',
  'manchestr ciy': '382', // user's typo match
  'tottenham': '367',
  'tottenham hotspur': '367',
  'spurs': '367',
  'west ham': '379',
  'newcastle': '361',
  'newcastle united': '361',
  'everton': '328',
  'leicester': '371',
  'leicester city': '371',
  'crystal palace': '330',
  'southampton': '343',
  'fulham': '340',
  'wolves': '331',
  'wolverhampton': '331',
  'wolverhampton wanderers': '331',
  'brighton': '335',
  'nottingham forest': '347',
  'nottingham': '347',
  'brentford': '380',
  'bournemouth': '333',
  'ipswich': '370',
  'ipswich town': '370',

  // Spain
  'real madrid': '86',
  'barcelona': '83',
  'fc barcelona': '83',
  'barca': '83',
  'barça': '83',
  'atletico': '1068',
  'atletico madrid': '1068',
  'atletico de madrid': '1068',
  'atl. madrid': '1068',
  'atl madrid': '1068',
  'atlético': '1068',
  'atlético madrid': '1068',
  'sevilla': '243',
  'real sociedad': '89',
  'athletic bilbao': '93',
  'athletic club': '93',
  'villarreal': '102',
  'villarreal cf': '102',
  'villareal': '102',
  'valencia': '95',
  'betis': '244',
  'real betis': '244',
  'girona': '9133',

  // Italy
  'roma': '104',
  'as roma': '104',
  'milan': '103',
  'ac milan': '103',
  'inter': '110',
  'inter milan': '110',
  'internazionale': '110',
  'juventus': '111',
  'juve': '111',
  'napoli': '114',
  'atalanta': '2686',
  'lazio': '112',
  'fiorentina': '101',
  'bologna': '98',
  'torino': '115',

  // France
  'psg': '167',
  'paris': '167',
  'paris sg': '167',
  'paris saint germain': '167',
  'marseille': '176',
  'om': '176',
  'lyon': '166',
  'ol': '166',
  'monaco': '174',
  'as monaco': '174',
  'lille': '165',
  'rennes': '170',
  'nice': '168',
  'lens': '164',
  'nantes': '167',

  // Germany
  'bayern': '132',
  'bayern munich': '132',
  'bayern munchen': '132',
  'dortmund': '124',
  'borussia dortmund': '124',
  'leverkusen': '131',
  'bayer leverkusen': '131',
  'leipzig': '11420',
  'rb leipzig': '11420',
  'frankfurt': '125',
  'stuttgart': '134',

  // Portugal
  'porto': '437',
  'fc porto': '437',
  'benfica': '436',
  'sporting': '442',
  'sporting cp': '442',
  'sporting lisbon': '442',

  // Netherlands
  'ajax': '139',
  'feyenoord': '143',
  'psv': '148',
  'psv eindhoven': '148',

  // Autres
  'celtic': '251',
  'rangers': '254',
  'bruges': '2016',
  'club brugge': '2016',
  'galatasaray': '128',
  'fenerbahce': '127',
  'besiktas': '126'
};

/**
 * Normalizes input name and returns CDN URL if found, else null.
 */
export function getTeamLogoUrl(teamName: string): string | null {
  if (!teamName) return null;

  // Try custom user-registered team logos first!
  const customTeams = getCustomTeams();
  const cleanFull = teamName.trim().toLowerCase();

  const clean = teamName.trim().toLowerCase()
    .replace(/^fc\s+/, '')
    .replace(/\s+fc$/, '')
    .replace(/^cf\s+/, '')
    .replace(/\s+cf$/, '')
    .replace(/^as\s+/, '')
    .replace(/^rc\s+/, '')
    .replace(/[🇫🇷🇨🇮🇧🇪🇩🇪🇪🇸🇮🇹🇬🇧🇵🇹🇳🇱🇧🇷🇦🇷🇲🇦🇩🇿🇹🇳🇸🇳🇨🇲🇨🇭🇭🇷🇺🇾🇨🇴🇺🇸🇨🇦🇸🇪🇳🇴🇩🇰🇵🇱🇹🇷🇺🇦🇦🇹🇲🇱🇪🇬🇬🇭🇯🇵🇰🇷🇦🇺🏀🏆🏆]/gu, '') // strip flags/emojis in lookup keys
    .replace(/\s+/g, ' ')
    .trim();

  const normalized = clean
    .replace(/\b(?:fc|cf|sc|rc|as|ac|afc|ssc|rb|vfb|ogc|bsc|cd|ud|sk)\b/gi, '')
    .replace(/\./g, ' ')
    .replace(/\batl\b|\batlético\b/gi, 'atletico')
    .replace(/\bst\b/gi, 'saint')
    .replace(/\bman\s+utd\b|\bman\s+united\b/gi, 'manchester united')
    .replace(/\bman\s+city\b/gi, 'manchester city')
    .replace(/\bbarca\b|\bbarça\b/gi, 'barcelona')
    .replace(/\s+/g, ' ')
    .trim();

  const candidates = Array.from(new Set([cleanFull, clean, normalized])).filter(Boolean);

  // Exact lookups across candidates
  for (const cand of candidates) {
    if (customTeams[cand]) return customTeams[cand];
    if (ESPN_SOCCER_TEAMS_MAP[cand]) return `https://a.espncdn.com/i/teamlogos/soccer/500/${ESPN_SOCCER_TEAMS_MAP[cand]}.png`;
    if (NBA_LOGOS_MAP[cand]) return `https://a.espncdn.com/i/teamlogos/nba/500/${NBA_LOGOS_MAP[cand]}.png`;
    if (EUROLEAGUE_LOGOS_MAP[cand]) return EUROLEAGUE_LOGOS_MAP[cand];
    if (TEAM_LOGOS_MAP[cand]) {
      const match = TEAM_LOGOS_MAP[cand];
      const encodedLeague = encodeURIComponent(match.leagueFolder);
      const encodedFile = encodeURIComponent(match.filename);
      return `https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/${encodedLeague}/${encodedFile}.png`;
    }
    if (COUNTRY_FLAGS_MAP[cand]) return `https://flagcdn.com/w80/${COUNTRY_FLAGS_MAP[cand]}.png`;
  }

  // Partial lookups across candidates
  const customKeys = Object.keys(customTeams);
  for (const cand of candidates) {
    const foundCustom = customKeys.find(k => k === cand || cand.includes(k) || k.includes(cand));
    if (foundCustom) return customTeams[foundCustom];
  }

  const espnKeys = Object.keys(ESPN_SOCCER_TEAMS_MAP);
  for (const cand of candidates) {
    const foundEspn = espnKeys.find(k => k === cand || cand.includes(k) || k.includes(cand));
    if (foundEspn) return `https://a.espncdn.com/i/teamlogos/soccer/500/${ESPN_SOCCER_TEAMS_MAP[foundEspn]}.png`;
  }

  const nbaKeys = Object.keys(NBA_LOGOS_MAP);
  for (const cand of candidates) {
    const foundNba = nbaKeys.find(k => k === cand || cand.includes(k) || k.includes(cand));
    if (foundNba) return `https://a.espncdn.com/i/teamlogos/nba/500/${NBA_LOGOS_MAP[foundNba]}.png`;
  }

  const euroKeys = Object.keys(EUROLEAGUE_LOGOS_MAP);
  for (const cand of candidates) {
    const foundEuro = euroKeys.find(k => k === cand || cand.includes(k) || k.includes(cand));
    if (foundEuro) return EUROLEAGUE_LOGOS_MAP[foundEuro];
  }

  const teamKeys = Object.keys(TEAM_LOGOS_MAP);
  for (const cand of candidates) {
    const foundTeam = teamKeys.find(k => k === cand || cand.includes(k) || k.includes(cand));
    if (foundTeam) {
      const match = TEAM_LOGOS_MAP[foundTeam];
      const encodedLeague = encodeURIComponent(match.leagueFolder);
      const encodedFile = encodeURIComponent(match.filename);
      return `https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/${encodedLeague}/${encodedFile}.png`;
    }
  }

  return null;
}

// Map common league names / variations to beautiful SVG/PNG icons from Wikimedia or official sources
export const LEAGUE_LOGOS_MAP: Record<string, string> = {
  'nba': 'https://upload.wikimedia.org/wikipedia/en/0/03/National_Basketball_Association_logo.svg',
  'national basketball association': 'https://upload.wikimedia.org/wikipedia/en/0/03/National_Association_logo.svg',

  'euroleague': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Euroleague_Basketball_logo.svg',
  'euroleague basketball': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Euroleague_Basketball_logo.svg',
  'euro league': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Euroleague_Basketball_logo.svg',
  'euroleague basket': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Euroleague_Basketball_logo.svg',

  'france': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue 1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'l1': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue 1 france': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'championnat de france': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue 1 mcdonalds': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue 1 mc donald': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  'ligue 1 uber eats': 'https://a.espncdn.com/i/leaguelogos/soccer/500/9.png',
  
  'ligue 2': 'https://upload.wikimedia.org/wikipedia/commons/f/f4/Ligue2_BKT_logo_2020.svg',
  'ligue2': 'https://upload.wikimedia.org/wikipedia/commons/f/f4/Ligue2_BKT_logo_2020.svg',
  'l2': 'https://upload.wikimedia.org/wikipedia/commons/f/f4/Ligue2_BKT_logo_2020.svg',

  'angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'anglettere': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'foot angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'foot anglettere': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'foot anglais': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'football angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'football anglettere': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'premier league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'premierleague': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'premier ligue': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'premierligue': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'pl': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'epl': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championnat d angleterre': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championnat d anglettere': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championa d angleterre': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championa d anglettere': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championa d anglettere premier league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'championnat d angleterre premier league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'premier league angleterre': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',
  'ligue anglaise': 'https://a.espncdn.com/i/leaguelogos/soccer/500/23.png',

  'championship': 'https://upload.wikimedia.org/wikipedia/en/1/15/EFL_Championship.svg',

  'la liga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
  'laliga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',
  'liga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/15.png',

  'serie a': 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
  'seriea': 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',
  'calcio': 'https://a.espncdn.com/i/leaguelogos/soccer/500/12.png',

  'bundesliga': 'https://a.espncdn.com/i/leaguelogos/soccer/500/10.png',

  'liga portugal': 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Liga_Portugal_logo.svg',
  'primeira liga': 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Liga_Portugal_logo.svg',

  'eredivisie': 'https://upload.wikimedia.org/wikipedia/commons/0/0f/Eredivisie_nieuw_logo.svg',

  'champions league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'ldc': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'cl': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',
  'uefa champions league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2.png',

  'europa league': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png',
  'uel': 'https://a.espncdn.com/i/leaguelogos/soccer/500/2310.png',

  'conference league': 'https://upload.wikimedia.org/wikipedia/commons/d/df/UEFA_Europa_Conference_League_logo.svg',
  'uecl': 'https://upload.wikimedia.org/wikipedia/commons/d/df/UEFA_Europa_Conference_League_logo.svg',

  'copa america': 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Copa_Am%C3%A9rica_2024_logo.svg',
  'copa américa': 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Copa_Am%C3%A9rica_2024_logo.svg',

  'atp': 'https://upload.wikimedia.org/wikipedia/en/e/eb/ATP_Tour_logo.svg',
  'wta': 'https://upload.wikimedia.org/wikipedia/en/1/14/WTA_Tour_2020_Logo.svg',
  'wimbledon': 'https://upload.wikimedia.org/wikipedia/en/b/b9/Wimbledon_Logo.svg',
  'roland garros': 'https://upload.wikimedia.org/wikipedia/commons/2/23/Roland_Garros_Logo.svg',
  'us open': 'https://upload.wikimedia.org/wikipedia/commons/e/ee/US_Open_logo.png',
  'australian open': 'https://upload.wikimedia.org/wikipedia/commons/1/1b/Australian_Open_Logo.svg',

  'world cup': 'https://upload.wikimedia.org/wikipedia/commons/d/df/FIFA_World_Cup_logo.svg',
  'coupe du monde': 'https://upload.wikimedia.org/wikipedia/commons/d/df/FIFA_World_Cup_logo.svg',

  'euro': 'https://upload.wikimedia.org/wikipedia/en/9/96/UEFA_Euro_2024_Logo.svg',
  'euro 24': 'https://upload.wikimedia.org/wikipedia/en/9/96/UEFA_Euro_2024_Logo.svg',
  'euro 2024': 'https://upload.wikimedia.org/wikipedia/en/9/96/UEFA_Euro_2024_Logo.svg',

  'mls': 'https://upload.wikimedia.org/wikipedia/commons/1/1a/MLS_crest_logo_RGB_gradient.svg',
  'major league soccer': 'https://upload.wikimedia.org/wikipedia/commons/1/1a/MLS_crest_logo_RGB_gradient.svg',

  'saudi pro league': 'https://upload.wikimedia.org/wikipedia/commons/4/46/Saudi_Pro_League_logo.png',
  'spl': 'https://upload.wikimedia.org/wikipedia/commons/4/46/Saudi_Pro_League_logo.png',

  'liga acb': 'https://upload.wikimedia.org/wikipedia/en/0/07/ACB_logo_2020.svg',
  'ligaendesa': 'https://upload.wikimedia.org/wikipedia/en/0/07/ACB_logo_2020.svg',
  'acb': 'https://upload.wikimedia.org/wikipedia/en/0/07/ACB_logo_2020.svg',
  'liga endesa': 'https://upload.wikimedia.org/wikipedia/en/0/07/ACB_logo_2020.svg',

  'bsl': 'https://upload.wikimedia.org/wikipedia/en/9/9e/Basketbol_S%C3%BCper_Ligi_logo.svg',
  'basketbol super ligi': 'https://upload.wikimedia.org/wikipedia/en/9/9e/Basketbol_S%C3%BCper_Ligi_logo.svg',
  'basketbol süper ligi': 'https://upload.wikimedia.org/wikipedia/en/9/9e/Basketbol_S%C3%BCper_Ligi_logo.svg',
  'ligue turque': 'https://upload.wikimedia.org/wikipedia/en/9/9e/Basketbol_S%C3%BCper_Ligi_logo.svg',

  'süper lig': 'https://upload.wikimedia.org/wikipedia/commons/e/e8/S%C3%BCper_Lig_logo.png',
  'super lig': 'https://upload.wikimedia.org/wikipedia/commons/e/e8/S%C3%BCper_Lig_logo.png',
};

export type CustomSportType = 'foot' | 'basket' | 'tennis' | 'sport_us' | 'autre';

export interface CustomTeamEntry {
  id: string;
  name: string;
  logoUrl: string;
}

export interface CustomChampionshipEntry {
  id: string;
  name: string;
  sport: CustomSportType;
  logoUrl: string;
  teams: CustomTeamEntry[];
}

export function normalizeDirectLogoUrl(url: string | undefined): string {
  if (!url) return '';
  let clean = url.trim();
  if (!clean) return '';
  if (clean.includes('dropbox.com')) {
    if (clean.includes('dl=0')) {
      clean = clean.replace('dl=0', 'raw=1');
    } else if (clean.includes('dl=1')) {
      clean = clean.replace('dl=1', 'raw=1');
    } else if (!clean.includes('raw=1')) {
      clean = clean + (clean.includes('?') ? '&raw=1' : '?raw=1');
    }
  }
  return clean;
}

function toCleanLogoKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toCleanTeamKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^fc\s+/, '')
    .replace(/\s+fc$/, '')
    .replace(/^as\s+/, '')
    .replace(/^rc\s+/, '')
    .trim();
}

const CUSTOM_CATALOG_KEY = 'betofday_custom_catalog';
export const LOGOS_BUCKET = 'logos';
export const LOGO_CATALOG_TABLE = 'logo_catalog';
export const LOGO_CATALOG_ROW_ID = 'main';
export const LOGOS_UPDATED_EVENT = 'betofday:logos-updated';

export const SUPABASE_LOGOS_SETUP_SQL = `-- 1) Créer le dossier public "logos" dans Supabase Storage
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do update set public = true;

-- 2) Autoriser la lecture publique et restreindre l'envoi/suppression à l'admin uniquement
drop policy if exists "Public read logos" on storage.objects;
create policy "Public read logos"
on storage.objects for select
using (bucket_id = 'logos');

drop policy if exists "Admin upload logos" on storage.objects;
create policy "Admin upload logos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'logos' and public.is_admin());

drop policy if exists "Admin update logos" on storage.objects;
create policy "Admin update logos"
on storage.objects for update
to authenticated
using (bucket_id = 'logos' and public.is_admin())
with check (bucket_id = 'logos' and public.is_admin());

drop policy if exists "Admin delete logos" on storage.objects;
create policy "Admin delete logos"
on storage.objects for delete
to authenticated
using (bucket_id = 'logos' and public.is_admin());

-- 3) Créer la table partagée du catalogue des championnats & équipes
create table if not exists public.logo_catalog (
  id text primary key,
  catalog jsonb not null default '[]'::jsonb,
  standalone_teams jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.logo_catalog enable row level security;

drop policy if exists "Public read logo_catalog" on public.logo_catalog;
create policy "Public read logo_catalog"
on public.logo_catalog for select
using (true);

drop policy if exists "Admin write logo_catalog" on public.logo_catalog;
create policy "Admin write logo_catalog"
on public.logo_catalog for all
to authenticated
using (public.is_admin())
with check (public.is_admin());`;

function dispatchLogosUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LOGOS_UPDATED_EVENT));
  }
}

export function extractTeamNameFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.(svg|png|webp|jpe?g|gif|avif)$/i, '');
  return withoutExt
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'logo';
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(blob);
  });
}

async function optimizeLogoBlob(file: File, maxDim = 256): Promise<{ blob: Blob; ext: string; contentType: string }> {
  const isSvg = file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml';
  if (isSvg) {
    return {
      blob: file,
      ext: 'svg',
      contentType: 'image/svg+xml',
    };
  }

  const rawExt = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const defaultType = file.type || (rawExt === 'webp' ? 'image/webp' : rawExt === 'jpg' || rawExt === 'jpeg' ? 'image/jpeg' : 'image/png');

  if (typeof document === 'undefined') {
    return { blob: file, ext: rawExt, contentType: defaultType };
  }

  try {
    const dataUrl = await readBlobAsDataUrl(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load error'));
      el.src = dataUrl;
    });

    const largestSide = Math.max(img.width || 0, img.height || 0);
    if (largestSide <= maxDim && file.size <= 90 * 1024) {
      return { blob: file, ext: rawExt, contentType: defaultType };
    }

    const scale = largestSide > maxDim ? maxDim / largestSide : 1;
    const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
    const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, ext: rawExt, contentType: defaultType };

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (outBlob && outBlob.size > 0 && outBlob.size < file.size) {
      return { blob: outBlob, ext: 'png', contentType: 'image/png' };
    }
    return { blob: file, ext: rawExt, contentType: defaultType };
  } catch {
    return { blob: file, ext: rawExt, contentType: defaultType };
  }
}

export async function uploadLogoAssetToSupabase(
  file: File,
  folder: 'championships' | 'teams',
  nameHint: string
): Promise<{ url: string; storedIn: 'supabase' | 'local'; errorMessage?: string }> {
  const { blob, ext, contentType } = await optimizeLogoBlob(file, 256);

  if (isSupabaseConfigured()) {
    try {
      const safeName = sanitizeSlug(nameHint || extractTeamNameFromFilename(file.name));
      const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const objectPath = `${folder}/${safeName}-${uniqueSuffix}.${ext}`;

      const { error } = await supabase.storage.from(LOGOS_BUCKET).upload(objectPath, blob, {
        cacheControl: '31536000',
        contentType,
        upsert: false,
      });

      if (!error) {
        const { data } = supabase.storage.from(LOGOS_BUCKET).getPublicUrl(objectPath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, storedIn: 'supabase' };
        }
      }

      const fallbackUrl = await readBlobAsDataUrl(blob);
      return {
        url: fallbackUrl,
        storedIn: 'local',
        errorMessage: error?.message || 'Bucket Supabase Storage « logos » inaccessible.',
      };
    } catch (err: any) {
      const fallbackUrl = await readBlobAsDataUrl(blob);
      return {
        url: fallbackUrl,
        storedIn: 'local',
        errorMessage: err?.message || 'Erreur lors de l’envoi sur Supabase Storage.',
      };
    }
  }

  const fallbackUrl = await readBlobAsDataUrl(blob);
  return {
    url: fallbackUrl,
    storedIn: 'local',
    errorMessage: 'Clé VITE_SUPABASE_ANON_KEY absente dans cet aperçu — sauvegardé localement.',
  };
}

export async function deleteLogoAssetIfSupabase(url?: string): Promise<void> {
  if (!url || !isSupabaseConfigured()) return;
  try {
    const marker = `/storage/v1/object/public/${LOGOS_BUCKET}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) return;
    const objectPath = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
    if (objectPath) {
      await supabase.storage.from(LOGOS_BUCKET).remove([objectPath]);
    }
  } catch {
    // Ignore cleanup failures silently
  }
}

/**
 * Normalizes input competition/league name and returns a beautiful logo URL if matched.
 */
export function getCustomLeagues(): Record<string, string> {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('betofday_custom_leagues') : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCustomLeague(leagueName: string, logoUrl: string) {
  try {
    const leagues = getCustomLeagues();
    const clean = toCleanLogoKey(leagueName);
    if (!clean) return;
    const normalizedUrl = normalizeDirectLogoUrl(logoUrl);
    leagues[clean] = normalizedUrl;
    leagues[leagueName.trim()] = normalizedUrl; // store original key too
    localStorage.setItem('betofday_custom_leagues', JSON.stringify(leagues));
  } catch (e) {
    console.error(e);
  }
}

export function deleteCustomLeague(leagueName: string) {
  try {
    const leagues = getCustomLeagues();
    const cleanInput = toCleanLogoKey(leagueName);
    const inputLower = leagueName.trim().toLowerCase();

    Object.keys(leagues).forEach(k => {
      const kClean = toCleanLogoKey(k);
      const kLower = k.trim().toLowerCase();
      if (kClean === cleanInput || kLower === inputLower || kClean === inputLower || kLower === cleanInput) {
        delete leagues[k];
      }
    });

    localStorage.setItem('betofday_custom_leagues', JSON.stringify(leagues));
  } catch (e) {
    console.error(e);
  }
}

// Grouped synonym names to ensure custom overrides resolve consistently regardless of typed alias
const SYNONYM_GROUPS: string[][] = [
  ['nba', 'national basketball association', 'national association', 'basketball j1', 'j1 basketball'],
  ['euroleague', 'euroleague basketball', 'euro league', 'euroleague basket'],
  ['france', 'ligue 1', 'ligue1', 'l1', 'ligue 1 france', 'championnat de france', 'ligue 1 mcdonalds', 'ligue 1 mc donald', 'ligue 1 uber eats', 'ligue 1 feance'],
  ['ligue 2', 'ligue2', 'l2'],
  [
    'angleterre', 'anglettere', 'foot angleterre', 'foot anglettere', 'foot anglais', 'football angleterre', 'football anglettere',
    'premier league', 'premierleague', 'premier ligue', 'premierligue', 'pl', 'epl', 'championnat d angleterre', 'championnat d anglettere',
    'championa d angleterre', 'championa d anglettere', 'championa d anglettere premier league',
    'championnat d angleterre premier league', 'premier league angleterre', 'premier ligue angleterre', 'ligue anglaise',
    'angleterre premier league', 'anglettere premier league', 'premier league d angleterre',
    'championnat d angleterre premier league', 'championnat d angleterre premier ligue'
  ],
  ['championship', 'efl championship'],
  ['la liga', 'laliga', 'liga', 'spain', 'espagne'],
  ['serie a', 'seriea', 'calcio', 'italy', 'italie', 'seria a', 'seriaa'],
  ['bundesliga', 'germany', 'allemagne', 'bundes'],
  ['liga portugal', 'primeira liga'],
  ['eredivisie', 'holland', 'pays bas', 'pays-bas'],
  ['champions league', 'ldc', 'cl', 'uefa champions league'],
  ['europa league', 'uel', 'uefa europa league'],
  ['conference league', 'uecl', 'uefa conference league'],
  ['copa america', 'copa américa', 'copa'],
  ['world cup', 'coupe du monde', 'fifa world cup'],
  ['euro', 'euro 24', 'euro 2024', 'uefa euro'],
  ['mls', 'major league soccer'],
  ['saudi pro league', 'spl'],
  ['liga acb', 'ligaendesa', 'acb', 'liga endesa'],
  ['bsl', 'basketbol super ligi', 'basketbol süper ligi', 'ligue turque'],
  ['süper lig', 'super lig']
];

export function getLeagueLogoUrl(leagueName: string): string | null {
  if (!leagueName) return null;
  const clean = toCleanLogoKey(leagueName);

  // 0. Fetch custom leagues
  const customLeagues = getCustomLeagues();

  // Try direct hit on custom leagues
  if (customLeagues[clean]) {
    return normalizeDirectLogoUrl(customLeagues[clean]);
  }

  // Try standard lowercase key matching
  const customKeys = Object.keys(customLeagues);
  const foundCustomKey = customKeys.find(k => k.trim().toLowerCase() === clean);
  if (foundCustomKey) {
    return normalizeDirectLogoUrl(customLeagues[foundCustomKey]);
  }

  // Find synonym group for 'clean'
  const assocGroup = SYNONYM_GROUPS.find(group =>
    group.some(syn => toCleanLogoKey(syn) === clean)
  );

  if (assocGroup) {
    for (const syn of assocGroup) {
      const synClean = toCleanLogoKey(syn);
      if (customLeagues[synClean]) {
        return normalizeDirectLogoUrl(customLeagues[synClean]);
      }
      const foundSynKey = customKeys.find(
        k => k.trim().toLowerCase() === synClean || k.toLowerCase() === syn.toLowerCase()
      );
      if (foundSynKey) {
        return normalizeDirectLogoUrl(customLeagues[foundSynKey]);
      }
    }
  }

  // If no custom synonyms are found, check the default map (LEAGUE_LOGOS_MAP)
  if (LEAGUE_LOGOS_MAP[clean]) {
    return LEAGUE_LOGOS_MAP[clean];
  }

  if (assocGroup) {
    for (const syn of assocGroup) {
      const synClean = toCleanLogoKey(syn);
      if (LEAGUE_LOGOS_MAP[synClean]) {
        return LEAGUE_LOGOS_MAP[synClean];
      }
    }
  }

  const keys = Object.keys(LEAGUE_LOGOS_MAP);
  const foundKey = keys.find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundKey) {
    return LEAGUE_LOGOS_MAP[foundKey];
  }

  // Ultimate dynamic fallback to luukhopman/football-logos master CDN
  if (clean.includes('ligue 1') || clean.includes('ligue1') || clean === 'france' || clean === 'l1' || clean.includes('feance')) {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/France%20-%20Ligue%201/logo.png';
  }
  if (clean.includes('ligue 2') || clean.includes('ligue2') || clean === 'l2') {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/France%20-%20Ligue%202/logo.png';
  }
  if (clean.includes('premier league') || clean.includes('premierleague') || clean.includes('premier ligue') || clean.includes('premierligue') || clean === 'england' || clean === 'pl' || clean === 'epl' || clean.includes('angleterre') || clean.includes('anglettere')) {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/England%20-%20Premier%20League/logo.png';
  }
  if (clean.includes('laliga') || clean.includes('la liga') || clean === 'spain' || clean === 'espagne' || clean === 'liga') {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/Spain%20-%20LaLiga/logo.png';
  }
  if (clean.includes('serie a') || clean.includes('seriea') || clean.includes('seria a') || clean.includes('seriaa') || clean === 'italy' || clean === 'italie' || clean === 'calcio') {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/Italy%20-%20Serie%20A/logo.png';
  }
  if (clean.includes('bundesliga') || clean === 'germany' || clean === 'allemagne') {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/Germany%20-%20Bundesliga/logo.png';
  }
  if (clean.includes('eredivisie') || clean === 'holland' || clean === 'pays bas' || clean === 'pays-bas') {
    return 'https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/Netherlands%20-%20Eredivisie/logo.png';
  }

  return null;
}

export function getCustomTeams(): Record<string, string> {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('betofday_custom_teams') : null;
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCustomTeam(teamName: string, logoUrl: string) {
  try {
    const teams = getCustomTeams();
    const clean = toCleanTeamKey(teamName);
    if (!clean) return;
    const normalizedUrl = normalizeDirectLogoUrl(logoUrl);
    teams[clean] = normalizedUrl;
    teams[teamName.trim().toLowerCase()] = normalizedUrl;
    localStorage.setItem('betofday_custom_teams', JSON.stringify(teams));
    dispatchLogosUpdated();
    void syncLogosToSupabase(undefined, teams);
  } catch (e) {
    console.error(e);
  }
}

export function deleteCustomTeam(teamName: string) {
  try {
    const teams = getCustomTeams();
    const cleanInput = toCleanTeamKey(teamName);
    const inputLower = teamName.trim().toLowerCase();
    const urlsToClean = new Set<string>();
    Object.keys(teams).forEach(k => {
      if (toCleanTeamKey(k) === cleanInput || k.trim().toLowerCase() === inputLower) {
        if (teams[k]) urlsToClean.add(teams[k]);
        delete teams[k];
      }
    });
    localStorage.setItem('betofday_custom_teams', JSON.stringify(teams));
    urlsToClean.forEach((u) => {
      void deleteLogoAssetIfSupabase(u);
    });
    dispatchLogosUpdated();
    void syncLogosToSupabase(undefined, teams);
  } catch (e) {
    console.error(e);
  }
}

function inferSportFromLeagueName(name: string): CustomSportType {
  const lower = name.toLowerCase();
  if (lower.includes('nba') || lower.includes('basket') || lower.includes('euroleague') || lower.includes('acb') || lower.includes('pro a')) {
    return 'basket';
  }
  if (lower.includes('tennis') || lower.includes('atp') || lower.includes('wta') || lower.includes('roland') || lower.includes('wimbledon') || lower.includes('open')) {
    return 'tennis';
  }
  if (lower.includes('nfl') || lower.includes('nhl') || lower.includes('mlb') || lower.includes('ufc') || lower.includes('mma')) {
    return 'sport_us';
  }
  return 'foot';
}

function saveCatalogRaw(catalog: CustomChampionshipEntry[]) {
  try {
    localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(catalog));
  } catch (e) {
    console.error(e);
  }
}

function rebuildLegacyLogoMapsFromCatalog(
  catalog: CustomChampionshipEntry[],
  preserveStandalone?: Record<string, string>
) {
  try {
    const nextLeagues: Record<string, string> = {};
    const existingTeams = preserveStandalone || getCustomTeams();

    // Keep only teams that are NOT inside any catalog championship (standalone quick-added teams)
    const catalogTeamKeys = new Set<string>();
    catalog.forEach((champ) => {
      champ.teams.forEach((t) => {
        const ck = toCleanTeamKey(t.name);
        if (ck) catalogTeamKeys.add(ck);
        catalogTeamKeys.add(t.name.trim().toLowerCase());
      });
    });

    const nextTeams: Record<string, string> = {};
    Object.entries(existingTeams).forEach(([k, url]) => {
      const ck = toCleanTeamKey(k);
      const kl = k.trim().toLowerCase();
      if (!catalogTeamKeys.has(ck) && !catalogTeamKeys.has(kl) && typeof url === 'string' && url) {
        nextTeams[k] = normalizeDirectLogoUrl(url);
      }
    });

    catalog.forEach((champ) => {
      const cleanChamp = toCleanLogoKey(champ.name);
      const normChampUrl = normalizeDirectLogoUrl(champ.logoUrl);
      if (cleanChamp && normChampUrl) {
        nextLeagues[cleanChamp] = normChampUrl;
        nextLeagues[champ.name.trim()] = normChampUrl;
      }
      champ.teams.forEach((t) => {
        const cleanTeam = toCleanTeamKey(t.name);
        const normTeamUrl = normalizeDirectLogoUrl(t.logoUrl);
        if (cleanTeam && normTeamUrl) {
          nextTeams[cleanTeam] = normTeamUrl;
          nextTeams[t.name.trim().toLowerCase()] = normTeamUrl;
        }
      });
    });

    localStorage.setItem('betofday_custom_leagues', JSON.stringify(nextLeagues));
    localStorage.setItem('betofday_custom_teams', JSON.stringify(nextTeams));
  } catch (e) {
    console.error(e);
  }
}

function dataUrlToFile(dataUrl: string, baseName: string): File | null {
  try {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    const mime = match[1] || 'image/png';
    const bstr = atob(match[2]);
    const bytes = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) {
      bytes[i] = bstr.charCodeAt(i);
    }
    const ext = mime.includes('svg')
      ? 'svg'
      : mime.includes('webp')
      ? 'webp'
      : mime.includes('jpeg') || mime.includes('jpg')
      ? 'jpg'
      : 'png';
    return new File([bytes], `${sanitizeSlug(baseName)}.${ext}`, { type: mime });
  } catch {
    return null;
  }
}

export async function migrateLocalLogosToSupabaseStorage(): Promise<{
  migratedCount: number;
  remainingLocalCount: number;
  catalog: CustomChampionshipEntry[];
  lastError?: string;
}> {
  const catalog = getCustomCatalog();
  if (!isSupabaseConfigured()) {
    return {
      migratedCount: 0,
      remainingLocalCount: 0,
      catalog,
      lastError: 'Clé VITE_SUPABASE_ANON_KEY non configurée.',
    };
  }

  let migratedCount = 0;
  let remainingLocalCount = 0;
  let lastError: string | undefined;

  for (const champ of catalog) {
    if (champ.logoUrl && champ.logoUrl.startsWith('data:')) {
      const file = dataUrlToFile(champ.logoUrl, champ.name);
      if (file) {
        const res = await uploadLogoAssetToSupabase(file, 'championships', champ.name);
        if (res.storedIn === 'supabase') {
          champ.logoUrl = res.url;
          migratedCount++;
        } else {
          remainingLocalCount++;
          if (res.errorMessage) lastError = res.errorMessage;
        }
      }
    }

    for (const team of champ.teams) {
      if (team.logoUrl && team.logoUrl.startsWith('data:')) {
        const file = dataUrlToFile(team.logoUrl, team.name);
        if (file) {
          const res = await uploadLogoAssetToSupabase(file, 'teams', team.name);
          if (res.storedIn === 'supabase') {
            team.logoUrl = res.url;
            migratedCount++;
          } else {
            remainingLocalCount++;
            if (res.errorMessage) lastError = res.errorMessage;
          }
        }
      }
    }
  }

  if (migratedCount > 0) {
    saveCatalogRaw(catalog);
    rebuildLegacyLogoMapsFromCatalog(catalog);
    dispatchLogosUpdated();
    const syncRes = await syncLogosToSupabase(catalog);
    if (!syncRes.ok && syncRes.error) {
      lastError = syncRes.error;
    }
  }

  return { migratedCount, remainingLocalCount, catalog, lastError };
}

export async function syncLogosToSupabase(
  catalogOverride?: CustomChampionshipEntry[],
  standaloneOverride?: Record<string, string>
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Clé VITE_SUPABASE_ANON_KEY absente dans cet environnement.' };
  }
  try {
    const catalog = catalogOverride ?? getCustomCatalog();
    const standalone = standaloneOverride ?? getCustomTeams();
    const { error } = await supabase
      .from(LOGO_CATALOG_TABLE)
      .upsert(
        {
          id: LOGO_CATALOG_ROW_ID,
          catalog,
          standalone_teams: standalone,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erreur réseau Supabase.' };
  }
}

export async function syncLogosFromSupabase(): Promise<{
  ok: boolean;
  catalog: CustomChampionshipEntry[];
  migratedCount?: number;
  error?: string;
}> {
  let localCatalog = getCustomCatalog();
  if (!isSupabaseConfigured()) {
    return { ok: false, catalog: localCatalog, error: 'Clé VITE_SUPABASE_ANON_KEY absente dans cet environnement.' };
  }
  try {
    // First migrate any locally buffered data:image/... logos (uploaded before Supabase key was ready)
    const hasLocalDataUrls = localCatalog.some(
      (c) =>
        (c.logoUrl && c.logoUrl.startsWith('data:')) ||
        c.teams.some((t) => t.logoUrl && t.logoUrl.startsWith('data:'))
    );
    let migratedCount = 0;
    if (hasLocalDataUrls) {
      const mig = await migrateLocalLogosToSupabaseStorage();
      migratedCount = mig.migratedCount;
      localCatalog = mig.catalog;
      if (mig.migratedCount > 0 && !mig.lastError) {
        return { ok: true, catalog: localCatalog, migratedCount };
      }
      if (mig.lastError && mig.remainingLocalCount > 0) {
        return { ok: false, catalog: localCatalog, migratedCount, error: mig.lastError };
      }
    }

    const { data, error } = await supabase
      .from(LOGO_CATALOG_TABLE)
      .select('catalog, standalone_teams')
      .eq('id', LOGO_CATALOG_ROW_ID)
      .maybeSingle();

    if (error) {
      return { ok: false, catalog: localCatalog, migratedCount, error: error.message };
    }

    const remoteCatalog = Array.isArray(data?.catalog)
      ? (data.catalog as CustomChampionshipEntry[])
      : [];
    const remoteStandalone =
      data?.standalone_teams && typeof data.standalone_teams === 'object'
        ? (data.standalone_teams as Record<string, string>)
        : undefined;

    if (remoteCatalog.length > 0) {
      saveCatalogRaw(remoteCatalog);
      rebuildLegacyLogoMapsFromCatalog(remoteCatalog, remoteStandalone);
      dispatchLogosUpdated();
      return { ok: true, catalog: remoteCatalog, migratedCount };
    }

    // If Supabase row is empty but local browser already has championships, push them once
    if (localCatalog.length > 0) {
      const pushRes = await syncLogosToSupabase(localCatalog, getCustomTeams());
      if (!pushRes.ok) {
        return { ok: false, catalog: localCatalog, migratedCount, error: pushRes.error };
      }
    }
    return { ok: true, catalog: localCatalog, migratedCount };
  } catch (err: any) {
    return { ok: false, catalog: localCatalog, error: err?.message || 'Erreur synchro Supabase.' };
  }
}

export function getCustomCatalog(): CustomChampionshipEntry[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
    const parsed: CustomChampionshipEntry[] = raw ? JSON.parse(raw) : [];

    // Seed/migrate any custom leagues saved previously into betofday_custom_leagues
    const legacyLeagues = getCustomLeagues();
    const seenIds = new Set(parsed.map(c => toCleanLogoKey(c.name)));
    let migrated = false;

    Object.entries(legacyLeagues).forEach(([key, url]) => {
      const clean = toCleanLogoKey(key);
      if (!clean || seenIds.has(clean)) return;
      seenIds.add(clean);
      const displayName =
        key === key.toLowerCase() ? key.charAt(0).toUpperCase() + key.slice(1) : key;
      parsed.push({
        id: clean,
        name: displayName,
        sport: inferSportFromLeagueName(displayName),
        logoUrl: normalizeDirectLogoUrl(url),
        teams: [],
      });
      migrated = true;
    });

    if (migrated) {
      saveCatalogRaw(parsed);
    }

    return parsed;
  } catch {
    return [];
  }
}

export function upsertCustomChampionship(input: {
  id?: string;
  name: string;
  sport: CustomSportType;
  logoUrl: string;
}): CustomChampionshipEntry[] {
  const catalog = getCustomCatalog();
  const cleanName = input.name.trim();
  const cleanId = toCleanLogoKey(cleanName);
  if (!cleanId) return catalog;

  const normalizedUrl = normalizeDirectLogoUrl(input.logoUrl);
  const targetIdx = catalog.findIndex(
    c => (input.id && c.id === input.id) || toCleanLogoKey(c.name) === cleanId
  );

  if (targetIdx !== -1) {
    const previous = catalog[targetIdx];
    if (toCleanLogoKey(previous.name) !== cleanId && previous.logoUrl) {
      deleteCustomLeague(previous.name);
    }
    if (previous.logoUrl && previous.logoUrl !== normalizedUrl) {
      void deleteLogoAssetIfSupabase(previous.logoUrl);
    }
    catalog[targetIdx] = {
      ...previous,
      id: cleanId,
      name: cleanName,
      sport: input.sport,
      logoUrl: normalizedUrl,
    };
  } else {
    catalog.unshift({
      id: cleanId,
      name: cleanName,
      sport: input.sport,
      logoUrl: normalizedUrl,
      teams: [],
    });
  }

  saveCatalogRaw(catalog);
  rebuildLegacyLogoMapsFromCatalog(catalog);
  dispatchLogosUpdated();
  void syncLogosToSupabase(catalog);
  return catalog;
}

export function deleteCustomChampionship(id: string): CustomChampionshipEntry[] {
  const catalog = getCustomCatalog();
  const target = catalog.find(c => c.id === id);
  const next = catalog.filter(c => c.id !== id);
  saveCatalogRaw(next);

  if (target) {
    if (target.logoUrl) {
      void deleteLogoAssetIfSupabase(target.logoUrl);
    }
    target.teams.forEach(t => {
      if (t.logoUrl) {
        void deleteLogoAssetIfSupabase(t.logoUrl);
      }
    });
  }
  rebuildLegacyLogoMapsFromCatalog(next);
  dispatchLogosUpdated();
  void syncLogosToSupabase(next);
  return next;
}

export function upsertCustomTeamInChampionship(
  championshipId: string,
  teamInput: { id?: string; name: string; logoUrl: string }
): CustomChampionshipEntry[] {
  const catalog = getCustomCatalog();
  const cleanTeamName = teamInput.name.trim();
  if (!cleanTeamName) return catalog;

  const normalizedUrl = normalizeDirectLogoUrl(teamInput.logoUrl);
  const teamKey = toCleanTeamKey(cleanTeamName);

  const champIdx = catalog.findIndex(c => c.id === championshipId);
  if (champIdx === -1) return catalog;

  const champ = catalog[champIdx];
  const existingIdx = champ.teams.findIndex(
    t => (teamInput.id && t.id === teamInput.id) || toCleanTeamKey(t.name) === teamKey
  );

  if (existingIdx !== -1) {
    const prevTeam = champ.teams[existingIdx];
    if (prevTeam.logoUrl && prevTeam.logoUrl !== normalizedUrl) {
      void deleteLogoAssetIfSupabase(prevTeam.logoUrl);
    }
    champ.teams[existingIdx] = {
      id: teamKey || prevTeam.id,
      name: cleanTeamName,
      logoUrl: normalizedUrl,
    };
  } else {
    champ.teams.push({
      id: teamKey || `team-${Date.now()}`,
      name: cleanTeamName,
      logoUrl: normalizedUrl,
    });
  }

  saveCatalogRaw(catalog);
  rebuildLegacyLogoMapsFromCatalog(catalog);
  dispatchLogosUpdated();
  void syncLogosToSupabase(catalog);
  return [...catalog];
}

export function upsertCustomTeamsBatchInChampionship(
  championshipId: string,
  teamsInput: Array<{ name: string; logoUrl: string }>
): CustomChampionshipEntry[] {
  const catalog = getCustomCatalog();
  const champIdx = catalog.findIndex(c => c.id === championshipId);
  if (champIdx === -1 || teamsInput.length === 0) return catalog;

  const champ = catalog[champIdx];
  const nextTeams = [...champ.teams];

  for (const item of teamsInput) {
    const cleanTeamName = item.name.trim();
    const normalizedUrl = normalizeDirectLogoUrl(item.logoUrl);
    if (!cleanTeamName || !normalizedUrl) continue;

    const teamKey = toCleanTeamKey(cleanTeamName);
    const existingIdx = nextTeams.findIndex(
      t =>
        (teamKey && toCleanTeamKey(t.name) === teamKey) ||
        t.name.trim().toLowerCase() === cleanTeamName.toLowerCase()
    );

    if (existingIdx !== -1) {
      const prevTeam = nextTeams[existingIdx];
      if (prevTeam.logoUrl && prevTeam.logoUrl !== normalizedUrl) {
        void deleteLogoAssetIfSupabase(prevTeam.logoUrl);
      }
      nextTeams[existingIdx] = {
        id: teamKey || prevTeam.id,
        name: cleanTeamName,
        logoUrl: normalizedUrl,
      };
    } else {
      nextTeams.push({
        id: teamKey || `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanTeamName,
        logoUrl: normalizedUrl,
      });
    }
  }

  catalog[champIdx] = {
    ...champ,
    teams: nextTeams,
  };

  saveCatalogRaw(catalog);
  rebuildLegacyLogoMapsFromCatalog(catalog);
  dispatchLogosUpdated();
  void syncLogosToSupabase(catalog);
  return [...catalog];
}

export function deleteCustomTeamFromChampionship(
  championshipId: string,
  teamId: string
): CustomChampionshipEntry[] {
  const catalog = getCustomCatalog();
  const champIdx = catalog.findIndex(c => c.id === championshipId);
  if (champIdx === -1) return catalog;

  const targetTeam = catalog[champIdx].teams.find(t => t.id === teamId);
  catalog[champIdx] = {
    ...catalog[champIdx],
    teams: catalog[champIdx].teams.filter(t => t.id !== teamId),
  };

  saveCatalogRaw(catalog);
  if (targetTeam?.logoUrl) {
    void deleteLogoAssetIfSupabase(targetTeam.logoUrl);
  }
  rebuildLegacyLogoMapsFromCatalog(catalog);
  dispatchLogosUpdated();
  void syncLogosToSupabase(catalog);
  return [...catalog];
}

export function getAllTeamsForChampionship(championshipName: string, baseTeams: string[] = []): string[] {
  const cleanChamp = toCleanLogoKey(championshipName);
  const catalog = getCustomCatalog();
  const customChamp = catalog.find(c => toCleanLogoKey(c.name) === cleanChamp);
  const customNames = customChamp ? customChamp.teams.map(t => t.name.trim()).filter(Boolean) : [];

  const merged: string[] = [];
  const seen = new Set<string>();

  // If the user configured a full custom team roster (>= 6 teams) or there is no built-in list,
  // use only their abbreviated custom teams instead of mixing long GitHub team names.
  if (customNames.length >= 6 || (customNames.length > 0 && baseTeams.length === 0)) {
    customNames.forEach(name => {
      const key = name.toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        merged.push(name);
      }
    });
    return merged.sort((a, b) => a.localeCompare(b, 'fr'));
  }

  // Otherwise put any custom-added teams first, followed by built-in GitHub teams
  [...customNames, ...baseTeams].forEach(name => {
    const clean = name.trim();
    const key = clean.toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      merged.push(clean);
    }
  });
  return merged;
}


