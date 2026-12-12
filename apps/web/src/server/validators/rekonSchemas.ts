import { z } from 'zod';
import { ValidationError } from '@/server/http/apiResponse';

const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB limit per CSV upload

function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

export const PresetIdSchema = z.enum(['sample-w49', 'quick-25', 'tiktok-en', 'clean-10']);
export type PresetId = z.infer<typeof PresetIdSchema>;

export const StartRunSchema = z.object({
  presetId: PresetIdSchema.optional(),
  useSample: z.boolean().optional().default(false),
  storeName: z.string().min(1).max(120).transform(sanitizeText).optional(),
  auditPeriod: z.string().min(1).max(80).transform(sanitizeText).optional(),
  goal: z.string().min(1).max(240).transform(sanitizeText).optional(),
  actor: z.string().min(1).max(80).transform(sanitizeText).optional(),
  orderCsv: z.string().max(MAX_CSV_BYTES, 'Ukuran Order CSV maksimal 5 MB').optional(),
  settlementCsv: z.string().max(MAX_CSV_BYTES, 'Ukuran Settlement CSV maksimal 5 MB').optional(),
  auditReferenceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')
    .optional(),
});

export const DecisionSchema = z.object({
  runId: z.string().min(1, 'runId wajib diisi').transform(sanitizeText),
  decision: z.enum(['APPROVE', 'REJECT']),
  actor: z.string().min(1).max(80).transform(sanitizeText).optional().default('Admin Keuangan'),
  excludedOrderIds: z.array(z.string().max(80)).max(500).optional().default([]),
  editedAmounts: z
    .record(z.string().max(80), z.number().finite().min(0).max(1_000_000_000))
    .optional()
    .default({}),
  physicalVerificationNotes: z
    .record(z.string().max(80), z.string().max(240).transform(sanitizeText))
    .optional()
    .default({}),
  approvalNote: z.string().max(400).transform(sanitizeText).optional().default(''),
  runSnapshot: z.record(z.string(), z.unknown()).optional(),
});

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.string().max(40).optional(),
});

export function parseOrThrow<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  input: unknown
): z.output<TSchema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new ValidationError('Data permintaan tidak valid.', details);
  }
  return result.data;
}
