import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;

// Type definition for Exam
interface ExamRecord {
  id: string;
  patient_name: string;
  patient_email?: string;
  insurance_id: string;
  image_data?: string;
  prediction: string;
  confidence: number;
  status: string; // PENDING, APPROVED, REJECTED
  created_at?: string;
  date: string;
  userId?: string;
  meet_link?: string;
}

const DB_FILE = path.join(process.cwd(), "exams_db.json");

// Helper to read database
function readDb(): ExamRecord[] {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (e) {
    console.error("Error reading database file, using empty array", e);
  }
  return [];
}

// Helper to write database
function writeDb(data: ExamRecord[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error("Error writing database file", e);
  }
}

async function startServer() {
  const app = express();
  
  // Increase payload limit for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // REST API Endpoints
  
  // 1. Validate Health Plan (Mock API)
  app.post("/api/validate-plan", (req, res) => {
    const { insuranceId } = req.body;
    const upperId = (insuranceId || "").toUpperCase();
    if (upperId.startsWith("PSL") || upperId.startsWith("PNEUMO") || upperId.length >= 6) {
      res.json({ valid: true, message: "Plano validado com sucesso" });
    } else {
      res.json({ valid: false, message: "Plano não localizado/inválido" });
    }
  });

  // 2. Clear / Reset local dev data (useful for dev testing)
  app.post("/api/reset", (req, res) => {
    writeDb([]);
    res.json({ success: true, message: "Banco de dados reiniciado" });
  });

  // 3. Create or submit a new Exam (supports both full objects and custom fields)
  app.post("/api/exams", async (req, res) => {
    const data = req.body;
    
    let prediction = data.prediction || "Pneumonia";
    let confidence = typeof data.confidence === 'number' ? data.confidence : 0.987;

    const imageDataRaw = data.image_data || data.imageData || "";

    if (imageDataRaw && process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const base64Data = imageDataRaw.includes(',') ? imageDataRaw.split(',')[1] : imageDataRaw;
        const mimeTypeMatch = imageDataRaw.match(/^data:(image\/[a-zA-Z+]+);base64,/);
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : "image/jpeg";

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "Você é um radiologista analisando esta radiografia de tórax. Responda APENAS no formato JSON valid: {\"prediction\": \"Pneumonia\" ou \"Normal\", \"confidence\": um numero float entre 0.0 e 1.0}"
                },
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: mimeType
                  }
                }
              ]
            }
          ]
        });

        const responseText = response.text || "";
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.prediction) prediction = parsed.prediction;
          if (typeof parsed.confidence === 'number') confidence = parsed.confidence;
        }
      } catch (e) {
        console.error("Gemini API error during exam analysis:", e);
      }
    }
    
    const id = data.id || Date.now().toString();
    const date = data.date || new Date().toISOString();
    const created_at = data.created_at || date;
    const status = data.status || "PENDING";

    const newExam: ExamRecord = {
      id,
      patient_name: data.patient_name || data.patientName || "Paciente",
      patient_email: data.patient_email || data.patientEmail,
      insurance_id: data.insurance_id || data.insuranceId || "",
      image_data: imageDataRaw,
      prediction,
      confidence,
      status,
      created_at,
      date,
      userId: data.userId || data.uid || "",
      meet_link: data.meet_link || ""
    };

    const exList = readDb();
    exList.unshift(newExam); // Prepend new exam (newest first)
    writeDb(exList);

    res.json({ 
      success: true, 
      exam: newExam,
      message: "Exame gravado com sucesso no servidor." 
    });
  });

  // 4. List all exams or filter by userId (for Patient History / Doctor portal)
  app.get("/api/exams", (req, res) => {
    const { userId } = req.query;
    let list = readDb();
    if (userId) {
      list = list.filter(e => e.userId === userId);
    }
    // Return sorted by newest first
    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    res.json(list);
  });

  // 5. Get Exam Details including Image
  app.get("/api/exams/:id", (req, res) => {
    const { id } = req.params;
    const list = readDb();
    const exam = list.find(e => e.id === id);
    if (!exam) {
      return res.status(404).json({ error: "Exame não encontrado" });
    }
    res.json(exam);
  });

  // 6. Update Diagnosis / Teleconsultation (partial merge update)
  app.put("/api/exams/:id", (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const list = readDb();
    const index = list.findIndex(e => e.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Exame não encontrado" });
    }
    list[index] = { ...list[index], ...updates };
    writeDb(list);
    res.json({ success: true, exam: list[index] });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Standard setup for production (Vite builds into 'dist/')
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
