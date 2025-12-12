export type Tile = {
  id: string; // e.g., "A1", "C10"
  row: number; // 0-8
  col: number; // 0-11
  status: 'empty' | 'unincorporated' | 'incorporated' | 'dead';
  corpId: number | null; // ID of corporation if incorporated
};

export enum CorpId {
  Sackson = 0,
  Zeta = 1,
  Hydra = 2,
  Fusion = 3,
  America = 4,
  Phoenix = 5,
  Quantum = 6,
}

export type Corporation = {
  id: CorpId;
  name: string;
  color: string;
  textColor: string;
  size: number;
  price: number;
  availableStock: number;
  status: 'active' | 'inactive' | 'safe';
  tier: 'low' | 'mid' | 'high';
};

export type Player = {
  id: number;
  name: string;
  isHuman: boolean;
  cash: number;
  stocks: Record<CorpId, number>;
  tiles: string[]; // List of tile IDs
};

export type GamePhase = 'PLACE_TILE' | 'RESOLVE_MERGER' | 'BUY_STOCK' | 'EVENT_PHASE' | 'GAME_OVER';

export type LogEntry = {
  id: string;
  text: string;
  type: 'info' | 'action' | 'alert' | 'success';
};

export type GameState = {
  grid: Tile[][];
  corporations: Record<CorpId, Corporation>;
  players: Player[];
  currentPlayerIndex: number;
  phase: GamePhase;
  turnCounter: number;
  lastPlacedTileId: string | null;
  mergerContext: MergerContext | null;
  logs: LogEntry[];
  availableTiles: string[]; // Draw pile
  activeEvent: GameEvent | null; // The event currently happening
  pendingEvents: GameEvent[]; // Legacy: kept for compatibility, unused in new system
};

export type MergerContext = {
  survivorId: CorpId;
  defunctId: CorpId;
  involvedPlayers: number[]; // Player indices who hold stock in defunct
  currentPlayerProcessingIndex: number; // Which involved player is deciding
};

export type GameEvent = {
    id: string;
    name: string;
    description: string;
    icon: string;
    type: 'positive' | 'negative' | 'neutral';
};