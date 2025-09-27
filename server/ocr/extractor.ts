import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import pdf2pic from 'pdf2pic';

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
    
    let base64Image: string;
    let imageFormat: string;
    
    // Handle different file types
    if (mimetype === 'application/pdf') {
      // Convert PDF to images for multi-page OCR processing
      const { base64Images, format, pageCount } = await convertPdfToImages(filepath);
      console.log(`Processing PDF with ${pageCount} pages`);
      
      // Process all pages in parallel using Promise.all()
      console.log(`Starting parallel processing of ${pageCount} pages`);
      
      const pagePromises = base64Images.map(async (pageBase64, pageIndex) => {
        console.log(`Extracting text from page ${pageIndex + 1}/${pageCount}`);
        const pageText = await extractTextFromSingleImage(pageBase64, format, filename, round, improvements, pageIndex + 1);
        return {
          pageIndex,
          pageText: pageText.trim()
        };
      });

      // Wait for all pages to complete processing
      const pageResults = await Promise.all(pagePromises);
      
      console.log(`Parallel processing completed for ${pageResults.length} pages`)
      
      // Process results and combine texts
      const pageTexts: string[] = [];
      
      for (const result of pageResults) {
        if (result.pageText) {
          pageTexts.push(`## Page ${result.pageIndex + 1}\n\n${result.pageText}`);
        }
      }
      
      // Ensure we have at least one successful page
      if (pageTexts.length === 0) {
        throw new Error('All pages failed to extract text or returned empty content');
      }
      
      // Combine all page texts
      const combinedText = pageTexts.join('\n\n---\n\n');
      
      // Estimate confidence based on combined content
      const confidence = calculateExtractionConfidence(combinedText, round);
      
      // Detect metadata from combined content
      const metadata = {
        language_detected: detectLanguage(combinedText),
        document_type: detectDocumentType(combinedText),
        processing_hints: generateProcessingHints(combinedText, round),
        page_count: pageCount
      };

      console.log(`Extractor Agent - Round ${round}: Completed PDF with ${pageCount} pages, confidence ${confidence.toFixed(2)}`);
      
      return {
        extracted_text: combinedText,
        confidence: confidence,
        metadata
      };
      
    } else {
      // Handle image files directly
      const fileBuffer = fs.readFileSync(filepath);
      base64Image = fileBuffer.toString('base64');
      imageFormat = mimetype === 'image/png' ? 'png' : 'jpeg';
    }
    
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

    // Validate base64 image before sending to OpenAI
    if (!base64Image || base64Image.length === 0) {
      throw new Error('Invalid base64 image data');
    }
    
    // Ensure valid image format
    if (!['png', 'jpeg'].includes(imageFormat)) {
      throw new Error(`Invalid image format: ${imageFormat}`);
    }
    
    const imageUrl = `data:image/${imageFormat};base64,${base64Image}`;
    console.log(`Sending to OpenAI: image format=${imageFormat}, base64 length=${base64Image.length}`);
    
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
                url: imageUrl,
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

