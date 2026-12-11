import { z } from 'zod'

import { validateEmployee, validateEmployeeDocument } from '@/Api/employees/employeeRules'

/** Qoidalar kodi → tarjima kaliti (FieldWrapper `t()` qiladi) */
export const validationKey = (code: string) =>
  code === 'REQUIRED' ? 'validation.required' : code === 'TOO_LONG' ? 'validation.tooLong' : `validation.${code}`

/**
 * Tekshiruv serverdagi bilan bir xil sof funksiyadan (validateEmployee) — forma o'tkazganini server rad etmasin.
 * Hujjat yaratishda majburiy, qayta yuborishda tanlanmasa avvalgisi qoladi.
 */
export function employeeSchema({ editing }: { editing: boolean }) {
  return z
    .object({
      fullName: z.string(),
      position: z.string(),
      phone: z.string(),
      email: z.string(),
      username: z.string(),
      password: z.string(),
      document: z.instanceof(File).nullable(),
    })
    .superRefine((values, ctx) => {
      const errors = validateEmployee(values, { passwordRequired: !editing })
      for (const [field, code] of Object.entries(errors)) {
        ctx.addIssue({ code: 'custom', path: [field], message: validationKey(code) })
      }
      if (values.document) {
        const docError = validateEmployeeDocument(values.document)
        if (docError) ctx.addIssue({ code: 'custom', path: ['document'], message: docError })
      } else if (!editing) {
        ctx.addIssue({ code: 'custom', path: ['document'], message: 'REQUIRED' })
      }
    })
}

export type EmployeeFormValues = z.infer<ReturnType<typeof employeeSchema>>
