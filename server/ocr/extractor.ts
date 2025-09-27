import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ExtractionResult {
  extracted_text: string;
  confidence: number;
  metadata: {
    language_detected: string;
    document_type: string;
    processing_hints: string[];
  };
}

export async function extractText(
  filepath: string, 
  filename: string, 
  mimetype: string,
  round: number = 1,
  improvements: string[] = []
): Promise<ExtractionResult> {
  try {
    console.log(`Extractor Agent - Round ${round}: Processing ${filename}`);
    
    // Read the file
    const fileBuffer = fs.readFileSync(filepath);
    const base64Image = fileBuffer.toString('base64');
    
    // Determine file format for OpenAI
    let imageFormat = 'jpeg';
    if (mimetype === 'image/png') imageFormat = 'png';
    else if (mimetype === 'application/pdf') imageFormat = 'jpeg'; // PDFs will need conversion
    
    // Build system prompt based on round and improvements
    let systemPrompt = `You are a specialized OCR Extractor Agent for Thai government documents. Your task is to:

1. Extract ALL text content from the document with maximum accuracy
2. Preserve the original Thai script, numbers, and formatting
3. Maintain document structure (headers, paragraphs, tables, lists)
4. Pay special attention to:
   - Thai numerals (๐๑๒๓๔๕๖๗๘๙)
   - Government document formatting
   - Official seals and letterheads
   - Dates and reference numbers
   - Tables and structured data

Return the extracted text in markdown format to preserve structure.`;

    // Add round-specific improvements
    if (round > 1 && improvements.length > 0) {
      systemPrompt += `\n\nROUND ${round} IMPROVEMENTS:\n`;
      improvements.forEach(improvement => {
        systemPrompt += `- ${improvement}\n`;
      });
    }

    // Call OpenAI Vision API
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // Using GPT-4 with vision
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Please extract all text from this Thai government document. This is processing round ${round}.`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/${imageFormat};base64,${base64Image}`,
                detail: "high" // High detail for better OCR accuracy
              }
            }
          ]
        }
      ],
      max_tokens: 4000,
      temperature: 0.1 // Low temperature for consistent OCR output
    });

    const extractedText = response.choices[0]?.message?.content || '';
    
    // Estimate confidence based on content analysis
    const confidence = calculateExtractionConfidence(extractedText, round);
    
    // Detect metadata
    const metadata = {
      language_detected: detectLanguage(extractedText),
      document_type: detectDocumentType(extractedText),
      processing_hints: generateProcessingHints(extractedText, round)
    };

    console.log(`Extractor Agent - Round ${round}: Completed with confidence ${confidence.toFixed(2)}`);
    
    return {
      extracted_text: extractedText,
      confidence: confidence,
      metadata
    };

  } catch (error) {
    console.error(`Extractor Agent - Round ${round}: Error processing ${filename}:`, error);
    throw new Error(`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function calculateExtractionConfidence(text: string, round: number): number {
  // Base confidence starts higher in later rounds
  let confidence = 0.7 + (round - 1) * 0.05;
  
  // Boost confidence based on content indicators
  if (text.includes('หนังสือ') || text.includes('ราชการ')) confidence += 0.1;
  if (text.match(/\d{4}/)) confidence += 0.05; // Has years
  if (text.includes('เรียน') || text.includes('ลงชื่อ')) confidence += 0.05;
  if (text.match(/[๐-๙]/)) confidence += 0.05; // Thai numerals detected
  if (text.length > 100) confidence += 0.05; // Substantial content
  
  // Penalize if content seems incomplete
  if (text.length < 50) confidence -= 0.2;
  if (!text.includes('\n')) confidence -= 0.1; // No line breaks suggest poor structure
  
  return Math.min(Math.max(confidence, 0.1), 0.98); // Cap between 10-98%
}

function detectLanguage(text: string): string {
  const thaiCharCount = (text.match(/[ก-๙]/g) || []).length;
  const totalChars = text.replace(/\s/g, '').length;
  
  if (thaiCharCount / totalChars > 0.5) {
    return 'th';
  }
  return 'mixed';
}

function detectDocumentType(text: string): string {
  if (text.includes('หนังสือราชการ') || text.includes('ราชการ')) {
    return 'government_letter';
  }
  if (text.includes('คำสั่ง')) {
    return 'government_order';
  }
  if (text.includes('ประกาศ')) {
    return 'government_announcement';
  }
  return 'government_document';
}

function generateProcessingHints(text: string, round: number): string[] {
  const hints: string[] = [];
  
  // Generate hints for next round based on current extraction
  if (text.length < 100) hints.push('Increase image resolution');
  if (!text.match(/[๐-๙]/)) hints.push('Enhance Thai numeral recognition');
  if (!text.includes('\n')) hints.push('Improve structure detection');
  if (text.includes('?') || text.includes('□')) hints.push('Clarify unclear characters');
  
  return hints;
}