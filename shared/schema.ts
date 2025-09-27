import { z } from "zod";

// Document processing schemas based on Thai GovDocs OCR specification

export const documentMetaSchema = z.object({
  page: z.number(),
  tag: z.string(),
  bbox: z.array(z.number()),
  conf: z.number(),
  digit_system: z.enum(["thai", "arabic"]).optional(),
});

export const extractorInputSchema = z.object({
  task: z.literal("extract"),
  doc_id: z.string(),
  pages_hint: z.array(z.number()).optional(),
  auto_tune_hints: z.object({
    preprocess: z.record(z.any()).optional(),
    ocr: z.record(z.any()).optional(),
  }).optional(),
});

export const extractorOutputSchema = z.object({
  markdown: z.string(),
  meta: z.array(documentMetaSchema),
});

export const verifierInputSchema = z.object({
  task: z.literal("verify"),
  doc_id: z.string(),
  markdown: z.string(),
  meta: z.array(documentMetaSchema),
  ground_truth_available: z.boolean(),
});

export const failSpanSchema = z.object({
  page: z.number(),
  bbox: z.array(z.number()),
  reason: z.string(),
});

export const verifierOutputSchema = z.object({
  doc_accuracy: z.number(),
  per_page_accuracy: z.array(z.number()),
  fail_spans: z.array(failSpanSchema),
  next_round_suggestions: z.object({
    preprocess: z.array(z.record(z.any())),
    ocr: z.array(z.record(z.any())),
    hints: z.array(z.string()),
  }),
});

export const processingStatusSchema = z.object({
  status: z.enum(["idle", "uploading", "extracting", "verifying", "tuning", "completed", "error"]),
  current_round: z.number(),
  accuracy: z.number(),
  message: z.string(),
});

export const documentProcessResultSchema = z.object({
  doc_id: z.string(),
  filename: z.string(),
  file_type: z.string(),
  extracted_content: z.string(),
  final_accuracy: z.number(),
  rounds_completed: z.number(),
  target_achieved: z.boolean(),
  processing_rounds: z.array(z.record(z.any())),
  metadata: z.record(z.any()),
});

// Type exports
export type DocumentMeta = z.infer<typeof documentMetaSchema>;
export type ExtractorInput = z.infer<typeof extractorInputSchema>;
export type ExtractorOutput = z.infer<typeof extractorOutputSchema>;
export type VerifierInput = z.infer<typeof verifierInputSchema>;
export type VerifierOutput = z.infer<typeof verifierOutputSchema>;
export type FailSpan = z.infer<typeof failSpanSchema>;
export type ProcessingStatus = z.infer<typeof processingStatusSchema>;
export type DocumentProcessResult = z.infer<typeof documentProcessResultSchema>;
