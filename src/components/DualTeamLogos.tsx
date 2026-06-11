import React, { useState } from 'react';
import { getTeamLogoUrl } from '../utils/logoUtils';

interface DualTeamLogosProps {
  matchName: string;
  size?: number;
  className?: string;       // Custom container class
  textClassName?: string;   // Custom text style class
  sport?: string;           // Optional sport type for fallback emoji
  score?: string;           // Match score to display beneath separator
  status?: 'win' | 'loss' | 'pending'; // Status to display check/cross
}

// Helper to extract first emoji from string and return cleaned string
function extractEmoji(text: string): { emoji: string | null; cleanText: string } {
  if (!text) return { emoji: null, cleanText: text };
  
  // Match standard emojis and country flag regional symbols (Unicode)
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F1E6}-\u{1F1FF}]{2}/u;
  const match = text.match(emojiRegex);
  
  // Clean all emojis and regional indicators completely from display text
  const allEmojiRegex = /[\u{1F300}-\u{1FAFF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F1E6}-\u{1F1FF}]/gu;
  const cleanText = text.replace(allEmojiRegex, '').replace(/\s+/g, ' ').trim();
  
  if (match) {
    return { emoji: match[0], cleanText };
  }
  
  return { emoji: null, cleanText };
}

// Get fallback emoji based on sport string
function getFallbackEmojiForSport(sport?: string): string | null {
  if (!sport) return null;
  const s = sport.toLowerCase().trim();
  if (s === 'basket' || s === 'basketball') return '🏀';
  if (s === 'foot' || s === 'football') return '⚽';
  if (s === 'tennis') return '🎾';
  if (s === 'hockey') return '🏒';
  if (s === 'boxe' || s === 'mma' || s === 'boxe_mma') return '🥊';
  if (s === 'rugby') return '🏉';
  return null;
}

// Dynamically shorten extremely long team names for cards and mobile compatibility
export function abbreviateTeamName(name: string): string {
  if (!name) return name;
  const clean = name.trim();
  const lower = clean.toLowerCase();
  
  if (lower === 'paris saint-germain' || lower === 'paris saint germain' || lower === 'psg' || lower === 'paris sg' || lower.includes('saint germain') || lower.includes('saint germai')) return 'PSG';
  if (lower === 'olympique de marseille' || lower === 'olympique marseille' || lower === 'om' || lower.includes('marseille') || lower.includes('olympic de marseille')) return 'OM';
  if (lower === 'olympique lyonnais' || lower === 'olympique lyon' || lower === 'olympique de lyon' || lower === 'olympique de lyons' || lower === 'ol') return 'OL';
  if (lower === 'manchester united' || lower === 'man united' || lower === 'man utd') return 'Man Utd';
  if (lower === 'manchester city' || lower === 'man city') return 'Man City';
  if (lower === 'atletico madrid' || lower === 'atletico de madrid' || lower === 'atletico' || lower.includes('atletico madrid')) return 'Atl. Madrid';
  if (lower === 'tottenham hotspur') return 'Tottenham';
  if (lower === 'borussia dortmund') return 'Dortmund';
  if (lower === 'bayer leverkusen') return 'Leverkusen';
  if (lower === 'borussia mönchengladbach' || lower === 'borussia monchengladbach') return "M'gladbach";
  if (lower === 'saint-étienne' || lower === 'saint etienne' || lower === 'as saint-étienne' || lower === 'as saint-etienne') return 'St-Étienne';
  if (lower === 'wolverhampton wanderers' || lower === 'wolverhampton') return 'Wolves';
  if (lower === 'leicester city') return 'Leicester';
  if (lower === 'west ham united') return 'West Ham';
  if (lower === 'brighton & hove albion') return 'Brighton';
  if (lower === 'stade brestois 29' || lower === 'stade brestois') return 'Brest';
  if (lower === 'stade rennais fc' || lower === 'stade rennais') return 'Rennes';
  if (lower === 'los angeles lakers') return 'LA Lakers';
  if (lower === 'los angeles clippers') return 'LA Clippers';
  if (lower === 'oklahoma city thunder' || lower === 'okc thunder') return 'OKC Thunder';
  if (lower === 'golden state warriors' || lower === 'gsw') return 'GS Warriors';
  if (lower === 'real madrid') return 'Real Madrid';
  if (lower === 'as monaco') return 'Monaco';
  if (lower === 'valencia cf' || lower === 'valencia') return 'Valence';
  if (lower === 'sevilla fc' || lower === 'seville' || lower === 'sevilla') return 'Séville';
  if (lower === 'bayern munich' || lower === 'bayern münchen') return 'Bayern';
  if (lower === 'as saint-étienne' || lower === 'as saint-etienne') return 'St-Étienne';
  if (lower === 'bologna fc 1909' || lower === 'bologna') return 'Bologne';
  if (lower === 'inter milan' || lower === 'internazionale') return 'Inter';
  
  if (clean.length > 20) {
    return clean
      .replace(/olympique/gi, 'O.')
      .replace(/club/gi, 'C.')
      .replace(/association/gi, 'Assic.')
      .replace(/national/gi, 'Nat.')
      .replace(/basketball/gi, 'Basket')
      .replace(/stade/gi, 'St.');
  }

  return clean;
}

