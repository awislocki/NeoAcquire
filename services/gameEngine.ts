import { GameState, Player, Tile, CorpId, Corporation, MergerContext, LogEntry, GameEvent } from '../types';
import { GRID_ROWS, GRID_COLS, ROW_LABELS, INITIAL_CORPORATIONS, STARTING_CASH, MAX_HAND_SIZE, getStockPrice, getMajorityBonus, getMinorityBonus, GAME_EVENTS } from '../constants';

// --- Initialization ---

export const initializeGame = (): GameState => {
  // Check local storage first
  const saved = localStorage.getItem('neoacquire_save');
  if (saved) {
      try {
          return JSON.parse(saved);
      } catch (e) {
          console.error("Failed to load save", e);
      }
  }

  const grid: Tile[][] = [];
  const allTiles: string[] = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    const row: Tile[] = [];
    for (let c = 0; c < GRID_COLS; c++) {
      const id = `${ROW_LABELS[r]}${c + 1}`;
      row.push({ id, row: r, col: c, status: 'empty', corpId: null });
      allTiles.push(id);
    }
    grid.push(row);
  }

  // Shuffle tiles
  for (let i = allTiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allTiles[i], allTiles[j]] = [allTiles[j], allTiles[i]];
  }

  const players: Player[] = [
    { id: 0, name: 'Human', isHuman: true, cash: STARTING_CASH, stocks: createEmptyStocks(), tiles: [] },
    { id: 1, name: 'CPU 1', isHuman: false, cash: STARTING_CASH, stocks: createEmptyStocks(), tiles: [] },
    { id: 2, name: 'CPU 2', isHuman: false, cash: STARTING_CASH, stocks: createEmptyStocks(), tiles: [] },
    { id: 3, name: 'CPU 3', isHuman: false, cash: STARTING_CASH, stocks: createEmptyStocks(), tiles: [] },
  ];

  // Deal initial hands
  players.forEach(p => {
    for (let i = 0; i < MAX_HAND_SIZE; i++) {
      if (allTiles.length > 0) p.tiles.push(allTiles.pop()!);
    }
  });

  return {
    grid,
    corporations: JSON.parse(JSON.stringify(INITIAL_CORPORATIONS)),
    players,
    currentPlayerIndex: 0,
    phase: 'PLACE_TILE',
    turnCounter: 1,
    lastPlacedTileId: null,
    mergerContext: null,
    logs: [{ id: 'init', text: 'Game started! Good luck.', type: 'info' }],
    availableTiles: allTiles,
    activeEvent: null,
    pendingEvents: [],
  };
};

function createEmptyStocks() {
  return {
    [CorpId.Sackson]: 0, [CorpId.Zeta]: 0, [CorpId.Hydra]: 0,
    [CorpId.Fusion]: 0, [CorpId.America]: 0, [CorpId.Phoenix]: 0,
    [CorpId.Quantum]: 0,
  };
}

// --- Helpers ---

export const getTileById = (grid: Tile[][], id: string): Tile | undefined => {
  for (let row of grid) {
    const t = row.find(t => t.id === id);
    if (t) return t;
  }
  return undefined;
};

export const getNeighbors = (grid: Tile[][], r: number, c: number): Tile[] => {
  const neighbors: Tile[] = [];
  if (r > 0) neighbors.push(grid[r - 1][c]);
  if (r < GRID_ROWS - 1) neighbors.push(grid[r + 1][c]);
  if (c > 0) neighbors.push(grid[r][c - 1]);
  if (c < GRID_COLS - 1) neighbors.push(grid[r][c + 1]);
  return neighbors;
};

export const getActivePlayerId = (state: GameState): number => {
    if (state.phase === 'RESOLVE_MERGER' && state.mergerContext) {
        return state.mergerContext.involvedPlayers[state.mergerContext.currentPlayerProcessingIndex];
    }
    return state.currentPlayerIndex;
};

// --- Event System ---

