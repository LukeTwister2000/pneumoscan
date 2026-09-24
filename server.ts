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

let users: Record<string, { role: string; email: string }> = {};
let followUps: any[] = [];
let nextFollowUpId = 1;

import { dbSql } from "./src/db/index.js";
import { users as usersSchema, followUps as followUpsSchema } from "./src/db/schema.js";
import { eq } from "drizzle-orm";

async function startServer() {
  const app = express();
  
  // Increase payload limit for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // 0. Users API
  app.get("/api/users/:uid", async (req, res) => {
    try {
      if (process.env.DATABASE_URL) {
        const result = await dbSql.select().from(usersSchema).where(eq(usersSchema.id, req.params.uid));
        if (result && result.length > 0) {
          return res.json(result[0]);
        }
      }
    } catch (e: any) {
      console.warn("DB users select error, falling back to memory:", e.message);
    }
    const memUser = users[req.params.uid];
    if (memUser) {
      return res.json({ id: req.params.uid, ...memUser });
    }
    res.status(404).json({ error: "User not found" });
  });

  app.post("/api/users/:uid", async (req, res) => {
    const { role, email } = req.body;
    const uid = req.params.uid;
    users[uid] = { role, email };
    try {
      if (process.env.DATABASE_URL) {
        const existing = await dbSql.select().from(usersSchema).where(eq(usersSchema.id, uid));
        if (existing && existing.length > 0) {
           await dbSql.update(usersSchema).set({ role, email }).where(eq(usersSchema.id, uid));
        } else {
           await dbSql.insert(usersSchema).values({ id: uid, role, email });
        }
      }
    } catch (e: any) {
      console.warn("DB users write error, saved in memory:", e.message);
    }
    res.json({ success: true });
  });

  // Follow Ups API
  app.post("/api/follow_ups", async (req, res) => {
    const newFollowUp = {
      id: nextFollowUpId++,
      patientId: req.body.patientId,
      patientName: req.body.patientName,
      doctorId: req.body.doctorId,
      examId: req.body.examId,
      scheduledDate: new Date(req.body.scheduledDate),
      severity: req.body.severity,
      status: req.body.status || 'scheduled',
      calendarEventId: req.body.calendarEventId,
      createdAt: new Date()
    };
    followUps.push(newFollowUp);
    try {
      if (process.env.DATABASE_URL) {
        const result = await dbSql.insert(followUpsSchema).values({
          patientId: req.body.patientId,
          patientName: req.body.patientName,
          doctorId: req.body.doctorId,
          examId: req.body.examId,
          scheduledDate: new Date(req.body.scheduledDate),
          severity: req.body.severity,
          status: req.body.status || 'scheduled',
          calendarEventId: req.body.calendarEventId
        }).returning();
        if (result && result.length > 0) {
          return res.json({ success: true, followUp: result[0] });
        }
      }
    } catch (e: any) {
      console.warn("DB follow_ups write error, saved in memory:", e.message);
    }
    res.json({ success: true, followUp: newFollowUp });
  });

  app.get("/api/follow_ups", async (req, res) => {
    try {
      if (process.env.DATABASE_URL) {
        const { patientId } = req.query;
        if (patientId) {
          const result = await dbSql.select().from(followUpsSchema).where(eq(followUpsSchema.patientId, String(patientId)));
          return res.json(result);
        } else {
          const result = await dbSql.select().from(followUpsSchema);
          return res.json(result);
        }
      }
    } catch (e: any) {
      console.warn("DB follow_ups select error, falling back to memory:", e.message);
    }
    const { patientId } = req.query;
    if (patientId) {
      return res.json(followUps.filter(f => f.patientId === String(patientId)));
    }
    res.json(followUps);
  });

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

  // 1b. NVIDIA AI Simulation Engine Inference Endpoint (app.python mirror)
  app.post("/api/nvidia-simulation/inference", (req, res) => {
    const { preset = 'bacterial', patientName = 'Paciente Padrão', insuranceId = '982-35811-00' } = req.body;
    
    let label = "Tecido Pulmonar Saudável";
    let confidence = 0.985;
    let parecer = "Análise de Alta Resolução via NVIDIA Clara & ResNet50V2. Tecido pulmonar homogêneo e campos pleuropulmonares limpos com 98.50% de certeza.";

    if (preset === 'bacterial') {
      label = "Pneumonia Detectada (Infiltrado Suspeito)";
      confidence = 0.964;
      parecer = "[NVIDIA CLARA ENGINE] Alta concentração de fluido intra-alveolar mapeado nos lobos inferiores com 96.40% de certeza. Radiopacidade densa com broncogramas aéreos visíveis. Parâmetros biomédicos processados de forma assíncrona por aceleradores de borda TensorRT.";
    } else if (preset === 'viral') {
      label = "Pneumonia Detectada (Infiltrado Suspeito)";
      confidence = 0.918;
      parecer = "Análise de Alta Resolução via NVIDIA Clara & ResNet50V2. Identificou-se padrão de opacidade alveolar e vidro fosco bilateral com 91.80% de certeza. Sugere-se isolamento e confirmação laboratorial.";
    } else if (preset === 'tuberculosis') {
      label = "Tuberculose Pulmonar (Infiltrado/Cavitação Apical)";
      confidence = 0.972;
      parecer = "[NVIDIA CLARA ENGINE] Lesão fibro-cavitária com micronódulos sugestiva de Tuberculose ativa mapeada em ápice pulmonar superior com 97.20% de certeza. Padrão compatível com a base Alexsander Lindolfo (2.850 amostras TB). Recomenda-se pesquisa de BAAR no escarro e TRM-TB.";
    }

    res.json({
      success: true,
      patientName,
      insuranceId,
      label,
      confidence,
      parecer,
      technology: "NVIDIA BioNeMo / ResNet50V2 Hybrid Core",
      metrics: {
        inferenceTimeMs: 24.2,
        accelerator: "NVIDIA Clara Edge TensorRT",
        precision: "FP16 Tensor Cores",
        pdiFilter: "Bilateral Seletivo + CLAHE Anatômico (8x8, clip 3.5)"
      }
    });
  });

  // 1c. Kaggle Dataset Metadata & Integration Endpoint
  app.get("/api/kaggle-dataset", (req, res) => {
    res.json({
      success: true,
      datasetId: "alexsanderlindolfo/raio-x-de-doenas-pulmonares-completo",
      author: "Alexsander Lindolfo",
      description: "Base radiológica completa de doenças pulmonares para suporte ao diagnóstico assistido por computador.",
      statistics: {
        totalImages: 9626,
        classes: {
          NORMAL: 3791,
          PNEUMONIA: 2985,
          TUBERCULOSE: 2850
        }
      },
      pythonSnippet: 'import kagglehub\npath = kagglehub.dataset_download("alexsanderlindolfo/raio-x-de-doenas-pulmonares-completo")\nprint("Path to dataset files:", path)'
    });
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