export const DualTeamLogos: React.FC<DualTeamLogosProps> = ({ 
  matchName, 
  size = 18,
  className = "",
  textClassName = "text-sm font-black text-white font-mono",
  sport,
  score,
  status
}) => {
  if (!matchName || matchName.toLowerCase().includes('combiné')) {
    return null;
  }

  // Detect separator and split matchName by VS, vs, VS, -, or +
  // Mandate spaces for dashes/pluses so we do not split hyphenated words like Paris Saint-Germain
  const separatorMatch = matchName.match(/\s+(?:vs|VS|vS|Vs|[-+@])\s+/i);
  const parts = matchName.split(/\s+(?:vs|VS|vS|Vs)\s*|\s*(?:vs|VS|vS|Vs)\s+|\s+[-+@]\s+/i);

  const sportFallback = getFallbackEmojiForSport(sport);

  if (parts.length < 2) {
    // Only one team/title, display it centered or on the left with a single logo if found
    const rawTeam = parts[0]?.trim() || matchName;
    const { emoji, cleanText } = extractEmoji(rawTeam);
    const logo = getTeamLogoUrl(cleanText);
    const finalFallback = emoji || sportFallback;
    const dispName = abbreviateTeamName(cleanText);
    
    return (
      <div className={`flex items-center gap-1.5 select-none py-0.5 ${className}`}>
        {logo ? (
          <LogoImage teamName={cleanText} url={logo} size={size} />
        ) : finalFallback ? (
          <span style={{ fontSize: `${size * 0.9}px` }} className="shrink-0 leading-none select-none">{finalFallback}</span>
        ) : null}
        <span className={`${textClassName} truncate`} title={cleanText}>{dispName}</span>
      </div>
    );
  }

  const rawTeam1 = parts[0].trim();
  const rawTeam2 = parts[1].trim();

  // Extract emojis and get clean team names
  const { emoji: emoji1, cleanText: team1 } = extractEmoji(rawTeam1);
  const { emoji: emoji2, cleanText: team2 } = extractEmoji(rawTeam2);

  const logo1 = getTeamLogoUrl(team1);
  const logo2 = getTeamLogoUrl(team2);

  const finalFallback1 = emoji1 || sportFallback;
  const finalFallback2 = emoji2 || sportFallback;

  const dispTeam1 = abbreviateTeamName(team1);
  const dispTeam2 = abbreviateTeamName(team2);

  // Get original separator or default to "VS"
  const separator = separatorMatch ? separatorMatch[0].trim() : "VS";

  return (
    <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 select-none py-0.5 ${className} max-w-full overflow-hidden`}>
      {/* Team 1 (aligned right) */}
      <div className="flex items-center justify-end gap-1.5 min-w-0 w-full">
        {/* Team 1 Name */}
        <span className={`${textClassName} truncate text-right`} title={team1}>
          {dispTeam1}
        </span>
        
        {/* Logo or Emoji/Flag 1 */}
        {logo1 ? (
          <LogoImage teamName={team1} url={logo1} size={size} />
        ) : finalFallback1 ? (
          <span style={{ fontSize: `${size * 0.9}px` }} className="shrink-0 leading-none select-none">{finalFallback1}</span>
        ) : null}
      </div>

      {/* VS separator badge */}
      <div className="flex items-center justify-center shrink-0 px-1 sm:px-1.5">
        <span className="text-[9px] sm:text-[10px] text-[#f7c600]/90 font-black font-mono uppercase italic leading-none select-none">
          {separator}
        </span>
      </div>

      {/* Team 2 (aligned left) */}
      <div className="flex items-center justify-start gap-1.5 min-w-0 w-full">
        {/* Logo or Emoji/Flag 2 */}
        {logo2 ? (
          <LogoImage teamName={team2} url={logo2} size={size} />
        ) : finalFallback2 ? (
          <span style={{ fontSize: `${size * 0.9}px` }} className="shrink-0 leading-none select-none">{finalFallback2}</span>
        ) : null}

        {/* Team 2 Name */}
        <span className={`${textClassName} truncate text-left`} title={team2}>
          {dispTeam2}
        </span>
      </div>
    </div>
  );
};

// Subcomponent to handle errored URLs gracefully
const LogoImage: React.FC<{ teamName: string; url: string; size: number }> = ({ teamName, url, size }) => {
  const [error, setError] = useState(false);

  if (error) {
    return null; // hide entirely if image fails rather than drawing single letter placeholders
  }

  return (
    <img
      src={url}
      alt={teamName}
      title={teamName}
      onError={() => setError(true)}
      referrerPolicy="no-referrer"
      style={{ width: `${size}px`, height: `${size}px` }}
      className="object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] transform hover:scale-110 transition duration-250 pointer-events-none shrink-0"
    />
  );
};