export const triggerRandomEvent = (state: GameState): GameState => {
    const newState = JSON.parse(JSON.stringify(state)) as GameState;
    const event = GAME_EVENTS[Math.floor(Math.random() * GAME_EVENTS.length)];
    
    newState.activeEvent = event;
    newState.phase = 'EVENT_PHASE';
    newState.logs.unshift({ id: Date.now().toString(), text: `EVENT: ${event.name}! ${event.description}`, type: 'alert' });

    // Apply Effects immediately
    switch(event.id) {
        case 'RECESSION':
            // All active corps lose 2 size
            Object.values(newState.corporations).forEach(c => {
                if (c.status === 'active' || c.status === 'safe') {
                    c.size = Math.max(0, c.size - 2);
                    c.price = getStockPrice(c.tier, c.size);
                    if (c.size === 0) c.status = 'inactive';
                }
            });
            break;
        case 'BULL_MARKET':
             // All active corps grow 2 size
             Object.values(newState.corporations).forEach(c => {
                if (c.status === 'active' || c.status === 'safe') {
                    c.size += 2;
                    c.price = getStockPrice(c.tier, c.size);
                    if (c.size >= 11) c.status = 'safe';
                }
            });
            break;
        case 'ANTITRUST':
            // Largest corp loses 20% size
            let largest: Corporation | null = null;
            Object.values(newState.corporations).forEach(c => {
                if (c.status !== 'inactive') {
                    if (!largest || c.size > largest.size) largest = c;
                }
            });
            if (largest) {
                (largest as Corporation).size = Math.floor((largest as Corporation).size * 0.8);
                (largest as Corporation).price = getStockPrice((largest as Corporation).tier, (largest as Corporation).size);
            }
            break;
        case 'STIMULUS':
            newState.players.forEach(p => p.cash += 1500);
            break;
        case 'TAX_HIKE':
            newState.players.forEach(p => p.cash = Math.floor(p.cash * 0.9));
            break;
        case 'SCANDAL':
            const active = Object.values(newState.corporations).filter(c => c.status !== 'inactive');
            if (active.length > 0) {
                const target = active[Math.floor(Math.random() * active.length)];
                target.size = Math.max(0, target.size - 3);
                target.price = getStockPrice(target.tier, target.size);
            }
            break;
        case 'DEREGULATION':
            newState.players.forEach(p => {
                for(let i=0; i<2; i++) {
                     if(newState.availableTiles.length > 0) p.tiles.push(newState.availableTiles.pop()!);
                }
            });
            break;
    }

    return newState;
};

export const acknowledgeEvent = (state: GameState): GameState => {
    const newState = JSON.parse(JSON.stringify(state)) as GameState;
    newState.activeEvent = null;
    newState.phase = 'PLACE_TILE'; // Resume turn
    return newState;
};

// Legacy shim
export const resolveEvent = (state: GameState, eventId: string): GameState => {
    return acknowledgeEvent(state);
};

// --- Game Actions ---

