import { GoogleGenAI } from "@google/genai";
import { GameState, CorpId } from "../types";
import { ROW_LABELS } from "../constants";

const getGeminiClient = () => {
    if (!process.env.API_KEY) return null;
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getStrategicAdvice = async (gameState: GameState, playerIndex: number): Promise<string> => {
    const client = getGeminiClient();
    if (!client) {
        return "Gemini API Key is missing. Please configure the environment.";
    }

    const player = gameState.players[playerIndex];
    const hand = player.tiles.join(", ");
    const cash = player.cash;
    
    // Summarize Corps
    let corpSummary = "";
    Object.values(gameState.corporations).forEach(c => {
        if (c.size > 0) {
            corpSummary += `- ${c.name} (${c.tier}): Size ${c.size}, Price $${c.price}, Stock Left ${c.availableStock}, User Shares: ${player.stocks[c.id]}\n`;
        }
    });

    const prompt = `
        You are an expert player of the board game Acquire. 
        Current Game State:
        - Player Cash: $${cash}
        - Player Hand: ${hand}
        - Active Corporations:
        ${corpSummary || "None"}
        
        The board is a 9x12 grid (A-I, 1-12).
        
        Analyze the current situation and give brief, high-level strategic advice (max 2 sentences) on what tile to play or what stock to buy. 
        Focus on mergers or starting safe chains. Be decisive.
    `;

    try {
        const response = await client.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text || "Consulting the stars...";
    } catch (error) {
        console.error("Gemini Error:", error);
        return "Strategic systems offline.";
    }
};
