import { z } from 'zod'

import { isFutureDate } from '@/Api/applications/submissionRules'

// Xato matni — tarjima kaliti (FieldWrapper t() qiladi)
export const detailsSchema = z.object({
  documentName: z.string().trim().min(1, 'validation.required').max(500, 'validation.tooLong'),
  documentTypeCode: z.string().min(1, 'validation.required'),
  soatoCode: z.string().min(1, 'validation.required'),
  approvedAt: z
    .string()
    .min(1, 'validation.required')
    .refine((v) => !isFutureDate(v), 'validation.FUTURE_DATE'),
  decisionNumber: z.string().trim().min(1, 'validation.required').max(50, 'validation.tooLong'),
})

export type DetailsValues = z.infer<typeof detailsSchema>