export const placeTile = (state: GameState, tileId: string, corpSelection?: CorpId): GameState => {
  const newState = JSON.parse(JSON.stringify(state)) as GameState;
  const tile = getTileById(newState.grid, tileId);
  const player = newState.players[newState.currentPlayerIndex];

  if (!tile || tile.status !== 'empty') return state;

  // Remove tile from hand
  player.tiles = player.tiles.filter(t => t !== tileId);
  newState.lastPlacedTileId = tileId;

  const neighbors = getNeighbors(newState.grid, tile.row, tile.col);
  const occupiedNeighbors = neighbors.filter(t => t.status !== 'empty' && t.status !== 'dead');

  // Case 1: No neighbors -> Unincorporated
  if (occupiedNeighbors.length === 0) {
    tile.status = 'unincorporated';
    newState.phase = 'BUY_STOCK';
    newState.logs.unshift({ id: Date.now().toString(), text: `${player.name} placed ${tile.id}.`, type: 'info' });
    return newState;
  }

  // Case 2: Only Unincorporated neighbors -> Form new Corp
  const uniqueCorpNeighbors = Array.from(new Set(occupiedNeighbors.map(n => n.corpId).filter(id => id !== null))) as CorpId[];
  
  if (uniqueCorpNeighbors.length === 0) {
    // Check if any corps are available
    const availableCorps = Object.values(newState.corporations).filter(c => c.status === 'inactive');
    
    if (availableCorps.length === 0) {
       tile.status = 'unincorporated'; 
       newState.logs.unshift({ id: Date.now().toString(), text: `${player.name} placed ${tile.id}, but no chains available to start.`, type: 'alert' });
    } else {
       // Need selection?
       let selectedCorpId = corpSelection;
       if (selectedCorpId === undefined) {
         if (availableCorps.length === 1) {
            selectedCorpId = availableCorps[0].id;
         } else if (player.isHuman) {
            // Wait for human to pick corp (this logic usually handled in UI before calling this, but for simplicity we assume Random if not provided for CPU)
            // If human and not provided, UI should have blocked this. Assuming valid input or auto-pick for now.
            selectedCorpId = availableCorps[0].id; // Fallback
         } else {
            // CPU logic: pick highest tier available
            selectedCorpId = availableCorps.sort((a,b) => (a.tier === 'high' ? -1 : 1))[0].id;
         }
       }
       
       const corp = newState.corporations[selectedCorpId!];
       corp.status = 'active';
       tile.status = 'incorporated';
       tile.corpId = corp.id;
       corp.size = 1;
       
       // Update neighbors
       occupiedNeighbors.forEach(n => {
         n.status = 'incorporated';
         n.corpId = corp.id;
         corp.size++;
       });

       // Updates prices
       corp.price = getStockPrice(corp.tier, corp.size);
       
       // Founder's Stock Bonus
       if (corp.availableStock > 0) {
         player.stocks[corp.id]++;
         corp.availableStock--;
         newState.logs.unshift({ id: Date.now().toString(), text: `${player.name} formed ${corp.name} and got 1 free share.`, type: 'success' });
       }
    }
    newState.phase = 'BUY_STOCK';
    return newState;
  }

  // Case 3: Single Corp Neighbor(s) -> Grow
  if (uniqueCorpNeighbors.length === 1) {
    const corpId = uniqueCorpNeighbors[0];
    const corp = newState.corporations[corpId];
    
    tile.status = 'incorporated';
    tile.corpId = corpId;
    corp.size++;

    // Convert unincorporated neighbors
    occupiedNeighbors.filter(n => n.status === 'unincorporated').forEach(n => {
        n.status = 'incorporated';
        n.corpId = corpId;
        corp.size++;
    });

    corp.price = getStockPrice(corp.tier, corp.size);
    if (corp.size >= 11) corp.status = 'safe'; // Simplified safety rule (usually 11)

    newState.logs.unshift({ id: Date.now().toString(), text: `${player.name} grew ${corp.name} to size ${corp.size}.`, type: 'info' });
    newState.phase = 'BUY_STOCK';
    return newState;
  }

  // Case 4: Multiple Corps -> Merger
  if (uniqueCorpNeighbors.length > 1) {
    // Sort by size (desc), then ID to break ties consistently
    const mergingCorps = uniqueCorpNeighbors.map(id => newState.corporations[id]);
    mergingCorps.sort((a, b) => b.size - a.size || a.id - b.id);

    const survivor = mergingCorps[0];
    const defunct = mergingCorps[1]; // Handle one merger at a time for simplicity. Real game handles multi-way.
    
    // Check for Safe Chains (Cannot merge safe chains)
    if (defunct.status === 'safe') {
        tile.status = 'dead'; // Cannot play tile that merges two safe chains
        newState.logs.unshift({ id: Date.now().toString(), text: "Tile creates illegal merger of safe chains. Tile discarded.", type: 'alert' });
        newState.phase = 'BUY_STOCK';
        return newState;
    }

    tile.status = 'incorporated';
    tile.corpId = survivor.id;
    
    // Calculate Bonuses for Defunct
    distributeBonuses(newState, defunct);

    // Setup Merger Context for handling stock
    const involvedIndices = newState.players
        .map((p, i) => (p.stocks[defunct.id] > 0 ? i : -1))
        .filter(i => i !== -1);
    
    if (involvedIndices.length > 0) {
        newState.mergerContext = {
            survivorId: survivor.id,
            defunctId: defunct.id,
            involvedPlayers: involvedIndices,
            currentPlayerProcessingIndex: 0
        };
        newState.phase = 'RESOLVE_MERGER';
        newState.logs.unshift({ id: Date.now().toString(), text: `Merger! ${survivor.name} acquires ${defunct.name}.`, type: 'alert' });
    } else {
        // No one has stock, skip step
        finalizeMerger(newState, survivor.id, defunct.id);
        newState.phase = 'BUY_STOCK';
    }
    
    return newState;
  }

  return newState;
};

