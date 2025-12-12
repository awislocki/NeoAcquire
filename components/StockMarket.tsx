import React from 'react';
import { GameState, CorpId, Corporation } from '../types';

interface StockMarketProps {
  gameState: GameState;
  onBuy: (corpId: CorpId) => void;
  canBuy: boolean;
  cart: Record<CorpId, number>;
}

const StockMarket: React.FC<StockMarketProps> = ({ gameState, onBuy, canBuy, cart }) => {
  return (
    <div className="w-full bg-[#d8d1c0] border-b border-[#beb5a1] py-3 shrink-0 relative shadow-inner">
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB65LWWGMrnH7SwD_pQbD7U2dPgHjU1c1k7Ff7W99Cd8jhLC_A_EXxqQzG7WKlKB-OhuTCCZkUKvRvIDzLeHtXGHuP6n3bkLeCE_-ea_ZGuyr8vFEd-jGLlLthY8YkKkKgBfZSYHE96tpkWJMYw1FD8oKItFc198fb2BxnDCdi1rm6z2wBZ_3XMsz66Nwa7Ul4J1yZ1dmmjq-PVxDDmpPZvlf1_jlyKtCaEZjPaQ9MgKbxGZ5aBped4Toc0oTFGAD5idRV10YTUSIY')"}}></div>
      
      <div className="flex gap-3 px-4 overflow-x-auto no-scrollbar snap-x relative z-10">
      {(Object.values(gameState.corporations) as Corporation[]).map((corp) => {
        const inCart = cart[corp.id] || 0;
        return (
          <div
            key={corp.id}
            onClick={() => canBuy && corp.status === 'active' && corp.availableStock > 0 && onBuy(corp.id)}
            className={`
              flex flex-col min-w-[110px] shrink-0 bg-[#fbf9f3] rounded-sm p-0 border-2 shadow-retro-card snap-start overflow-hidden transition-transform
              ${canBuy && corp.status === 'active' ? 'cursor-pointer active:scale-95' : 'opacity-80'}
              ${inCart > 0 ? 'border-primary ring-2 ring-primary ring-offset-1' : 'border-slate-300'}
            `}
          >
            <div className={`${corp.color} h-1.5 w-full`}></div>
            <div className="p-2.5 relative">
              <span className="text-[11px] uppercase font-retro tracking-wider text-slate-500 block mb-1">{corp.name}</span>
              <div className="flex items-end justify-between">
                <span className="text-lg font-bold font-mono text-slate-800">${corp.price}</span>
                <div className="flex flex-col items-end">
                     <span className="text-[10px] bg-slate-200 border border-slate-300 px-1.5 py-0.5 rounded-sm font-bold text-slate-600 font-mono mb-1">{corp.availableStock}</span>
                     {corp.size > 0 && <span className="text-[9px] text-slate-400 font-mono">Size {corp.size}</span>}
                </div>
              </div>
              
              {/* Cart Badge */}
              {inCart > 0 && (
                <div className="absolute top-1 right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full shadow-sm">
                    {inCart}
                </div>
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
};

export default StockMarket;