async function convertPdfToImages(pdfPath: string): Promise<{ base64Images: string[], format: string, pageCount: number }> {
  try {
    console.log('Converting PDF to images for multi-page OCR processing...');
    console.log('PDF path:', pdfPath);
    
    // Ensure temp directory exists
    const tempDir = './temp/';
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    // Generate unique filename base for converted images
    const baseFilename = `converted_${Date.now()}`;
    
    // Configure pdf2pic to convert all pages of PDF to PNG files
    const convertOptions = {
      density: 200,                 // Reduced DPI for faster processing while maintaining quality
      saveFilename: baseFilename,   // Base filename
      savePath: tempDir,            // Save path
      format: "png",                // Output format
      // Removed width/height constraints to maintain full resolution at 200 DPI
      // This ensures Thai text remains clear for accurate OCR
    };
    
    console.log('Starting multi-page PDF conversion with options:', convertOptions);
    
    // Convert all pages of PDF (use -1 to convert all pages)
    const converter = pdf2pic.fromPath(pdfPath, convertOptions);
    const results = await converter.bulk(-1); // -1 means all pages
    
    console.log(`PDF conversion completed. Found ${results.length} pages`);
    
    if (!results || results.length === 0) {
      throw new Error('PDF conversion returned no pages');
    }
    
    const base64Images: string[] = [];
    const cleanupPaths: string[] = [];
    
    // Process each converted page
    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      console.log(`Processing page ${i + 1}, result:`, result);
      
      if (!result.path || !fs.existsSync(result.path)) {
        console.warn(`Page ${i + 1} conversion failed or file missing: ${result.path}`);
        continue;
      }
      
      // Read the converted PNG file
      console.log(`Reading converted PNG file for page ${i + 1}: ${result.path}`);
      const imageBuffer = fs.readFileSync(result.path);
      
      if (!imageBuffer || imageBuffer.length === 0) {
        console.warn(`Page ${i + 1} PNG file is empty: ${result.path}`);
        continue;
      }
      
      // Convert buffer to base64
      const base64Image = imageBuffer.toString('base64');
      
      if (!base64Image || base64Image.length === 0) {
        console.warn(`Page ${i + 1} failed to convert to base64`);
        continue;
      }
      
      base64Images.push(base64Image);
      cleanupPaths.push(result.path);
      
      console.log(`Page ${i + 1} successfully processed. File size: ${imageBuffer.length} bytes, Base64 length: ${base64Image.length}`);
    }
    
    // Clean up temporary converted files
    for (const filePath of cleanupPaths) {
      try {
        fs.unlinkSync(filePath);
        console.log(`Cleaned up temporary file: ${filePath}`);
      } catch (cleanupError) {
        console.warn(`Failed to clean up temporary file ${filePath}:`, cleanupError);
      }
    }
    
    if (base64Images.length === 0) {
      throw new Error('No pages could be successfully converted from PDF');
    }
    
    console.log(`PDF successfully converted to ${base64Images.length} PNG images from ${results.length} total pages`);
    return { base64Images, format: 'png', pageCount: base64Images.length };
    
  } catch (error) {
    console.error('PDF conversion error:', error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    throw new Error(`Failed to convert PDF to images: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function extractTextFromSingleImage(
  base64Image: string,
  imageFormat: string,
  filename: string,
  round: number,
  improvements: string[],
  pageNumber?: number
): Promise<string> {
  try {
    console.log(`Extracting text from ${pageNumber ? `page ${pageNumber}` : 'image'} - Round ${round}`);
    
    // Build system prompt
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

    if (pageNumber) {
      systemPrompt += `\n\nYou are processing page ${pageNumber} of a multi-page document.`;
    }

    // Add round-specific improvements
    if (round > 1 && improvements.length > 0) {
      systemPrompt += `\n\nROUND ${round} IMPROVEMENTS:\n`;
      improvements.forEach(improvement => {
        systemPrompt += `- ${improvement}\n`;
      });
    }

    // Validate base64 image before sending to OpenAI
    if (!base64Image || base64Image.length === 0) {
      throw new Error('Invalid base64 image data');
    }
    
    // Ensure valid image format
    if (!['png', 'jpeg'].includes(imageFormat)) {
      throw new Error(`Invalid image format: ${imageFormat}`);
    }
    
    const imageUrl = `data:image/${imageFormat};base64,${base64Image}`;
    console.log(`Sending to OpenAI: image format=${imageFormat}, base64 length=${base64Image.length}`);
    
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
              text: `Please extract all text from this Thai government document${pageNumber ? ` (page ${pageNumber})` : ''}. This is processing round ${round}.`
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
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
    console.log(`Extracted ${extractedText.length} characters from ${pageNumber ? `page ${pageNumber}` : 'image'}`);
    
    return extractedText;
    
  } catch (error) {
    console.error(`Error extracting text from ${pageNumber ? `page ${pageNumber}` : 'image'}:`, error);
    throw error;
  }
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