const distributeBonuses = (state: GameState, corp: Corporation) => {
    const holders = state.players.filter(p => p.stocks[corp.id] > 0);
    holders.sort((a, b) => b.stocks[corp.id] - a.stocks[corp.id]);

    const majBonus = getMajorityBonus(corp.price);
    const minBonus = getMinorityBonus(corp.price);

    if (holders.length === 0) return;

    // Simplified Bonus Logic (Handle ties simply)
    const firstPlace = holders.filter(h => h.stocks[corp.id] === holders[0].stocks[corp.id]);
    
    if (firstPlace.length > 1) {
        // Tie for majority: split majority + minority
        const split = Math.ceil((majBonus + minBonus) / firstPlace.length);
        firstPlace.forEach(p => {
            p.cash += split;
            state.logs.unshift({ id: Date.now().toString(), text: `${p.name} earned $${split} (Tie Majority).`, type: 'success' });
        });
    } else {
        // Single majority
        firstPlace[0].cash += majBonus;
        state.logs.unshift({ id: Date.now().toString(), text: `${firstPlace[0].name} earned $${majBonus} (Majority).`, type: 'success' });

        // Minority
        const remaining = holders.filter(h => h.id !== firstPlace[0].id);
        if (remaining.length > 0) {
             const secondPlace = remaining.filter(h => h.stocks[corp.id] === remaining[0].stocks[corp.id]);
             const split = Math.ceil(minBonus / secondPlace.length);
             secondPlace.forEach(p => {
                p.cash += split;
                state.logs.unshift({ id: Date.now().toString(), text: `${p.name} earned $${split} (Minority).`, type: 'success' });
             });
        }
    }
};

export const resolveMergerStock = (state: GameState, sellAmount: number, keepAmount: number): GameState => {
    const newState = JSON.parse(JSON.stringify(state)) as GameState;
    if (!newState.mergerContext) return state;

    const { survivorId, defunctId, involvedPlayers, currentPlayerProcessingIndex } = newState.mergerContext;
    const playerIndex = involvedPlayers[currentPlayerProcessingIndex];
    const player = newState.players[playerIndex];
    const defunct = newState.corporations[defunctId];

    // Execute Sell
    if (sellAmount > 0) {
        player.stocks[defunctId] -= sellAmount;
        player.cash += sellAmount * defunct.price;
        newState.corporations[defunctId].availableStock += sellAmount;
        newState.logs.unshift({ id: Date.now().toString(), text: `${player.name} sold ${sellAmount} ${defunct.name}.`, type: 'info' });
    }
    
    // Check if next player needs to act
    if (currentPlayerProcessingIndex < involvedPlayers.length - 1) {
        newState.mergerContext.currentPlayerProcessingIndex++;
    } else {
        // All done
        finalizeMerger(newState, survivorId, defunctId);
        newState.phase = 'BUY_STOCK';
        newState.mergerContext = null;
    }

    return newState;
};

const finalizeMerger = (state: GameState, survivorId: CorpId, defunctId: CorpId) => {
    const survivor = state.corporations[survivorId];
    const defunct = state.corporations[defunctId];
    
    // 1. Absorb tiles
    state.grid.forEach(row => {
        row.forEach(t => {
            if (t.corpId === defunctId) {
                t.corpId = survivorId;
                survivor.size++;
            }
        });
    });

    // 2. Reset Defunct
    defunct.size = 0;
    defunct.price = 0;
    defunct.status = 'inactive';
    
    // 3. Update Survivor Price
    survivor.price = getStockPrice(survivor.tier, survivor.size);
    if (survivor.size >= 11) survivor.status = 'safe';
    
    state.logs.unshift({ id: Date.now().toString(), text: `${defunct.name} has been absorbed. ${survivor.name} is now size ${survivor.size}.`, type: 'info' });
};

export const buyStock = (state: GameState, corpId: CorpId): GameState => {
    const newState = JSON.parse(JSON.stringify(state)) as GameState;
    const player = newState.players[newState.currentPlayerIndex];
    const corp = newState.corporations[corpId];

    if (corp.status !== 'active' && corp.status !== 'safe') return state;
    if (corp.availableStock <= 0) return state;
    if (player.cash < corp.price) return state;
    
    player.cash -= corp.price;
    player.stocks[corpId]++;
    corp.availableStock--;
    
    return newState;
};

export const endTurn = (state: GameState): GameState => {
    let newState = JSON.parse(JSON.stringify(state)) as GameState;
    const player = newState.players[newState.currentPlayerIndex];
    
    // Draw Tile
    if (newState.availableTiles.length > 0) {
        player.tiles.push(newState.availableTiles.pop()!);
    }

    // Next Player
    newState.currentPlayerIndex = (newState.currentPlayerIndex + 1) % newState.players.length;
    newState.turnCounter++;
    
    // Random Event Check (Every 8 turns approx, or small chance)
    if (newState.turnCounter > 1 && newState.turnCounter % 8 === 0) {
        return triggerRandomEvent(newState);
    }

    newState.phase = 'PLACE_TILE';
    newState.logs.unshift({ id: Date.now().toString(), text: `Turn ${newState.turnCounter}: ${newState.players[newState.currentPlayerIndex].name}'s turn.`, type: 'info' });
    
    return newState;
};