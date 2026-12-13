import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_NAME, DEFAULT_GEMINI_CONFIG } from '../constants';

// Initialize the Gemini client lazily to prevent crashes on module load
let aiClient: GoogleGenAI | null = null;

const getAiClient = () => {
    if (!aiClient) {
        // CRITICAL: API Key must come strictly from process.env.API_KEY
        // We check if it exists before initializing to provide a clear error or handle it gracefully
        // Note: In Vite, process.env.API_KEY is replaced by the actual value string.
        const apiKey = process.env.API_KEY;
        
        // If apiKey is undefined or empty, we cannot initialize the client.
        // We throw an error that can be caught by the calling function.
        if (!apiKey) {
             throw new Error("Gemini API Key is missing.");
        }
        
        aiClient = new GoogleGenAI({ apiKey });
    }
    return aiClient;
};

/**
 * Streams content from the Gemini model.
 * @param prompt The user's input message.
 * @param systemInstruction Optional system instructions for the model context.
 * @param onChunk Callback function triggered whenever a text chunk is received.
 */
export const streamGeminiResponse = async (
  prompt: string,
  systemInstruction: string,
  onChunk: (text: string) => void
): Promise<void> => {
  try {
    // Get the client instance safely
    const ai = getAiClient();

    const responseStream = await ai.models.generateContentStream({
      model: GEMINI_MODEL_NAME,
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      config: {
        systemInstruction: systemInstruction,
        temperature: DEFAULT_GEMINI_CONFIG.temperature,
        topK: DEFAULT_GEMINI_CONFIG.topK,
        topP: DEFAULT_GEMINI_CONFIG.topP,
      },
    });

    for await (const chunk of responseStream) {
      // Extract text from the chunk safely
      const chunkText = chunk.text;
      if (chunkText) {
        onChunk(chunkText);
      }
    }
  } catch (error) {
    console.error('Gemini Stream Error:', error);
    throw error;
  }
};