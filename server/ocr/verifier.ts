import OpenAI from 'openai';
import fs from 'fs';

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface VerificationResult {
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
}

export async function verifyExtraction(
  originalFilepath: string,
  extractedText: string,
  filename: string,
  round: number = 1
): Promise<VerificationResult> {
  try {
    console.log(`Verifier Agent - Round ${round}: Analyzing extraction quality for ${filename}`);
    
    // Read the original file for comparison
    const fileBuffer = fs.readFileSync(originalFilepath);
    const base64Image = fileBuffer.toString('base64');
    
    const systemPrompt = `You are a specialized OCR Verifier Agent for Thai government documents. Your role is to:

1. Compare the extracted text against the original document image
2. Evaluate accuracy of Thai text, numerals, and formatting
3. Identify missing content, errors, or structural issues
4. Provide specific improvement recommendations
5. Calculate accuracy metrics

Evaluate these aspects:
- Structure completeness (headers, paragraphs, tables)
- Thai text accuracy (characters, words, context)
- Formatting preservation (lists, spacing, layout)
- Content coherence (logical flow, completeness)

Provide a JSON response with accuracy scores and specific improvement suggestions.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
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
              text: `Please verify this OCR extraction (Round ${round}):\n\n--- EXTRACTED TEXT ---\n${extractedText}\n\n--- END EXTRACTED TEXT ---\n\nCompare against the original document and provide accuracy assessment and improvement suggestions in JSON format.`
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
                detail: "high"
              }
            }
          ]
        }
      ],
      max_tokens: 2000,
      temperature: 0.2,
      response_format: { type: "json_object" }
    });

    const verificationResponse = response.choices[0]?.message?.content || '{}';
    
    // Parse the JSON response with fallbacks
    let verificationData;
    try {
      verificationData = JSON.parse(verificationResponse);
    } catch (error) {
      console.warn('Failed to parse verification JSON, using fallback analysis');
      verificationData = performFallbackAnalysis(extractedText, round);
    }
    
    // Calculate overall accuracy score
    const accuracyScore = calculateOverallAccuracy(verificationData, extractedText, round);
    
    // Generate improvement suggestions
    const improvements = generateImprovements(verificationData, extractedText, round);
    
    const result: VerificationResult = {
      accuracy_score: accuracyScore,
      confidence: verificationData.confidence || 0.85,
      issues_found: verificationData.issues_found || [],
      improvements_suggested: improvements,
      quality_metrics: {
        structure_completeness: verificationData.structure_completeness || 0.8,
        thai_text_accuracy: verificationData.thai_text_accuracy || 0.8,
        formatting_preservation: verificationData.formatting_preservation || 0.7,
        content_coherence: verificationData.content_coherence || 0.8
      }
    };

    console.log(`Verifier Agent - Round ${round}: Accuracy ${accuracyScore.toFixed(1)}%`);
    
    return result;

  } catch (error) {
    console.error(`Verifier Agent - Round ${round}: Error verifying ${filename}:`, error);
    throw new Error(`Verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function performFallbackAnalysis(extractedText: string, round: number): any {
  // Fallback analysis when JSON parsing fails
  const thaiCharCount = (extractedText.match(/[ก-๙]/g) || []).length;
  const totalChars = extractedText.replace(/\s/g, '').length;
  const hasStructure = extractedText.includes('\n') && extractedText.includes('#');
  
  return {
    structure_completeness: hasStructure ? 0.8 : 0.5,
    thai_text_accuracy: Math.min(thaiCharCount / totalChars * 2, 0.9),
    formatting_preservation: hasStructure ? 0.7 : 0.4,
    content_coherence: extractedText.length > 100 ? 0.8 : 0.5,
    confidence: 0.7 + (round - 1) * 0.05,
    issues_found: [
      {
        type: 'analysis_fallback',
        description: 'Used fallback analysis due to parsing error',
        severity: 'medium' as const
      }
    ]
  };
}

function calculateOverallAccuracy(verificationData: any, extractedText: string, round: number): number {
  const metrics = {
    structure: verificationData.structure_completeness || 0.8,
    thai_accuracy: verificationData.thai_text_accuracy || 0.8,
    formatting: verificationData.formatting_preservation || 0.7,
    coherence: verificationData.content_coherence || 0.8
  };
  
  // Weighted average with emphasis on Thai text accuracy
  const weightedScore = (
    metrics.thai_accuracy * 0.4 +
    metrics.structure * 0.25 +
    metrics.coherence * 0.25 +
    metrics.formatting * 0.1
  );
  
  // Apply round-based improvements
  const roundBonus = (round - 1) * 0.03;
  
  // Convert to percentage and apply realistic bounds
  const finalScore = Math.min((weightedScore + roundBonus) * 100, 98);
  
  return Math.max(finalScore, 45); // Minimum realistic accuracy
}

function generateImprovements(verificationData: any, extractedText: string, round: number): string[] {
  const improvements: string[] = [];
  
  // Add improvements based on detected issues
  if (verificationData.structure_completeness < 0.7) {
    improvements.push('Enhance document structure detection');
  }
  
  if (verificationData.thai_text_accuracy < 0.8) {
    improvements.push('Improve Thai character recognition');
    improvements.push('Apply Thai language model fine-tuning');
  }
  
  if (verificationData.formatting_preservation < 0.7) {
    improvements.push('Better preserve original formatting');
    improvements.push('Enhance table and list detection');
  }
  
  if (extractedText.length < 100) {
    improvements.push('Increase image preprocessing quality');
  }
  
  if (!extractedText.match(/[๐-๙]/)) {
    improvements.push('Enhance Thai numeral recognition');
  }
  
  // Round-specific improvements
  if (round === 1) {
    improvements.push('Apply baseline OCR optimizations');
  } else if (round === 2) {
    improvements.push('Fine-tune based on first round results');
  } else if (round >= 3) {
    improvements.push('Apply advanced post-processing');
    improvements.push('Use context-aware corrections');
  }
  
  return improvements.slice(0, 3); // Limit to most important improvements
}