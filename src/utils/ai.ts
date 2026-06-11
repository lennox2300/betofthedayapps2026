import { SportAgentId } from '../types';

interface AgentResponse {
  content: string;
  recommendedPick?: {
    matchName: string;
    betType: string;
    odds: number;
    stakeUnits: number;
    analysis: string;
  };
}

export function generateAgentResponse(agentId: SportAgentId, userMessage: string): Promise<AgentResponse> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const msg = userMessage.toLowerCase();
      let response: AgentResponse = { content: "" };

      if (agentId === 'nba') {
        if (msg.includes('bonjour') || msg.includes('salut') || msg.includes('hello')) {
          response.content = "Yo Boss ! Prêt à shooter de la grosse cote ce soir ? Les parquets américains sont bouillants. J'ai deux ou trois analyses de matchups sous le coude, demande-moi ce que tu veux ! Prêt à placer un ticket ?";
        } else if (msg.includes('pari') || msg.includes('pick') || msg.includes('pronostic') || msg.includes('ce soir') || msg.includes('confiance')) {
          response.content = "J'adore l'affiche Celtics vs Heat ce soir. Boston est en back-to-back après leur match à haute intensité hier à New York, et leur defensive rating à l'extérieur baisse de 4 points cette saison. Miami à domicile avec un handicap de +4.5 est un cadeau à 1.91. Qu'en penses-tu ? On l'envoie aux VIP ?";
          response.recommendedPick = {
            matchName: "Miami Heat - Boston Celtics",
            betType: "Miami Heat +4.5",
            odds: 1.91,
            stakeUnits: 3,
            analysis: "Boston est fatigué par son enchaînement de matchs éprouvants. Miami à domicile verrouille la raquette et couvrira le handicap de +4.5 sans problème."
          };
        } else if (msg.includes('lakers') || msg.includes('james')) {
          response.content = "Le King Lebron James est annoncé disponible. Mais la raquette adverse est blindée. Je conseille plutôt d'isoler les passes décisives d'Anthony Davis. Sa ligne est à 3.5 passes, largement surmontable contre cette défense de zone ! Cote de 1.80, j'y vais avec 2 unités.";
          response.recommendedPick = {
            matchName: "LA Lakers - Phoenix Suns",
            betType: "Anthony Davis Over 3.5 Passes",
            odds: 1.80,
            stakeUnits: 2,
            analysis: "La défense de Phoenix va doubler sur Lebron James, libérant Davis en tête de raquette pour distribuer d'excellents ballons."
          };
        } else {
          response.content = "Bien reçu ! L'analyse statistique américaine confirme que la value se trouve sur les outsiders NBA en ce moment. Les bookmakers Bet365 surestiment les favoris fatigués. Je te propose de cibler un pari sur le match à venir de Golden State !";
          response.recommendedPick = {
            matchName: "GS Warriors - Dallas Mavericks",
            betType: "Stephen Curry Over 5.5 paniers à 3pts",
            odds: 2.10,
            stakeUnits: 3,
            analysis: "La défense de périmètre des Mavericks est l'une des plus permissives envers les meneurs d'élite ces dernières semaines."
          };
        }
      } else if (agentId === 'foot') {
        if (msg.includes('bonjour') || msg.includes('salut') || msg.includes('hello')) {
          response.content = "Bonjour Président. Les stats de possession et les courbes d'Expected Goals (xG) de la semaine sont prêtes. J'ai repéré deux Values intéressantes en Premier League aujourd'hui. Fais-moi signe quand tu veux lancer l'algorithme.";
        } else if (msg.includes('pari') || msg.includes('pick') || msg.includes('pronostic') || msg.includes('confiance') || msg.includes('ce soir')) {
          response.content = "Mon algorithme affiche une confiance de 78% sur le choc Real Madrid vs FC Barcelone. Le xG défensif du Barça à l'extérieur s'est effondré sur les 3 derniers matchs (1.82 xGA). Une victoire du Real Madrid combinée à Plus de 1.5 buts à 1.85 est une superbe value.";
          response.recommendedPick = {
            matchName: "Real Madrid - FC Barcelone",
            betType: "Victoire du Real & Plus de 1.5 buts",
            odds: 1.85,
            stakeUnits: 3,
            analysis: "Les calculs xG d'avant-match démontrent que l'attaque madrilène est supérieure de 22% à l'arrière-garde barcelonaise privée de ses éléments clés."
          };
        } else if (msg.includes('psg') || msg.includes('mbappé')) {
          response.content = "Le PSG domine la possession mais concède énormément de contres rapides cette saison. Contre un bloc compact comme Marseille, la double chance 'Paris SG ou Nul et les deux équipes marquent' à 1.95 présente une distribution de probabilité très avantageuse (évaluée à 64% de chances de réussite).";
          response.recommendedPick = {
            matchName: "Paris SG - Olympique de Marseille",
            betType: "PSG ou Nul & Les deux équipes marquent",
            odds: 1.95,
            stakeUnits: 3,
            analysis: "Un match à haute intensité historique. Paris dispose des individualités pour éviter la défaite, mais l'OM trouvera le chemin des filets."
          };
        } else {
          response.content = "Compris. Je viens de re-calculer les indices de forme européens. L'Inter Milan est actuellement l'équipe la plus solide d'Europe d'un point de vue défensif (seulement 0.55 xG concédé par match de Série A). Leurs cotes de victoire à blanc méritent notre attention.";
          response.recommendedPick = {
            matchName: "Inter Milan - AC Milan",
            betType: "Inter gagne sans encaisser de but",
            odds: 2.30,
            stakeUnits: 2,
            analysis: "Le derby de la Madonnina verra un Inter ultra-ordonné étouffer hermétiquement les contres milanais amputés de leur ailier gauche créatif."
          };
        }
      } else {
        // SAFE AGENT
        if (msg.includes('bonjour') || msg.includes('salut') || msg.includes('hello')) {
          response.content = "Bonjour. J'espère que vous gérez votre bankroll avec rigueur aujourd'hui. Mon travail est d'éviter les pertes inutiles. Je privilégie les petites cotes hautement sécurisées. Voulez-vous voir mon ticket Safe du jour ?";
        } else if (msg.includes('pari') || msg.includes('pick') || msg.includes('pronostic') || msg.includes('confiance') || msg.includes('ce soir')) {
          response.content = "Pour aujourd'hui, j'ai sélectionné un ticket 'Double Chance PSG ou Nul combiné à Plus de 1.5 buts dans le match de Manchester City'. Cote globale à 1.45. C'est du solide, idéal pour placer 5 unités en toute décontraction. Aucun voyant n'est au rouge.";
          response.recommendedPick = {
            matchName: "PSG & Manchester City Combiné",
            betType: "PSG ou Nul + Man City marque & Plus de 1.5 buts",
            odds: 1.45,
            stakeUnits: 5,
            analysis: "Stratégie défensive de capitalisation. Deux géants européens à domicile avec des effectifs complets. Risque estimé à moins de 12%."
          };
        } else {
          response.content = "Entendu. N'oubliez pas qu'il vaut mieux gagner régulièrement des petits profits cumulés plutôt que de chasser des grosses cotes de 5.00 qui ruinent les bankrolls en 3 jours. Je vous conseille ce pronostic de couverture à 1.38.";
          response.recommendedPick = {
            matchName: "Bayern Munich - Wolfsburg",
            betType: "Bayern Munich gagne ou fait match nul",
            odds: 1.38,
            stakeUnits: 6,
            analysis: "Le leader allemand n'a plus perdu à domicile depuis 18 confrontations face à cet adversaire. Couverture intégrale assurée."
          };
        }
      }

      resolve(response);
    }, 1200);
  });
}
