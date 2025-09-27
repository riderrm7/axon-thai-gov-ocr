// API client for Thai GovDocs OCR backend

export interface UploadResponse {
  doc_id: string;
  filename: string;
  message: string;
}

export interface ProcessingStatusResponse {
  status: 'idle' | 'uploading' | 'extracting' | 'verifying' | 'tuning' | 'completed' | 'error';
  current_round: number;
  accuracy: number;
  message: string;
}

export interface DocumentResult {
  doc_id: string;
  filename: string;
  file_type: string;
  extracted_content: string;
  final_accuracy: number;
  rounds_completed: number;
  target_achieved: boolean;
  processing_rounds: any[];
  metadata: Record<string, any>;
}

class ApiClient {
  private baseUrl = '/api';

  async uploadDocument(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('document', file);
    
    const response = await fetch(`${this.baseUrl}/documents/upload`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }
    
    return response.json();
  }
  
  async getProcessingStatus(docId: string): Promise<ProcessingStatusResponse> {
    const response = await fetch(`${this.baseUrl}/documents/${docId}/status`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get status');
    }
    
    return response.json();
  }
  
  async getDocument(docId: string): Promise<DocumentResult> {
    const response = await fetch(`${this.baseUrl}/documents/${docId}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get document');
    }
    
    return response.json();
  }
  
  async healthCheck(): Promise<{ message: string }> {
    const response = await fetch(`${this.baseUrl}/health`);
    
    if (!response.ok) {
      throw new Error('Health check failed');
    }
    
    return response.json();
  }
}

export const apiClient = new ApiClient();