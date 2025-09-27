import { processDocumentCombined, type CombinedResult } from './combined-processor';
import { storage } from '../storage';
import { type DocumentProcessResult } from '@shared/schema';
import fs from 'fs';

const MAX_ROUNDS = 5;
const TARGET_ACCURACY = 90;
const MIN_IMPROVEMENT = 2; // Minimum accuracy improvement to continue

export async function processDocument(
  docId: string,
  filepath: string,
  filename: string,
  mimetype: string
): Promise<DocumentProcessResult> {
  console.log(`Orchestrator: Starting multi-agent processing for ${filename}`);
  
  let currentRound = 1;
  let bestAccuracy = 0;
  let bestExtraction = '';
  let allRounds: any[] = [];
  let improvements: string[] = [];
  
  try {
    while (currentRound <= MAX_ROUNDS) {
      console.log(`\n=== ROUND ${currentRound} ===`);
      
      // Update processing status for combined processing
      await storage.updateProcessingStatus(docId, {
        status: 'extracting',
        current_round: currentRound,
        accuracy: bestAccuracy,
        message: `Round ${currentRound}: Processing with combined extraction and verification...`
      });
      
      // Combined Extraction and Verification Phase (Single API Call)
      const combinedResult: CombinedResult = await processDocumentCombined(
        filepath,
        filename,
        mimetype,
        currentRound,
        improvements
      );
      
      const currentAccuracy = combinedResult.verification_result.accuracy_score;
      
      // Record this round
      allRounds.push({
        round: currentRound,
        accuracy: currentAccuracy,
        extraction_confidence: combinedResult.extraction_confidence,
        verification_confidence: combinedResult.verification_result.confidence,
        improvements_applied: [...improvements],
        issues_found: combinedResult.verification_result.issues_found,
        processing_time: new Date().toISOString()
      });
      
      console.log(`Round ${currentRound} completed - Accuracy: ${currentAccuracy.toFixed(1)}%`);
      
      // Check if this is our best result
      if (currentAccuracy > bestAccuracy) {
        bestAccuracy = currentAccuracy;
        bestExtraction = combinedResult.extracted_text;
      }
      
      // Check termination conditions
      if (currentAccuracy >= TARGET_ACCURACY) {
        console.log(`\n🎯 TARGET ACHIEVED! Accuracy ${currentAccuracy.toFixed(1)}% >= ${TARGET_ACCURACY}%`);
        break;
      }
      
      if (currentRound >= MAX_ROUNDS) {
        console.log(`\n⏱️ MAX ROUNDS REACHED (${MAX_ROUNDS})`);
        break;
      }
      
      // Enhanced early termination logic - check if we're making meaningful progress
      if (currentRound > 1) {
        // Enhanced plateau detection: check if accuracy has been stagnant for multiple rounds
        if (currentRound >= 3) {
          const lastThreeAccuracies = allRounds.slice(-3).map(r => r.accuracy);
          const accuracyRange = Math.max(...lastThreeAccuracies) - Math.min(...lastThreeAccuracies);
          
          // If accuracy varies by less than 1% over last 3 rounds, we've likely plateaued
          if (accuracyRange < 1.0) {
            console.log(`\n🔄 ACCURACY PLATEAU DETECTED: Range ${accuracyRange.toFixed(1)}% over last 3 rounds`);
            break;
          }
        }
        
        const previousAccuracy = allRounds[currentRound - 2]?.accuracy || 0;
        const improvement = currentAccuracy - previousAccuracy;
        
        // Check for minimal improvement between consecutive rounds
        if (improvement < MIN_IMPROVEMENT) {
          console.log(`\n📈 MINIMAL IMPROVEMENT: ${improvement.toFixed(1)}% < ${MIN_IMPROVEMENT}%`);
          break;
        }
      }
      
      // Prepare improvements for next round
      improvements = combinedResult.verification_result.improvements_suggested;
      
      // Update status for next round
      await storage.updateProcessingStatus(docId, {
        status: 'tuning',
        current_round: currentRound,
        accuracy: currentAccuracy,
        message: `Round ${currentRound} complete (${currentAccuracy.toFixed(1)}%). Preparing round ${currentRound + 1}...`
      });
      
      currentRound++;
      
      // Small delay between rounds for realistic processing
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Finalize processing
    const finalAccuracy = bestAccuracy;
    const roundsCompleted = Math.min(currentRound, MAX_ROUNDS);
    
    console.log(`\n✅ PROCESSING COMPLETE`);
    console.log(`Final Accuracy: ${finalAccuracy.toFixed(1)}%`);
    console.log(`Rounds Completed: ${roundsCompleted}`);
    console.log(`Target Achieved: ${finalAccuracy >= TARGET_ACCURACY ? 'YES' : 'NO'}`);
    
    // Clean up uploaded file
    try {
      fs.unlinkSync(filepath);
      console.log('Cleaned up uploaded file');
    } catch (error) {
      console.warn('Failed to clean up uploaded file:', error);
    }
    
    // Return final result
    const result: DocumentProcessResult = {
      doc_id: docId,
      filename: filename,
      file_type: mimetype,
      extracted_content: bestExtraction,
      final_accuracy: finalAccuracy,
      rounds_completed: roundsCompleted,
      target_achieved: finalAccuracy >= TARGET_ACCURACY,
      processing_rounds: allRounds,
      metadata: {
        processing_start: allRounds[0]?.processing_time || new Date().toISOString(),
        processing_end: new Date().toISOString(),
        target_accuracy: TARGET_ACCURACY,
        max_rounds: MAX_ROUNDS
      }
    };
    
    return result;
    
  } catch (error) {
    console.error('Orchestrator: Processing failed:', error);
    
    // Clean up file on error
    try {
      fs.unlinkSync(filepath);
    } catch (cleanupError) {
      console.warn('Failed to clean up file after error:', cleanupError);
    }
    
    throw error;
  }
}