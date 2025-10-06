import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const callImageEditingAPI = async (base64Image: string, mimeType: string, prompt: string): Promise<string> => {
     try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64Image,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });
        
        if (response.candidates && response.candidates.length > 0) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    const base64EditedImage = part.inlineData.data;
                    const imageMimeType = part.inlineData.mimeType;
                    return `data:${imageMimeType};base64,${base64EditedImage}`;
                }
            }
        }
        
        throw new Error("No image found in the response from the AI model.");

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        // More specific error for safety issues
        if (error.toString().includes('SAFETY')) {
             throw new Error("The request was blocked due to safety concerns. Please try a different image or prompt.");
        }
        throw new Error("Failed to process the image with the AI model. Please try again.");
    }
};


export const removeBackground = async (base64Image: string, mimeType: string): Promise<string> => {
    const prompt = 'Your task is to isolate the main subject from the background. The output MUST be a PNG image with a fully transparent background (alpha channel). Do not add any color or elements to the background. The subject\'s edges should be clean and precise. Output only the processed image data.';
    return callImageEditingAPI(base64Image, mimeType, prompt);
};

export const editImage = async (base64Image: string, mimeType: string, prompt: string): Promise<string> => {
    return callImageEditingAPI(base64Image, mimeType, prompt);
};