import { type DocumentProcessResult, type ProcessingStatus } from "@shared/schema";
import { randomUUID } from "crypto";

// Storage interface for Thai Government OCR system
export interface IStorage {
  getDocument(id: string): Promise<DocumentProcessResult | undefined>;
  saveDocument(result: DocumentProcessResult): Promise<DocumentProcessResult>;
  updateProcessingStatus(docId: string, status: ProcessingStatus): Promise<void>;
  getProcessingStatus(docId: string): Promise<ProcessingStatus | undefined>;
}

export class MemStorage implements IStorage {
  private documents: Map<string, DocumentProcessResult>;
  private processingStatuses: Map<string, ProcessingStatus>;

  constructor() {
    this.documents = new Map();
    this.processingStatuses = new Map();
  }

  async getDocument(id: string): Promise<DocumentProcessResult | undefined> {
    return this.documents.get(id);
  }

  async saveDocument(result: DocumentProcessResult): Promise<DocumentProcessResult> {
    this.documents.set(result.doc_id, result);
    return result;
  }

  async updateProcessingStatus(docId: string, status: ProcessingStatus): Promise<void> {
    this.processingStatuses.set(docId, status);
  }

  async getProcessingStatus(docId: string): Promise<ProcessingStatus | undefined> {
    return this.processingStatuses.get(docId);
  }
}

export const storage = new MemStorage();
