import React, { useState, useEffect, useRef } from 'react';
import { initializeGame, placeTile, buyStock, endTurn, resolveMergerStock, acknowledgeEvent, getActivePlayerId } from './services/gameEngine';
import { getStrategicAdvice } from './services/geminiService';
import { GameState, CorpId, LogEntry, Corporation, GameEvent } from './types';
import Board from './components/Board';
import StockMarket from './components/StockMarket';
import PlayerPanel from './components/PlayerPanel';
import { BrainCircuit, Gift, Trophy, Settings, BarChart3, ChevronUp, ChevronDown, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(initializeGame());
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [buyCart, setBuyCart] = useState<Record<CorpId, number>>({
     0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0
  });
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [mergerSelection, setMergerSelection] = useState<{sell: number, keep: number}>({sell: 0, keep: 0});
  const [showLog, setShowLog] = useState(false);
  
  // Save State Effect
  useEffect(() => {
     localStorage.setItem('neoacquire_save', JSON.stringify(gameState));
  }, [gameState]);

  const activePlayerId = getActivePlayerId(gameState);
  const activePlayer = gameState.players[activePlayerId];
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.logs]);

  // CPU Turn Logic
  useEffect(() => {
    if (activePlayer && !activePlayer.isHuman) {
        if (gameState.phase === 'RESOLVE_MERGER' && gameState.mergerContext) {
             const timer = setTimeout(() => {
                const currentProcessingId = gameState.mergerContext!.involvedPlayers[gameState.mergerContext!.currentPlayerProcessingIndex];
                if (currentProcessingId === activePlayer.id) {
                   const stockCount = activePlayer.stocks[gameState.mergerContext!.defunctId];
                   setGameState(prev => resolveMergerStock(prev, stockCount, 0));
                }
             }, 1500);
             return () => clearTimeout(timer);
        } else if (gameState.phase === 'EVENT_PHASE' && gameState.activeEvent) {
             const timer = setTimeout(() => {
                setGameState(prev => acknowledgeEvent(prev));
            }, 3000); // CPU acknowledges event after 3s
            return () => clearTimeout(timer);
        } else if (gameState.phase === 'PLACE_TILE') {
          const timer = setTimeout(() => {
            if (activePlayer.tiles.length > 0) {
                const randomTile = activePlayer.tiles[Math.floor(Math.random() * activePlayer.tiles.length)];
                setGameState(prev => placeTile(prev, randomTile, Math.floor(Math.random() * 7)));
            } else {
                setGameState(prev => endTurn(prev)); 
            }
          }, 1500);
          return () => clearTimeout(timer);
        } else if (gameState.phase === 'BUY_STOCK') {
           const timer = setTimeout(() => {
             const affordableCorps = (Object.values(gameState.corporations) as Corporation[])
                .filter(c => c.status === 'active' && c.availableStock > 0 && c.price <= activePlayer.cash)
                .sort((a,b) => b.size - a.size);
             
             if (affordableCorps.length > 0) {
                 let budget = activePlayer.cash;
                 let tempState = gameState;
                 for(let i=0; i<3; i++) {
                     if (budget >= affordableCorps[0].price && affordableCorps[0].availableStock > 0) {
                         tempState = buyStock(tempState, affordableCorps[0].id);
                         budget -= affordableCorps[0].price;
                     }
                 }
                 setGameState(endTurn(tempState));
             } else {
                 setGameState(prev => endTurn(prev));
             }
           }, 1000);
           return () => clearTimeout(timer);
        }
    }
  }, [activePlayerId, gameState.phase, gameState.mergerContext, gameState.turnCounter, activePlayer, gameState.activeEvent]);

  // Handlers
  const handleTileClick = (tileId: string) => {
    if (!activePlayer || !activePlayer.isHuman || gameState.phase !== 'PLACE_TILE') return;
    
    // Allow clicking any tile that is in hand (Direct Play from Board)
    if (activePlayer.tiles.includes(tileId)) {
        setGameState(prev => placeTile(prev, tileId)); 
        setSelectedTile(null);
    }
  };

  const confirmBuy = () => {
      let tempState = JSON.parse(JSON.stringify(gameState));
      Object.entries(buyCart).forEach(([cId, count]) => {
           const id = Number(cId) as CorpId;
           for(let i=0; i<(count as number); i++) {
               tempState = buyStock(tempState, id);
           }
      });
      setBuyCart({0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0});
      setGameState(endTurn(tempState));
  };

  const safeHandleBuyStock = (corpId: CorpId) => {
      if (!activePlayer) return;

      const totalBought = (Object.values(buyCart) as number[]).reduce((a: number, b: number) => a + b, 0);
      if (totalBought >= 3) return;
      
      const corp = gameState.corporations[corpId] as Corporation;
      if (!corp) return;

      const cost = corp.price;
      const currentSpent = Object.keys(buyCart).reduce((sum: number, key: string) => {
          const cId = Number(key) as CorpId;
          const count = buyCart[cId] || 0;
          const targetCorp = gameState.corporations[cId];
          const price = targetCorp?.price || 0;
          return sum + (price * count);
      }, 0);
      
      if (activePlayer.cash - currentSpent < cost) return;

      setBuyCart(prev => ({...prev, [corpId]: (prev[corpId] || 0) + 1}));
  };

  const handleMergerDecision = (sell: number, keep: number) => {
      setGameState(prev => resolveMergerStock(prev, sell, keep));
      setMergerSelection({sell: 0, keep: 0});
  };

  const handleEventAcknowledge = () => {
      setGameState(prev => acknowledgeEvent(prev));
  };

  const getAiHelp = async () => {
      setIsAiThinking(true);
      const advice = await getStrategicAdvice(gameState, gameState.currentPlayerIndex);
      setAiAdvice(advice);
      setIsAiThinking(false);
  };
  
  const resetGame = () => {
      localStorage.removeItem('neoacquire_save');
      setGameState(initializeGame());
      window.location.reload();
  };

  const calculateNetWorth = (player: typeof activePlayer) => {
      if (!player) return 0;
      let worth = player.cash;
      Object.entries(player.stocks).forEach(([id, count]) => {
          worth += count * gameState.corporations[Number(id) as CorpId].price;
      });
      return worth;
  };

  if (!activePlayer) return <div className="p-10 text-white">Loading...</div>;

  // Determine highlighted tiles: All tiles in human player's hand during their Place Phase
  const highlightedTiles = (activePlayer.isHuman && gameState.phase === 'PLACE_TILE') 
        ? activePlayer.tiles 
        : [];

  // UI Components
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background-light text-retro-text font-display">
        
        {/* HEADER */}
        <header className="flex items-center justify-between p-3 bg-[#fdfbf7] border-b-2 border-[#d0c4b0] shadow-sm z-10 shrink-0 relative">
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD84IN4cp5f-RWtL5SfBXZa9MucDDqnlxixlj6sRDkIQI3t5VwdY7de1hy0Tl5WZgeOs1wbqG8xpcda2TWkVYvbtCcYPf1-T3LZOOTxODVXcQcbOSUwwmMetRAPSk211okrNjphZWh9LkmKtT6OAmPPULZlCPTsgMZarnZJsyIz3ssjY1m1ie-NSMcNUpG2UF1kO-BLlbYl6I_quWU2v2ovJfeOPfhz2m_UoqJRXk3hBT2CLVqzwi_2Xxjnfa982QtGghzkcNPUEkA')"}}></div>
            <div className="flex items-center gap-3 relative z-10">
                <div className="relative">
                    <div className="bg-center bg-no-repeat bg-cover rounded-md size-11 border-2 border-slate-800 shadow-retro-card bg-slate-200">
                        <span className="flex items-center justify-center h-full text-xl">👤</span>
                    </div>
                    {activePlayer.isHuman && (
                        <div className="absolute -bottom-1 -right-1 bg-corp-festival rounded-full p-[2px] border-2 border-white shadow-sm">
                            <span className="material-symbols-outlined text-[10px] text-white font-bold block">✓</span>
                        </div>
                    )}
                </div>
                <div className="flex flex-col">
                    <h2 className="text-base font-retro text-slate-800 leading-tight uppercase tracking-wide">{activePlayer.name}</h2>
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">Turn {gameState.turnCounter}</span>
                </div>
            </div>
            <div className="flex items-center gap-2 relative z-10">
                <button onClick={resetGame} className="flex items-center justify-center size-10 rounded-lg border-2 border-[#d0c4b0] bg-[#f0ebd8] hover:bg-white text-slate-700 shadow-retro-button active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all">
                    <Settings size={20} />
                </button>
            </div>
        </header>

        {/* STATS BAR */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#2c3e50] border-b-4 border-[#1a2633] shrink-0 text-[#f0ebd8] shadow-md relative overflow-hidden">
            <div className="absolute inset-0 opacity-5 pointer-events-none" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD1SAeHwMlpKe4tsf6cjcFhpwCePB6bFMn0kO8JmqkFiwMAJjuFBfy6lTeXWyp7084N92EaGqHotWtcpQkaoio7TW4nW7IqRr4D5AmJdYKP2nchSzLwQEsD7pS65D93bd266dT__tvfSZJGFXLTVJH4TJgid0pfX3saiD09iU9He54ItxCVPScerzX078cf3kN6qzneT4U-h3tUKnUsIsoJIGYKFo5BIG5DQYFxbfmvO4UUNjUIVWtzcjyNf7u7B20huEN9-oRWx0E')"}}></div>
            <div className="flex flex-col relative z-10">
                <span className="text-[10px] text-[#aab7c4] uppercase tracking-widest font-bold font-mono">Cash</span>
                <span className="text-2xl font-retro tracking-wide text-[#fbbf24] drop-shadow-sm">${activePlayer.cash.toLocaleString()}</span>
            </div>
            <div className="h-8 w-px bg-white/10 mx-2"></div>
            <div className="flex flex-col items-end relative z-10">
                <span className="text-[10px] text-[#aab7c4] uppercase tracking-widest font-bold font-mono">Net Worth</span>
                <span className="text-2xl font-retro tracking-wide text-white drop-shadow-sm">${calculateNetWorth(activePlayer).toLocaleString()}</span>
            </div>
        </div>

        {/* STOCK MARKET CAROUSEL */}
        <StockMarket 
            gameState={gameState} 
            cart={buyCart} 
            canBuy={gameState.phase === 'BUY_STOCK' && activePlayer.isHuman} 
            onBuy={safeHandleBuyStock}
        />

        {/* BOARD AREA */}
        <Board 
            gameState={gameState} 
            onTileClick={handleTileClick} 
            highlightedTiles={highlightedTiles}
        />

        {/* AI ADVISOR POPUP (Absolute) */}
        {aiAdvice && (
             <div className="absolute top-40 left-1/2 -translate-x-1/2 w-11/12 bg-purple-900/90 text-white p-4 rounded-lg shadow-2xl z-50 border-2 border-purple-400 backdrop-blur-sm animate-in zoom-in-95">
                 <div className="flex justify-between items-start mb-2">
                     <h3 className="font-bold flex items-center gap-2"><BrainCircuit size={18} /> Advisor</h3>
                     <button onClick={() => setAiAdvice(null)}><Settings size={14} className="rotate-45" /></button>
                 </div>
                 <p className="text-sm">{aiAdvice}</p>
             </div>
        )}

        {/* EVENT ALERT OVERLAY */}
        {gameState.phase === 'EVENT_PHASE' && gameState.activeEvent && (
             <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                 <div className={`bg-[#f0ebd8] border-4 p-6 rounded-lg shadow-2xl max-w-lg w-full ${gameState.activeEvent.type === 'negative' ? 'border-red-400' : 'border-[#d0c4b0]'}`}>
                     <div className="flex items-center justify-center mb-4">
                        <span className="text-6xl filter drop-shadow-md">{gameState.activeEvent.icon}</span>
                     </div>
                     <h3 className={`text-2xl font-retro text-center mb-2 ${gameState.activeEvent.type === 'negative' ? 'text-red-800' : 'text-slate-800'}`}>
                         {gameState.activeEvent.name}
                     </h3>
                     <p className="text-center text-slate-600 font-mono mb-6 border-y border-slate-300 py-4 bg-white/50">
                         {gameState.activeEvent.description}
                     </p>
                     
                     {activePlayer.isHuman && (
                         <button 
                            onClick={handleEventAcknowledge}
                            className="w-full bg-slate-800 text-white font-retro uppercase py-4 rounded-lg shadow-retro-button hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-2"
                         >
                            Continue
                         </button>
                     )}
                     {!activePlayer.isHuman && (
                         <div className="text-center text-xs uppercase font-bold text-slate-400 animate-pulse">Waiting for others...</div>
                     )}
                 </div>
             </div>
        )}

        {/* GAME LOG DRAWER */}
        <div className={`fixed bottom-0 left-0 right-0 bg-[#2c3e50] text-slate-300 z-50 transition-transform duration-300 h-1/2 rounded-t-xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] flex flex-col ${showLog ? 'translate-y-0' : 'translate-y-full'}`}>
             <div 
                className="bg-[#1a2633] p-2 flex justify-between items-center cursor-pointer rounded-t-xl"
                onClick={() => setShowLog(false)}
             >
                 <span className="font-retro uppercase tracking-widest text-xs ml-2">Game Log</span>
                 <ChevronDown size={20} />
             </div>
             <div className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs">
                  {gameState.logs.map(log => (
                      <div key={log.id} className={`p-2 border-l-2 ${log.type === 'alert' ? 'border-red-500 bg-red-900/20' : 'border-slate-500 bg-slate-800/50'}`}>
                          <span className="opacity-50 mr-2">[{new Date(parseInt(log.id)).toLocaleTimeString().split(' ')[0]}]</span>
                          {log.text}
                      </div>
                  ))}
             </div>
        </div>

        {/* BOTTOM PANEL - PLAYER CONTROLS */}
        <div className="relative z-40">
            {/* Log Toggle Tab */}
            {!showLog && (
                <div className="absolute -top-8 right-4">
                     <button 
                        onClick={() => setShowLog(true)}
                        className="bg-[#2c3e50] text-white text-[10px] uppercase font-bold px-3 py-1.5 rounded-t-lg shadow-lg flex items-center gap-1"
                     >
                        <BarChart3 size={12} /> Log
                     </button>
                </div>
            )}

            {/* AI Button Tab */}
            {activePlayer.isHuman && !aiAdvice && (
                <div className="absolute -top-8 left-4">
                     <button 
                        onClick={getAiHelp}
                        disabled={isAiThinking}
                        className="bg-purple-600 text-white text-[10px] uppercase font-bold px-3 py-1.5 rounded-t-lg shadow-lg flex items-center gap-1 hover:bg-purple-500 transition-colors"
                     >
                        {isAiThinking ? '...' : <><BrainCircuit size={12} /> AI</>}
                     </button>
                </div>
            )}

            <PlayerPanel 
                player={activePlayer} 
                isCurrent={true} 
                gameState={gameState}
                onTileSelect={setSelectedTile}
                selectedTile={selectedTile}
                buyCart={buyCart}
                onClearCart={() => setBuyCart({0:0, 1:0, 2:0, 3:0, 4:0, 5:0, 6:0})}
                onConfirmBuy={confirmBuy}
                mergerState={mergerSelection}
                setMergerState={setMergerSelection}
                onConfirmMerger={handleMergerDecision}
            />
        </div>

    </div>
  );
};

export default App;