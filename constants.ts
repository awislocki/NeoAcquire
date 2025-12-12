import { CorpId, Corporation, GameEvent } from './types';

export const GRID_ROWS = 9;
export const GRID_COLS = 12;
export const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
export const STARTING_CASH = 6000;
export const MAX_HAND_SIZE = 6;

// Retro Theme Mappings
// Sackson -> Luxor (Red)
// Zeta -> Tower (Yellow)
// Hydra -> American (Blue)
// Fusion -> Festival (Green)
// America -> Worldwide (Orange)
// Phoenix -> Imperial (Pink)
// Quantum -> Continental (Cyan)

export const INITIAL_CORPORATIONS: Record<CorpId, Corporation> = {
  [CorpId.Sackson]: { id: CorpId.Sackson, name: 'Luxor', color: 'bg-corp-luxor', textColor: 'text-white', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'low' },
  [CorpId.Zeta]: { id: CorpId.Zeta, name: 'Tower', color: 'bg-corp-tower', textColor: 'text-black', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'low' },
  [CorpId.Hydra]: { id: CorpId.Hydra, name: 'American', color: 'bg-corp-american', textColor: 'text-white', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'mid' },
  [CorpId.Fusion]: { id: CorpId.Fusion, name: 'Festival', color: 'bg-corp-festival', textColor: 'text-white', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'mid' },
  [CorpId.America]: { id: CorpId.America, name: 'Worldwide', color: 'bg-corp-worldwide', textColor: 'text-white', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'mid' },
  [CorpId.Phoenix]: { id: CorpId.Phoenix, name: 'Imperial', color: 'bg-corp-imperial', textColor: 'text-white', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'high' },
  [CorpId.Quantum]: { id: CorpId.Quantum, name: 'Continental', color: 'bg-corp-continental', textColor: 'text-black', size: 0, price: 0, availableStock: 25, status: 'inactive', tier: 'high' },
};

// Simplified price tiers for MVP logic
export const getStockPrice = (tier: 'low' | 'mid' | 'high', size: number): number => {
  if (size === 0) return 0;
  if (size === 2) return tier === 'low' ? 200 : tier === 'mid' ? 300 : 400;
  if (size === 3) return tier === 'low' ? 300 : tier === 'mid' ? 400 : 500;
  if (size === 4) return tier === 'low' ? 400 : tier === 'mid' ? 500 : 600;
  if (size === 5) return tier === 'low' ? 500 : tier === 'mid' ? 600 : 700;
  
  // Linear scaling for simplicity in this demo, closely matching real rules
  let base = 600;
  if (tier === 'mid') base = 700;
  if (tier === 'high') base = 800;
  
  const increment = Math.min(size - 6, 35) * 100; // Cap at size 41
  return Math.min(base + increment, tier === 'low' ? 1200 : tier === 'mid' ? 1300 : 1400); 
};

export const getMajorityBonus = (price: number): number => price * 10;
export const getMinorityBonus = (price: number): number => price * 5;

export const GAME_EVENTS: GameEvent[] = [
    { 
        id: 'RECESSION', 
        name: 'Global Recession', 
        description: 'Market panic! All active corporations shrink by 2 size.', 
        icon: '📉',
        type: 'negative'
    },
    { 
        id: 'BULL_MARKET', 
        name: 'Bull Market', 
        description: 'Economy is booming! All active corporations grow by 2 size.', 
        icon: '🚀',
        type: 'positive'
    },
    { 
        id: 'ANTITRUST', 
        name: 'Antitrust Ruling', 
        description: 'The largest corporation is fined. Its size is reduced by 20%.', 
        icon: '⚖️',
        type: 'negative'
    },
    { 
        id: 'STIMULUS', 
        name: 'Govt. Stimulus', 
        description: 'All players receive a $1,500 grant.', 
        icon: '💸',
        type: 'positive'
    },
    { 
        id: 'TAX_HIKE', 
        name: 'Capital Gains Tax', 
        description: 'New legislation passes. All players pay 10% of their cash.', 
        icon: '🏛️',
        type: 'negative'
    },
    { 
        id: 'SCANDAL', 
        name: 'Corporate Scandal', 
        description: 'A random active corporation is investigated and loses 3 size.', 
        icon: '🕵️',
        type: 'negative'
    },
    {
        id: 'DEREGULATION',
        name: 'Deregulation',
        description: 'Restrictions lifted. Draw 2 extra tiles immediately.',
        icon: '🔓',
        type: 'positive'
    }
];