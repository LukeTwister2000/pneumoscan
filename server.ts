import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;

// In-memory database for simplicity to keep the app lightweight
interface ExamRecord {
  id: number;
  patient_name: string;
  insurance_id: string;
  image_data: string;
  prediction: string;
  confidence: number;
  status: string;
  created_at: string;
  zoom_link?: string;
}

let exams: ExamRecord[] = [];
let nextId = 1;

async function startServer() {
  const app = express();
  
  // Increase payload limit for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // REST API Endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", db: process.env.DATABASE_URL });
  });
  
  // 1. Validate Health Plan (Mock API)
  app.post("/api/validate-plan", (req, res) => {
    const { insuranceId } = req.body;
    // Mock Validation: ANY plan starting with 'PSL' or 'PNEUMO' is valid
    const upperId = (insuranceId || "").toUpperCase();
    if (upperId.startsWith("PSL") || upperId.startsWith("PNEUMO") || upperId.length >= 6) {
      res.json({ valid: true, message: "Plano validado com sucesso" });
    } else {
      res.json({ valid: false, message: "Plano não localizado/inválido" });
    }
  });

  // 2. Upload and Analyze Exam (Mock AI behavior)
  app.post("/api/exams", (req, res) => {
    const { patientName, insuranceId, imageData } = req.body;
    
    // Simulação exata baseada no notebook Python fornecido
    const prediction = "Pneumonia";
    const confidence = 0.987; // 98.7% de confiança conforme notebook

    const newExam: ExamRecord = {
      id: nextId++,
      patient_name: patientName,
      insurance_id: insuranceId,
      image_data: imageData,
      prediction,
      confidence,
      status: 'PENDING',
      created_at: new Date().toISOString()
    };

    // Store in memory
    exams.push(newExam);

    res.json({ 
      success: true, 
      examId: newExam.id,
      message: "Exame em processamento pela IA e enviado ao médico." 
    });
  });

  // 3. List Exams for Doctor Dashboard
  app.get("/api/exams", (req, res) => {
    // Return sorted by newest first, without large image data to save bandwidth
    const list = exams.map(e => ({
      ...e,
      image_data: undefined 
    })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(list);
  });

  // 3b. List patient exams
  app.get("/api/patient/exams", (req, res) => {
    const { name, insuranceId } = req.query;
    if (!name || !insuranceId) return res.json([]);
    const n = String(name).toLowerCase().trim();
    const iId = String(insuranceId).toLowerCase().trim();
    const list = exams.filter(e => 
      e.patient_name.toLowerCase().trim() === n &&
      e.insurance_id.toLowerCase().trim() === iId
    ).map(e => ({ ...e, image_data: undefined })).sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(list);
  });

  // 4. Get Exam Details including Image
  app.get("/api/exams/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const exam = exams.find(e => e.id === id);
    if (!exam) {
      return res.status(404).json({ error: "Exame não encontrado" });
    }
    res.json(exam);
  });

  // 5. Update Diagnosis / Teleconsultation
  app.put("/api/exams/:id/status", (req, res) => {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const examIndex = exams.findIndex(e => e.id === id);
    if (examIndex === -1) {
      return res.status(404).json({ error: "Erro ao atualizar status" });
    }
    exams[examIndex].status = status;
    if (status === 'APPROVED') {
      exams[examIndex].zoom_link = `https://zoom.us/j/${Math.floor(1000000000 + Math.random() * 9000000000)}?pwd=TELEMEDICINA123`;
    }
    res.json({ success: true, zoom_link: exams[examIndex].zoom_link });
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
