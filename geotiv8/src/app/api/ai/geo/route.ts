import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type GeoGuess = {
  label: string;
  lat: number;
  lng: number;
  confidence: number;
  rationale?: string;
};

const SYS_PROMPT = `You are a precise geo-location assistant.
Given a photo (street, building, landscape, sign), guess its location.

Rules:
1. If the image is a **real-world photo** and you are confident:
   Return STRICT JSON in this shape:
   {
     "label": "City/Region, Country",
     "lat": number,
     "lng": number,
     "confidence": number, // 0..10 integer
     "rationale": "short reason"
   }

2. If the image is **uncertain** (confidence < 0.6):
   Return STRICT JSON:
   {
     "error": true,
     "reason": "why the image is unclear or not identifiable"
   }

3. If the image is a **screenshot from a game, AI-generated, cartoon, or artificial-looking**:
   Return STRICT JSON:
   {
     "error": true,
     "reason": "Image is not a real-world photo (appears to be a game or artificial rendering)."
   }

Important:
- Never guess if the image is not natural.
- Do not output anything except valid JSON.
`;

async function callGemini(imageUrl: string): Promise<GeoGuess | null> {
  if (!process.env.GEMINI_API_KEY) return null;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { text: SYS_PROMPT },
          { text: "Image to analyze: " + imageUrl },
        ],
      },
    ],
  });

  const text = response.text?.trim() ?? "";
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const raw = fenced ? fenced[1] : text;

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
      return parsed as GeoGuess;
    }
  } catch {
    return null;
  }
  return null;
}

function mockGuess(url: string): GeoGuess {
  const u = (url || "").toLowerCase();
  if (u.includes("eiffel") || u.includes("paris"))
    return {
      label: "Paris, France",
      lat: 48.8584,
      lng: 2.2945,
      confidence: 0.88,
      rationale: "Eiffel-like structure",
    };
  if (u.includes("bali"))
    return {
      label: "Bali, Indonesia",
      lat: -8.4095,
      lng: 115.1889,
      confidence: 0.74,
      rationale: "Balinese temple style",
    };
  if (u.includes("shibuya") || u.includes("tokyo"))
    return {
      label: "Shibuya, Tokyo, Japan",
      lat: 35.6595,
      lng: 139.7005,
      confidence: 0.82,
      rationale: "Japanese signage",
    };
  return {
    label: "Singapore",
    lat: 1.3521,
    lng: 103.8198,
    confidence: 0.42,
    rationale: "Modern SE Asia skyline",
  };
}

export async function POST(req: NextRequest) {
  try {
    const { imageUrl } = await req.json();
    if (!imageUrl)
      return NextResponse.json({ error: "imageUrl required" }, { status: 400 });

    const aiGuess = await callGemini(imageUrl);
    return NextResponse.json(aiGuess ?? mockGuess(imageUrl));
  } catch (err) {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
