import React from 'react';
import { GameState, Player, CorpId } from '../types';
import { Play, RotateCcw, X } from 'lucide-react';

interface PlayerPanelProps {
  player: Player;
  isCurrent: boolean;
  gameState: GameState;
  onTileSelect: (tileId: string) => void;
  selectedTile: string | null;
  buyCart: Record<CorpId, number>;
  onClearCart: () => void;
  onConfirmBuy: () => void;
  onConfirmMerger: (sell: number, keep: number) => void;
  mergerState: { sell: number, keep: number };
  setMergerState: (s: {sell: number, keep: number}) => void;
}

const PlayerPanel: React.FC<PlayerPanelProps> = ({ 
    player, isCurrent, gameState, onTileSelect, selectedTile, 
    buyCart, onClearCart, onConfirmBuy, onConfirmMerger, mergerState, setMergerState 
}) => {
  
  if (!isCurrent) {
      return (
         <div className="bg-[#f0ebd8] border-t-4 border-[#d0c4b0] p-4 text-center">
             <span className="text-slate-500 font-retro uppercase tracking-widest animate-pulse">Waiting for {player.name}...</span>
         </div>
      );
  }

  const renderContent = () => {
      // 1. Merger Phase
      if (gameState.phase === 'RESOLVE_MERGER' && gameState.mergerContext?.involvedPlayers.includes(player.id)) {
          const defunct = gameState.corporations[gameState.mergerContext.defunctId];
          const stock = player.stocks[defunct.id];
          return (
             <div className="flex flex-col gap-3">
                 <div className="bg-red-100 border-2 border-red-300 p-3 rounded text-red-800 text-sm">
                     <strong>Merger Alert!</strong> {defunct.name} is defunct. You have {stock} shares.
                 </div>
                 <div className="flex items-center gap-4">
                     <div className="flex-1">
                         <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Sell (${defunct.price})</label>
                         <input 
                            type="number" 
                            min="0" 
                            max={stock} 
                            value={mergerState.sell}
                            onChange={(e) => setMergerState({...mergerState, sell: parseInt(e.target.value)||0})}
                            className="w-full bg-white border-2 border-[#d0c4b0] rounded p-2 font-mono font-bold text-slate-700 focus:ring-0 focus:border-primary"
                         />
                     </div>
                     <button 
                        onClick={() => onConfirmMerger(mergerState.sell, stock - mergerState.sell)}
                        className="bg-red-500 text-white font-retro uppercase px-6 py-2 rounded shadow-retro-button active:shadow-none active:translate-y-1 border-2 border-red-700"
                     >
                        Confirm
                     </button>
                 </div>
             </div>
          );
      }

      // 2. Buy Stock Phase
      if (gameState.phase === 'BUY_STOCK') {
          const totalCost = Object.entries(buyCart).reduce((sum: number, [id, count]) => sum + (gameState.corporations[Number(id) as CorpId].price * (count as number)), 0);
          const totalCount = Object.values(buyCart).reduce((a: number, b: number) => a + b, 0);
          
          return (
              <div className="flex flex-col gap-3">
                 <div className="flex justify-between items-center text-slate-700 bg-[#e6e1cf] p-2 rounded border border-[#d0c4b0]">
                     <span className="text-xs font-bold uppercase">Cart: {totalCount}/3</span>
                     <span className="font-mono font-bold text-primary">Total: ${totalCost}</span>
                 </div>
                 <div className="flex gap-2">
                     <button 
                        onClick={onClearCart}
                        className="p-3 bg-white text-slate-500 border-2 border-[#d0c4b0] rounded shadow-sm hover:text-red-500"
                     >
                        <RotateCcw size={18} />
                     </button>
                     <button 
                        onClick={onConfirmBuy}
                        className="flex-1 bg-primary text-white font-bold font-retro tracking-wider uppercase py-3 rounded-md shadow-retro-button flex items-center justify-center gap-2 transition-all active:shadow-retro-button-active active:translate-x-[2px] active:translate-y-[2px] border-2 border-teal-800"
                     >
                        <span>End Turn</span>
                        <Play size={16} fill="currentColor" />
                     </button>
                 </div>
              </div>
          );
      }

      // 3. Place Tile Phase (Default)
      return (
          <>
            <div className="flex justify-between gap-2 mb-4 bg-[#d8cfbd] p-2 rounded-lg shadow-inner border border-[#beb5a1] overflow-x-auto">
                {player.tiles.map(tileId => (
                    <button
                        key={tileId}
                        onClick={() => onTileSelect(tileId)}
                        className={`
                            relative group min-w-[3rem] flex-1 aspect-[4/5] rounded-[2px] border-2 font-mono font-bold text-lg flex items-center justify-center transition-all
                            ${selectedTile === tileId 
                                ? 'bg-primary text-white border-teal-800 shadow-retro-button-active translate-y-[2px] translate-x-[2px] ring-2 ring-offset-2 ring-primary ring-offset-[#d8cfbd]' 
                                : 'bg-[#fbf9f3] text-slate-800 border-slate-300 shadow-retro-button hover:translate-y-[1px] hover:translate-x-[1px]'}
                        `}
                    >
                        {tileId}
                    </button>
                ))}
            </div>
            {selectedTile && (
                 <button className="w-full bg-slate-700 text-white font-bold font-retro tracking-wider uppercase py-3 rounded-md shadow-retro-button flex items-center justify-center gap-2 transition-all opacity-50 cursor-not-allowed border-2 border-slate-800">
                    <span>Select tile on board</span>
                 </button>
            )}
            {!selectedTile && player.tiles.length > 0 && (
                <div className="text-center text-xs text-slate-500 uppercase font-bold tracking-widest py-3">Select a tile</div>
            )}
          </>
      );
  };

  return (
    <div className="bg-[#f0ebd8] border-t-4 border-[#d0c4b0] shrink-0 pb-6 pt-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] z-20 relative">
        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuC6cS_a2dsSPb5hT3u-VyotnUyv2_Qei4PiPylu70DujVkA5AYT-gWRQomPdbQt3vkwAWnVwecKvVnysJoviO1lcFtquTYqGWqu5yONWu9gONai7f4EV66BojZXmDjH0sZ8hufBApVD2Ie5cltppurxctJTfyIIF7tXUIBQ9H4pzaB-pCdfsiJEBT6Qf4mZHQYzdU82nCBAmQ2JfPD7seX6N8ur4NSarfnR6Wo1zO3AUeGYxuN1Bvajga4HT4DBEZ-CAlU_cWkGP1M')"}}></div>
        
        {/* Toggle / Handle */}
        <div className="flex justify-center -mt-5 mb-2 relative z-10">
            <div className="bg-[#f0ebd8] border-2 border-b-0 border-[#d0c4b0] rounded-t-xl px-4 py-1 shadow-sm flex items-center gap-2 cursor-pointer hover:bg-white transition-colors">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-retro">
                    {gameState.phase.replace('_', ' ')}
                </span>
            </div>
        </div>

        <div className="px-5 pb-2 relative z-10">
            {renderContent()}
        </div>
    </div>
  );
};

export default PlayerPanel;