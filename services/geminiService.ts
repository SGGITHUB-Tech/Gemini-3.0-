import { GoogleGenAI } from "@google/genai";
import { GenerationParams, EditParams, PLATFORMS } from "../types";

// Helper to remove data URL prefix if present for API usage
const stripBase64Header = (base64Str: string): string => {
  return base64Str.replace(/^data:image\/\w+;base64,/, "");
};

// Helper to determine mime type
const getMimeType = (base64Str: string): string => {
    const match = base64Str.match(/^data:(image\/\w+);base64,/);
    return match ? match[1] : 'image/png';
};

export const generateVideoCover = async (params: GenerationParams): Promise<string> => {
  const { apiKey, mainTitle, subTitle, platform, mainImageBase64, styleImageBase64, customPrompt, styleTags } = params;

  if (!apiKey) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey });
  const selectedPlatform = PLATFORMS.find(p => p.id === platform);
  
  // Construct the prompt
  let promptText = `Generate a photorealistic, 4K quality video cover image for ${selectedPlatform?.name} (${selectedPlatform?.ratio} aspect ratio).
  
  Content Requirements:
  - Main Title Text (MUST be legible and prominent): "${mainTitle}"
  - Subtitle Text: "${subTitle}"
  - Platform Style: Fits the aesthetic of ${selectedPlatform?.name}.
  - Visual Style: ${styleTags.join(', ')}.
  - Additional Instructions: ${customPrompt}
  
  Technical Requirements:
  - High resolution, professional photography style. NO AI slime or artifacts.
  - Realistic lighting and textures.
  - Text must be rendered accurately in Chinese characters.
  - Composition should respect the ${selectedPlatform?.ratio} aspect ratio.
  `;

  if (mainImageBase64) {
    promptText += "\n- Use the first image provided as the MAIN SUBJECT. Keep the person's likeness.";
  }
  if (styleImageBase64) {
    promptText += "\n- Use the second image provided as a STYLE REFERENCE (color palette, layout, vibe).";
  }

  const parts: any[] = [];
  
  // Add images to parts if they exist
  if (mainImageBase64) {
    parts.push({
      inlineData: {
        data: stripBase64Header(mainImageBase64),
        mimeType: getMimeType(mainImageBase64)
      }
    });
  }
  
  if (styleImageBase64) {
    parts.push({
      inlineData: {
        data: stripBase64Header(styleImageBase64),
        mimeType: getMimeType(styleImageBase64)
      }
    });
  }

  // Add text prompt
  parts.push({ text: promptText });

  try {
    // Using gemini-3-pro-image-preview for high quality generation with text
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: parts
      },
      config: {
        imageConfig: {
            aspectRatio: selectedPlatform?.ratio as any || "1:1",
            imageSize: "2K" // Requesting high quality
        }
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image generated.");
  } catch (error: any) {
    console.error("Generation Error:", error);
    throw new Error(error.message || "Failed to generate image.");
  }
};

export const editVideoCover = async (params: EditParams): Promise<string> => {
    const { apiKey, imageBase64, instruction } = params;

    if (!apiKey) throw new Error("API Key is missing");
    
    const ai = new GoogleGenAI({ apiKey });

    // Using gemini-2.5-flash-image for fast editing/modifications as requested
    // Note: 2.5 flash image is excellent for image-to-image tasks
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: stripBase64Header(imageBase64),
                            mimeType: getMimeType(imageBase64)
                        }
                    },
                    {
                        text: `Edit this image based on the following instruction. Maintain the original aspect ratio and high quality. Instruction: ${instruction}`
                    }
                ]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }

        throw new Error("No edited image returned.");

    } catch (error: any) {
        console.error("Editing Error:", error);
        throw new Error(error.message || "Failed to edit image.");
    }
}
