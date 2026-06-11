/**
 * Utility for mapping team / club names to high-quality logos
 * from the public CDN of luukhopman/football-logos repository.
 * Takes 0KB of local storage or server weight!
 */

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
  'barca': '83',
  'atletico': '1068',
  'atletico madrid': '1068',
  'atletico de madrid': '1068',
  'sevilla': '243',
  'real sociedad': '89',
  'athletic bilbao': '93',
  'athletic club': '93',
  'villarreal': '3607',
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
    .replace(/^as\s+/, '')
    .replace(/^rc\s+/, '')
    .replace(/[🇫🇷🇨🇮🇧🇪🇩🇪🇪🇸🇮🇹🇬🇧🇵🇹🇳🇱🇧🇷🇦🇷🇲🇦🇩🇿🇹🇳🇸🇳🇨🇲🇨🇭🇭🇷🇺🇾🇨🇴🇺🇸🇨🇦🇸🇪🇳🇴🇩🇰🇵🇱🇹🇷🇺🇦🇦🇹🇲🇱🇪🇬🇬🇭🇯🇵🇰🇷🇦🇺🏀🏆🏆]/gu, '') // strip flags/emojis in lookup keys
    .replace(/\s+/g, ' ')
    .trim();

  if (customTeams[cleanFull]) {
    return customTeams[cleanFull];
  }
  if (customTeams[clean]) {
    return customTeams[clean];
  }
  const customKeys = Object.keys(customTeams);
  const foundCustomKey = customKeys.find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundCustomKey) {
    return customTeams[foundCustomKey];
  }

  // 1. Try ESPN map for major European soccer clubs FIRST for perfect image stability and visual quality!
  if (ESPN_SOCCER_TEAMS_MAP[clean]) {
    return `https://a.espncdn.com/i/teamlogos/soccer/500/${ESPN_SOCCER_TEAMS_MAP[clean]}.png`;
  }
  const foundEspnKey = Object.keys(ESPN_SOCCER_TEAMS_MAP).find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundEspnKey) {
    return `https://a.espncdn.com/i/teamlogos/soccer/500/${ESPN_SOCCER_TEAMS_MAP[foundEspnKey]}.png`;
  }

  // 1.1. Try NBA Logomap first
  if (NBA_LOGOS_MAP[clean]) {
    return `https://a.espncdn.com/i/teamlogos/nba/500/${NBA_LOGOS_MAP[clean]}.png`;
  }
  const foundNbaKey = Object.keys(NBA_LOGOS_MAP).find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundNbaKey) {
    return `https://a.espncdn.com/i/teamlogos/nba/500/${NBA_LOGOS_MAP[foundNbaKey]}.png`;
  }

  // 1.5. Try Euroleague Basketball map
  if (EUROLEAGUE_LOGOS_MAP[clean]) {
    return EUROLEAGUE_LOGOS_MAP[clean];
  }
  const foundEuroKey = Object.keys(EUROLEAGUE_LOGOS_MAP).find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundEuroKey) {
    return EUROLEAGUE_LOGOS_MAP[foundEuroKey];
  }

  // 2. Try EXACT football club maps FIRST to prevent generic country words collision (e.g. "Roma" matching "Romania")
  let match = TEAM_LOGOS_MAP[clean] || TEAM_LOGOS_MAP[teamName.trim().toLowerCase()];
  if (match) {
    const encodedLeague = encodeURIComponent(match.leagueFolder);
    const encodedFile = encodeURIComponent(match.filename);
    return `https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/${encodedLeague}/${encodedFile}.png`;
  }

  // 3. Try EXACT Country Flags map next
  if (COUNTRY_FLAGS_MAP[clean]) {
    return `https://flagcdn.com/w80/${COUNTRY_FLAGS_MAP[clean]}.png`;
  }

  // 4. Try partial country match AFTER exact club check (avoid 'romania' matching 'roma')
  const foundCountryKey = Object.keys(COUNTRY_FLAGS_MAP).find(k => k === clean || clean.includes(k));
  if (foundCountryKey) {
    return `https://flagcdn.com/w80/${COUNTRY_FLAGS_MAP[foundCountryKey]}.png`;
  }

  // 5. Try partial match on club keys
  const keys = Object.keys(TEAM_LOGOS_MAP);
  const foundKey = keys.find(k => k === clean || clean.includes(k) || k.includes(clean));
  if (foundKey) {
    match = TEAM_LOGOS_MAP[foundKey];
    const encodedLeague = encodeURIComponent(match.leagueFolder);
    const encodedFile = encodeURIComponent(match.filename);
    return `https://cdn.jsdelivr.net/gh/luukhopman/football-logos@master/logos/${encodedLeague}/${encodedFile}.png`;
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

  'france': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue 1': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue1': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'l1': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue 1 france': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'championnat de france': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue 1 mcdonalds': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue 1 mc donald': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  'ligue 1 uber eats': 'https://upload.wikimedia.org/wikipedia/commons/4/4c/Ligue_1_McDonald%27s_logo.svg',
  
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
  'premier league': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'premierleague': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'premier ligue': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'premierligue': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'pl': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'epl': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championnat d angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championnat d anglettere': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championa d angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championa d anglettere': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championa d anglettere premier league': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'championnat d angleterre premier league': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'premier league angleterre': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',
  'ligue anglaise': 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Premier_League_Logo.svg',

  'championship': 'https://upload.wikimedia.org/wikipedia/en/1/15/EFL_Championship.svg',

  'la liga': 'https://upload.wikimedia.org/wikipedia/commons/0/0f/LaLiga_logo_2023.svg',
  'laliga': 'https://upload.wikimedia.org/wikipedia/commons/0/0f/LaLiga_logo_2023.svg',
  'liga': 'https://upload.wikimedia.org/wikipedia/commons/0/0f/LaLiga_logo_2023.svg',

  'serie a': 'https://upload.wikimedia.org/wikipedia/commons/1/13/Serie_A_logo_2024.svg',
  'seriea': 'https://upload.wikimedia.org/wikipedia/commons/1/13/Serie_A_logo_2024.svg',
  'calcio': 'https://upload.wikimedia.org/wikipedia/commons/1/13/Serie_A_logo_2024.svg',

  'bundesliga': 'https://upload.wikimedia.org/wikipedia/commons/e/e5/Bundesliga_logo_%282017%29.svg',

  'liga portugal': 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Liga_Portugal_logo.svg',
  'primeira liga': 'https://upload.wikimedia.org/wikipedia/commons/a/ae/Liga_Portugal_logo.svg',

  'eredivisie': 'https://upload.wikimedia.org/wikipedia/commons/0/0f/Eredivisie_nieuw_logo.svg',

  'champions league': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Uefa_champions_league_logo.svg',
  'ldc': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Uefa_champions_league_logo.svg',
  'cl': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Uefa_champions_league_logo.svg',
  'uefa champions league': 'https://upload.wikimedia.org/wikipedia/commons/f/f3/Uefa_champions_league_logo.svg',

  'europa league': 'https://upload.wikimedia.org/wikipedia/commons/0/0c/UEFA_Europa_League_logo_%282021-present%29.svg',
  'uel': 'https://upload.wikimedia.org/wikipedia/commons/0/0c/UEFA_Europa_League_logo_%282021-present%29.svg',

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

/**
 * Normalizes input competition/league name and returns a beautiful logo URL if matched.
 */
export function getCustomLeagues(): Record<string, string> {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem('betofday_custom_leagues') : null;
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

export function saveCustomLeague(leagueName: string, logoUrl: string) {
  try {
    const leagues = getCustomLeagues();
    const clean = leagueName.trim().toLowerCase()
      .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    leagues[clean] = logoUrl.trim();
    leagues[leagueName.trim()] = logoUrl.trim(); // store original key too
    localStorage.setItem('betofday_custom_leagues', JSON.stringify(leagues));
  } catch (e) {
    console.error(e);
  }
}

export function deleteCustomLeague(leagueName: string) {
  try {
    const leagues = getCustomLeagues();
    const cleanInput = leagueName.trim().toLowerCase()
      .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Delete any keys that match the input clean key or the case-insensitive display name
    const keys = Object.keys(leagues);
    keys.forEach(k => {
      const kClean = k.trim().toLowerCase()
        .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const kLower = k.trim().toLowerCase();
      const inputLower = leagueName.trim().toLowerCase();
      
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
  const clean = leagueName.trim().toLowerCase()
    .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ') // replace punctuation with space
    .replace(/\s+/g, ' ')                      // normalize spaces
    .trim();

  // 0. Fetch custom leagues
  const customLeagues = getCustomLeagues();

  // Try direct hit on custom leagues
  if (customLeagues[clean]) {
    return customLeagues[clean];
  }

  // Try standard lowercase key matching
  const customKeys = Object.keys(customLeagues);
  const foundCustomKey = customKeys.find(k => k.trim().toLowerCase() === clean);
  if (foundCustomKey) {
    return customLeagues[foundCustomKey];
  }

  // Find synonym group for 'clean'
  const assocGroup = SYNONYM_GROUPS.find(group => 
    group.some(syn => {
      const synClean = syn.trim().toLowerCase()
        .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return synClean === clean;
    })
  );

  if (assocGroup) {
    // If we have an associated group, let's see if the user registered a custom logo for ANY of its synonyms!
    for (const syn of assocGroup) {
      const synClean = syn.trim().toLowerCase()
        .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Look up under clean syn or exact syn name
      if (customLeagues[synClean]) {
        return customLeagues[synClean];
      }
      const foundSynKey = customKeys.find(k => k.trim().toLowerCase() === synClean || k.toLowerCase() === syn.toLowerCase());
      if (foundSynKey) {
        return customLeagues[foundSynKey];
      }
    }
  }

  // If no custom synonyms are found, check the default map (LEAGUE_LOGOS_MAP)
  if (LEAGUE_LOGOS_MAP[clean]) {
    return LEAGUE_LOGOS_MAP[clean];
  }

  // If not direct hit, check synonym groups for a hit in LEAGUE_LOGOS_MAP
  if (assocGroup) {
    for (const syn of assocGroup) {
      const synClean = syn.trim().toLowerCase()
        .replace(/[^a-z0-9àâäéèêëîïôöûüç]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (LEAGUE_LOGOS_MAP[synClean]) {
        return LEAGUE_LOGOS_MAP[synClean];
      }
    }
  }

  // Fallback to searching all LEAGUE_LOGOS_MAP keys for partial matches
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
  } catch (e) {
    return {};
  }
}

export function saveCustomTeam(teamName: string, logoUrl: string) {
  try {
    const teams = getCustomTeams();
    const clean = teamName.trim().toLowerCase()
      .replace(/^fc\s+/, '')
      .replace(/\s+fc$/, '')
      .replace(/^as\s+/, '')
      .replace(/^rc\s+/, '')
      .trim();
    if (!clean) return;
    teams[clean] = logoUrl.trim();
    teams[teamName.trim().toLowerCase()] = logoUrl.trim();
    localStorage.setItem('betofday_custom_teams', JSON.stringify(teams));
  } catch (e) {
    console.error(e);
  }
}

