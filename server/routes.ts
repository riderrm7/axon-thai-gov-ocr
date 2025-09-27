import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import multer from "multer";
import path from "path";
import fs from "fs";
import { processDocument } from "./ocr/orchestrator";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, PNG, and JPG files are allowed.'));
    }
  }
});

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads', { recursive: true });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check route
  app.get("/api/health", (req, res) => {
    return res.json({ message: "Server is running" });
  });

  // Upload and process document
  app.post("/api/documents/upload", upload.single('document'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const docId = randomUUID();
      const filename = req.file.originalname;
      const filepath = req.file.path;
      const mimetype = req.file.mimetype;

      // Initialize processing status
      await storage.updateProcessingStatus(docId, {
        status: 'uploading',
        current_round: 0,
        accuracy: 0,
        message: 'File uploaded successfully, preparing for processing...'
      });

      // Start processing in background
      processDocument(docId, filepath, filename, mimetype)
        .then(async (result) => {
          await storage.saveDocument(result);
          await storage.updateProcessingStatus(docId, {
            status: 'completed',
            current_round: result.rounds_completed,
            accuracy: result.final_accuracy,
            message: 'Document processing completed successfully'
          });
        })
        .catch(async (error) => {
          console.error('Document processing failed:', error);
          await storage.updateProcessingStatus(docId, {
            status: 'error',
            current_round: 0,
            accuracy: 0,
            message: `Processing failed: ${error.message}`
          });
        });

      return res.json({ 
        doc_id: docId,
        filename,
        message: 'File uploaded successfully, processing started' 
      });

    } catch (error) {
      console.error('Upload error:', error);
      return res.status(500).json({ error: 'Upload failed' });
    }
  });

  // Get processing status
  app.get("/api/documents/:docId/status", async (req, res) => {
    try {
      const { docId } = req.params;
      const status = await storage.getProcessingStatus(docId);
      
      if (!status) {
        return res.status(404).json({ error: 'Document not found' });
      }

      return res.json(status);
    } catch (error) {
      console.error('Status check error:', error);
      return res.status(500).json({ error: 'Failed to get status' });
    }
  });

  // Get processed document result
  app.get("/api/documents/:docId", async (req, res) => {
    try {
      const { docId } = req.params;
      const document = await storage.getDocument(docId);
      
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      return res.json(document);
    } catch (error) {
      console.error('Document retrieval error:', error);
      return res.status(500).json({ error: 'Failed to retrieve document' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
