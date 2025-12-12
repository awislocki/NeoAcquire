import React from 'react';
import { GameState, Tile, CorpId } from '../types';
import { GRID_COLS, GRID_ROWS, ROW_LABELS } from '../constants';

interface BoardProps {
  gameState: GameState;
  onTileClick: (id: string) => void;
  highlightedTiles: string[];
}

const Board: React.FC<BoardProps> = ({ gameState, onTileClick, highlightedTiles }) => {
  const getTileClasses = (tile: Tile) => {
    // Base classes
    let classes = "aspect-square rounded-[2px] flex items-center justify-center font-mono select-none transition-all duration-200 ";
    
    if (tile.status === 'empty') {
        return classes + "bg-[#2a2a2a] text-[9px] md:text-sm text-[#555] border border-[#333]";
    }
    
    if (tile.status === 'unincorporated') {
        return classes + "bg-[#333] shadow-tile-3d text-[10px] md:text-base font-bold text-gray-300 plastic-shine z-10";
    }
    
    if (tile.status === 'dead') {
        return classes + "bg-black/50 border border-black text-[#333] opacity-50";
    }
    
    if (tile.corpId !== null) {
      const corp = gameState.corporations[tile.corpId];
      return classes + `${corp.color} shadow-tile-3d text-[10px] md:text-base font-bold ${corp.textColor} plastic-shine z-10 transform -translate-y-[1px]`;
    }
    
    return classes + "bg-[#2a2a2a]";
  };

  return (
    <div className="flex-1 relative overflow-hidden bg-[#262626] p-2 md:p-8 flex items-center justify-center shadow-board-inset w-full" 
         style={{backgroundImage: 'radial-gradient(#333 15%, transparent 16%), radial-gradient(#333 15%, transparent 16%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px'}}>
        
        <div className="relative bg-[#111] p-1.5 md:p-3 rounded-md shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-4 border-[#444] ring-1 ring-white/10 w-full max-w-4xl overflow-auto">
            <div className="grid gap-[2px] md:gap-[4px] min-w-[320px]" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}>
            {gameState.grid.flatMap((row) =>
                row.map((tile) => {
                const isHighlighted = highlightedTiles.includes(tile.id);
                // Green glow for valid plays in hand
                const activeClass = isHighlighted 
                    ? 'ring-2 ring-emerald-400 z-20 shadow-[0_0_15px_rgba(52,211,153,0.6)] cursor-pointer bg-emerald-900/50 animate-pulse' 
                    : '';
                    
                return (
                    <div
                    key={tile.id}
                    onClick={() => isHighlighted && onTileClick(tile.id)}
                    className={`${getTileClasses(tile)} ${activeClass}`}
                    >
                    {tile.id}
                    </div>
                );
                })
            )}
            </div>
        </div>
    </div>
  );
};

export default Board;