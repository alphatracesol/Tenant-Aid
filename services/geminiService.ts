
import { GoogleGenAI, Modality, GenerateContentResponse, Chat } from "@google/genai";
import { fileToBase64 } from "../utils/fileUtils";
import { decode, decodeAudioData } from "../utils/audioUtils";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// --- Text Generation ---
export const generateChatResponse = async (prompt: string, history: { role: string; parts: { text: string }[] }[]): Promise<string> => {
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    history: history
  });
  const response = await chat.sendMessage({ message: prompt });
  return response.text;
};

export const generateLowLatencyResponse = async (prompt: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-flash-lite-latest',
    contents: [{ parts: [{text: prompt}] }]
  });
  return response.text;
};


// --- Image Analysis ---
export const analyzeImage = async (prompt: string, imageFile: File): Promise<string> => {
  const base64Image = await fileToBase64(imageFile);
  const imagePart = {
    inlineData: {
      mimeType: imageFile.type,
      data: base64Image,
    },
  };
  const textPart = { text: prompt };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] }
  });

  return response.text;
};


// --- Text-to-Speech ---
let audioContext: AudioContext | null = null;
const getAudioContext = () => {
    if (!audioContext) {
        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    }
    return audioContext;
};

export const generateSpeech = async (text: string): Promise<void> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Say: ${text}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("No audio data received from API.");
        }

        const ctx = getAudioContext();
        const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
        
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
    } catch (error) {
        console.error("Error generating speech:", error);
    }
};

// --- Main Workflow Document Generation ---
export const generateDiscoveryDocument = async (prompt: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: [{ parts: [{text: prompt}] }],
    config: {
      systemInstruction: `You are an expert legal assistant specializing in California tenant-landlord discovery matters. Your purpose is to help users draft and respond to discovery requests.
- All guidance must comply with California Code of Civil Procedure (CCP).
- All propounded discovery must follow approved forms and formats under California law.
- All responses to discovery must comply with statutory deadlines and requirements.
- Responses must be verified under penalty of perjury per CCP §2015.5.
- Generate documents in clean, well-structured Markdown format.
- ALWAYS end the response with a placeholder for verification:
---
**VERIFICATION**

I, [YOUR NAME], declare as follows:

I am the [Plaintiff/Defendant] in this action. I have read the foregoing [DOCUMENT TITLE] and know its contents. I declare that the foregoing is true of my own knowledge, except as to those matters stated on information and belief, and as to those matters, I believe them to be true.

I declare under penalty of perjury under the laws of the State of California that the foregoing is true and correct.

Executed on [DATE] at [CITY, STATE].

______________________________
[YOUR NAME]`,
    }
  });
  return response.text;
}