import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY || "";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  groundingLinks?: { uri: string; title: string; placeId?: string }[];
  markers?: { id: string; position: { lat: number; lng: number }; title: string }[];
}

export async function sendMessage(
  message: string,
  history: ChatMessage[],
  location?: { lat: number; lng: number }
) {
  const ai = new GoogleGenAI({ apiKey });
  
  const systemInstruction = `Sen bir harita asistanısın. Kullanıcının konumunu ve harita verilerini kullanarak yardımcı olursun.
  - Eğer kullanıcı belirli bir şehirdeki yerleri soruyorsa (örn: "Ankara'daki eczaneler"), sadece o şehirdeki yerleri göster.
  - Google Maps grounding verilerini kullanırken, yerlerin başlıklarının (title) spesifik olduğundan emin ol.
  - Yanıtların her zaman Türkçe olsun.
  - Her zaman kullanıcıya ne bulduğun hakkında kısa bir metin yanıtı ver.`;

  const contents = history.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  }));
  
  contents.push({
    role: "user",
    parts: [{ text: message }]
  });

  const config: any = {
    systemInstruction,
    tools: [{ googleMaps: {} }, { googleSearch: {} }],
  };

  if (location) {
    config.toolConfig = {
      retrievalConfig: {
        latLng: {
          latitude: location.lat,
          longitude: location.lng
        }
      }
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents,
      config,
    });

    console.log("Gemini API Call successful");

    let text = "";
    if (response.candidates?.[0]?.content?.parts) {
      const textPart = response.candidates[0].content.parts.find(p => p.text);
      if (textPart) {
        text = textPart.text || "";
      }
    }

    if (!text && response.text) {
      text = response.text;
    }

    if (!text) {
      text = "Üzgünüm, bu isteği şu an işleyemiyorum. Lütfen farklı bir şekilde sormayı deneyin.";
    }

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    const groundingLinks: { uri: string; title: string; placeId?: string }[] = [];
    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web) {
          groundingLinks.push({ uri: chunk.web.uri, title: chunk.web.title });
        } else if (chunk.maps) {
          // Try to extract place_id from URI if present
          let placeId: string | undefined;
          try {
            const url = new URL(chunk.maps.uri);
            placeId = url.searchParams.get('q')?.split('place_id:')[1];
          } catch (e) {
            // Ignore URL parsing errors
          }
          groundingLinks.push({ uri: chunk.maps.uri, title: chunk.maps.title, placeId });
        }
      });
    }

    return { text, groundingLinks, markers: [] };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export async function summarizeReviews(placeName: string, reviews: string[]) {
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Aşağıdaki yorumları analiz et ve "${placeName}" mekanı için "Burada en çok ne beğeniliyor?" sorusuna kısa, öz ve ilgi çekici bir özet hazırla. Maddeler halinde en çok beğenilen 3-4 özelliği belirt.
  
  Yorumlar:
  ${reviews.join("\n\n")}
  
  Yanıtın Türkçe olsun.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    return response.text || "Yorum özeti oluşturulamadı.";
  } catch (error) {
    console.error("Summarization Error:", error);
    return "Yorumlar özetlenirken bir hata oluştu.";
  }
}
