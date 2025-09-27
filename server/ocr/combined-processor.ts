import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import pdf2pic from 'pdf2pic';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface CombinedResult {
  extracted_text: string;
  extraction_confidence: number;
  verification_result: {
    accuracy_score: number;
    confidence: number;
    issues_found: Array<{
      type: string;
      description: string;
      severity: 'low' | 'medium' | 'high';
    }>;
    improvements_suggested: string[];
    quality_metrics: {
      structure_completeness: number;
      thai_text_accuracy: number;
      formatting_preservation: number;
      content_coherence: number;
    };
  };
  metadata: {
    language_detected: string;
    document_type: string;
    processing_hints: string[];
    page_count?: number;
  };
}

export async function processDocumentCombined(
  filepath: string, 
  filename: string, 
  mimetype: string,
  round: number = 1,
  improvements: string[] = []
): Promise<CombinedResult> {
  try {
    console.log(`Combined Processor - Round ${round}: Processing ${filename}`);
    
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
        console.log(`Processing page ${pageIndex + 1}/${pageCount} with combined extraction and verification`);
        const pageResult = await processImageCombined(pageBase64, format, filename, round, improvements, pageIndex + 1);
        return {
          pageIndex,
          pageResult
        };
      });

      // Wait for all pages to complete processing
      const pageResults = await Promise.all(pagePromises);
      
      console.log(`Parallel processing completed for ${pageResults.length} pages`)
      
      // Process results and combine texts
      const pageTexts: string[] = [];
      let combinedQualityMetrics = {
        structure_completeness: 0,
        thai_text_accuracy: 0,
        formatting_preservation: 0,
        content_coherence: 0
      };
      let combinedIssues: any[] = [];
      let combinedImprovements: string[] = [];
      let totalAccuracy = 0;
      let totalConfidence = 0;
      
      for (const result of pageResults) {
        if (result.pageResult.extracted_text) {
          pageTexts.push(`## Page ${result.pageIndex + 1}\n\n${result.pageResult.extracted_text}`);
          
          // Aggregate quality metrics
          combinedQualityMetrics.structure_completeness += result.pageResult.verification_result.quality_metrics.structure_completeness;
          combinedQualityMetrics.thai_text_accuracy += result.pageResult.verification_result.quality_metrics.thai_text_accuracy;
          combinedQualityMetrics.formatting_preservation += result.pageResult.verification_result.quality_metrics.formatting_preservation;
          combinedQualityMetrics.content_coherence += result.pageResult.verification_result.quality_metrics.content_coherence;
          
          // Aggregate other metrics
          totalAccuracy += result.pageResult.verification_result.accuracy_score;
          totalConfidence += result.pageResult.verification_result.confidence;
          combinedIssues.push(...result.pageResult.verification_result.issues_found);
          combinedImprovements.push(...result.pageResult.verification_result.improvements_suggested);
        }
      }
      
      // Ensure we have at least one successful page
      if (pageTexts.length === 0) {
        throw new Error('All pages failed to extract text or returned empty content');
      }
      
      // Average the metrics
      const processedPageCount = pageTexts.length;
      combinedQualityMetrics.structure_completeness /= processedPageCount;
      combinedQualityMetrics.thai_text_accuracy /= processedPageCount;
      combinedQualityMetrics.formatting_preservation /= processedPageCount;
      combinedQualityMetrics.content_coherence /= processedPageCount;
      
      // Combine all page texts
      const combinedText = pageTexts.join('\n\n---\n\n');
      
      // Calculate final metrics
      const extractionConfidence = calculateExtractionConfidence(combinedText, round);
      const metadata = {
        language_detected: detectLanguage(combinedText),
        document_type: detectDocumentType(combinedText),
        processing_hints: generateProcessingHints(combinedText, round),
        page_count: processedPageCount
      };

      console.log(`Combined Processor - Round ${round}: Completed PDF with ${processedPageCount} pages, accuracy ${(totalAccuracy / processedPageCount).toFixed(2)}%`);
      
      return {
        extracted_text: combinedText,
        extraction_confidence: extractionConfidence,
        verification_result: {
          accuracy_score: totalAccuracy / processedPageCount,
          confidence: totalConfidence / processedPageCount,
          issues_found: combinedIssues.slice(0, 10), // Limit to most important issues
          improvements_suggested: Array.from(new Set(combinedImprovements)).slice(0, 5), // Unique improvements, limited
          quality_metrics: combinedQualityMetrics
        },
        metadata
      };
      
    } else {
      // Handle image files directly
      const fileBuffer = fs.readFileSync(filepath);
      base64Image = fileBuffer.toString('base64');
      imageFormat = mimetype === 'image/png' ? 'png' : 'jpeg';
      
      return await processImageCombined(base64Image, imageFormat, filename, round, improvements);
    }

  } catch (error) {
    console.error(`Combined Processor - Round ${round}: Error processing ${filename}:`, error);
    throw new Error(`Combined processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function processImageCombined(
  base64Image: string,
  imageFormat: string,
  filename: string,
  round: number,
  improvements: string[],
  pageNumber?: number
): Promise<CombinedResult> {
  try {
    console.log(`Combined processing ${pageNumber ? `page ${pageNumber}` : 'image'} - Round ${round}`);
    
    // Build unified system prompt that combines extraction and verification
    let systemPrompt = `You are a specialized OCR Processor Agent for Thai government documents. Your task is to:

**EXTRACTION PHASE:**
1. Extract ALL text content from the document with maximum accuracy
2. Preserve the original Thai script, numbers, and formatting
3. Maintain document structure (headers, paragraphs, tables, lists)
4. Pay special attention to:
   - Thai numerals (๐๑๒๓๔๕๖๗๘๙)
   - Government document formatting
   - Official seals and letterheads
   - Dates and reference numbers
   - Tables and structured data

**VERIFICATION PHASE:**
5. Simultaneously verify the extraction quality by:
   - Evaluating structure completeness (headers, paragraphs, tables)
   - Assessing Thai text accuracy (characters, words, context)
   - Checking formatting preservation (lists, spacing, layout)
   - Analyzing content coherence (logical flow, completeness)
   - Identifying missing content, errors, or structural issues
   - Providing specific improvement recommendations

**RESPONSE FORMAT:**
Provide your response in JSON format with the following structure:
{
  "extracted_text": "The complete extracted text in markdown format",
  "extraction_confidence": 0.85,
  "verification_result": {
    "accuracy_score": 88.5,
    "confidence": 0.9,
    "issues_found": [
      {
        "type": "formatting",
        "description": "Table structure partially preserved",
        "severity": "medium"
      }
    ],
    "improvements_suggested": [
      "Enhance table detection",
      "Improve Thai numeral recognition"
    ],
    "quality_metrics": {
      "structure_completeness": 0.85,
      "thai_text_accuracy": 0.9,
      "formatting_preservation": 0.8,
      "content_coherence": 0.88
    }
  }
}`;

    if (pageNumber) {
      systemPrompt += `\n\nYou are processing page ${pageNumber} of a multi-page document.`;
    }

    // Add round-specific improvements
    if (round > 1 && improvements.length > 0) {
      systemPrompt += `\n\nROUND ${round} IMPROVEMENTS TO APPLY:\n`;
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
    
    // Call OpenAI Vision API with combined extraction and verification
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
              text: `Please extract and verify text from this Thai government document${pageNumber ? ` (page ${pageNumber})` : ''} in a single pass. This is processing round ${round}. Provide both the extracted text and quality assessment in the specified JSON format.`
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
      temperature: 0.1, // Low temperature for consistent OCR output
      response_format: { type: "json_object" }
    });

    const responseContent = response.choices[0]?.message?.content || '{}';
    
    // Parse the JSON response with fallbacks
    let combinedData;
    try {
      combinedData = JSON.parse(responseContent);
    } catch (error) {
      console.warn('Failed to parse combined JSON response, using fallback analysis');
      combinedData = performFallbackCombinedAnalysis(responseContent, round, improvements);
    }
    
    // Validate and ensure required fields exist
    const extractedText = combinedData.extracted_text || '';
    const extractionConfidence = combinedData.extraction_confidence || calculateExtractionConfidence(extractedText, round);
    
    // Ensure verification result exists with proper structure
    if (!combinedData.verification_result) {
      combinedData.verification_result = performFallbackVerification(extractedText, round);
    }
    
    // Detect metadata from extracted content
    const metadata = {
      language_detected: detectLanguage(extractedText),
      document_type: detectDocumentType(extractedText),
      processing_hints: generateProcessingHints(extractedText, round)
    };

    console.log(`Combined processing completed for ${pageNumber ? `page ${pageNumber}` : 'image'} - ${extractedText.length} characters extracted, accuracy ${combinedData.verification_result.accuracy_score || 0}%`);
    
    return {
      extracted_text: extractedText,
      extraction_confidence: extractionConfidence,
      verification_result: {
        accuracy_score: combinedData.verification_result.accuracy_score || calculateFallbackAccuracy(extractedText, round),
        confidence: combinedData.verification_result.confidence || 0.85,
        issues_found: combinedData.verification_result.issues_found || [],
        improvements_suggested: combinedData.verification_result.improvements_suggested || generateFallbackImprovements(extractedText, round),
        quality_metrics: combinedData.verification_result.quality_metrics || {
          structure_completeness: 0.8,
          thai_text_accuracy: 0.8,
          formatting_preservation: 0.7,
          content_coherence: 0.8
        }
      },
      metadata
    };
    
  } catch (error) {
    console.error(`Error in combined processing for ${pageNumber ? `page ${pageNumber}` : 'image'}:`, error);
    throw error;
  }
}

function performFallbackCombinedAnalysis(responseContent: string, round: number, previousImprovements: string[] = []): any {
  // Extract any text that might be in the response
  let extractedText = '';
  
  // Try to find text patterns in the response
  const textMatches = responseContent.match(/"extracted_text":\s*"([^"]*)"/) || 
                     responseContent.match(/extracted_text[:\s]*([^\n\r]*)/);
  
  if (textMatches && textMatches[1]) {
    extractedText = textMatches[1];
  } else {
    // If no structured response, treat the entire content as extracted text
    extractedText = responseContent;
  }
  
  return {
    extracted_text: extractedText,
    extraction_confidence: calculateExtractionConfidence(extractedText, round),
    verification_result: performFallbackVerification(extractedText, round, previousImprovements)
  };
}

function performFallbackVerification(extractedText: string, round: number, previousImprovements: string[] = []): any {
  const thaiCharCount = (extractedText.match(/[ก-๙]/g) || []).length;
  const totalChars = extractedText.replace(/\s/g, '').length;
  const hasStructure = extractedText.includes('\n') && extractedText.includes('#');
  
  // Use previous improvements if they exist, otherwise generate fallback improvements
  const improvements = previousImprovements.length > 0 ? previousImprovements : generateFallbackImprovements(extractedText, round);
  
  return {
    accuracy_score: calculateFallbackAccuracy(extractedText, round),
    confidence: 0.7 + (round - 1) * 0.05,
    issues_found: [
      {
        type: 'parsing_fallback',
        description: 'Used fallback analysis due to JSON parsing error',
        severity: 'medium' as const
      }
    ],
    improvements_suggested: improvements,
    quality_metrics: {
      structure_completeness: hasStructure ? 0.8 : 0.5,
      thai_text_accuracy: Math.min(thaiCharCount / totalChars * 2, 0.9),
      formatting_preservation: hasStructure ? 0.7 : 0.4,
      content_coherence: extractedText.length > 100 ? 0.8 : 0.5
    }
  };
}

function calculateFallbackAccuracy(extractedText: string, round: number): number {
  const thaiCharCount = (extractedText.match(/[ก-๙]/g) || []).length;
  const totalChars = extractedText.replace(/\s/g, '').length;
  const hasStructure = extractedText.includes('\n');
  
  let accuracy = 60; // Base accuracy
  
  if (thaiCharCount / totalChars > 0.5) accuracy += 15; // Good Thai content
  if (hasStructure) accuracy += 10; // Has structure
  if (extractedText.length > 100) accuracy += 10; // Substantial content
  if (extractedText.match(/[๐-๙]/)) accuracy += 5; // Thai numerals
  
  accuracy += (round - 1) * 3; // Round bonus
  
  return Math.min(Math.max(accuracy, 45), 95);
}

function generateFallbackImprovements(extractedText: string, round: number): string[] {
  const improvements: string[] = [];
  
  if (extractedText.length < 100) improvements.push('Increase image preprocessing quality');
  if (!extractedText.match(/[๐-๙]/)) improvements.push('Enhance Thai numeral recognition');
  if (!extractedText.includes('\n')) improvements.push('Improve structure detection');
  if (extractedText.includes('?') || extractedText.includes('□')) improvements.push('Clarify unclear characters');
  
  return improvements.slice(0, 3);
}

// Helper functions from the original extractor
function calculateExtractionConfidence(text: string, round: number): number {
  let confidence = 0.7 + (round - 1) * 0.05;
  
  if (text.includes('หนังสือ') || text.includes('ราชการ')) confidence += 0.1;
  if (text.match(/\d{4}/)) confidence += 0.05;
  if (text.includes('เรียน') || text.includes('ลงชื่อ')) confidence += 0.05;
  if (text.match(/[๐-๙]/)) confidence += 0.05;
  if (text.length > 100) confidence += 0.05;
  
  if (text.length < 50) confidence -= 0.2;
  if (!text.includes('\n')) confidence -= 0.1;
  
  return Math.min(Math.max(confidence, 0.1), 0.98);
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
  
  if (text.length < 100) hints.push('Increase image resolution');
  if (!text.match(/[๐-๙]/)) hints.push('Enhance Thai numeral recognition');
  if (!text.includes('\n')) hints.push('Improve structure detection');
  if (text.includes('?') || text.includes('□')) hints.push('Clarify unclear characters');
  
  return hints;
}

async function convertPdfToImages(pdfPath: string): Promise<{ base64Images: string[], format: string, pageCount: number }> {
  try {
    console.log('Converting PDF to images for combined processing...');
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
      density: 200,
      saveFilename: baseFilename,
      savePath: tempDir,
      format: "png",
    };
    
    console.log('Starting multi-page PDF conversion with options:', convertOptions);
    
    // Convert all pages of PDF (use -1 to convert all pages)
    const converter = pdf2pic.fromPath(pdfPath, convertOptions);
    const results = await converter.bulk(-1);
    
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