import { z } from 'zod'

import { validateEmployee } from '@/Api/employees/employeeRules'
import { validateOrganization } from '@/Api/organizations/organizationRules'
import { validationKey } from '@/Features/employees/employeeSchema'

const adminShape = {
  fullName: z.string(),
  position: z.string(),
  phone: z.string(),
  email: z.string(),
  username: z.string(),
  password: z.string(),
}

/**
 * Tekshiruv serverdagi sof funksiyalardan. Tahrirlashda faqat tashkilot maydonlari —
 * admin alohida amal bilan (xat asosida) almashtiriladi.
 */
export function organizationSchema({ editing }: { editing: boolean }) {
  return z
    .object({
      name: z.string(),
      tin: z.string(),
      soatoCode: z.string(),
      address: z.string(),
      phone: z.string(),
      admin: z.object(adminShape),
    })
    .superRefine((values, ctx) => {
      for (const [field, code] of Object.entries(validateOrganization(values))) {
        ctx.addIssue({ code: 'custom', path: [field], message: validationKey(code) })
      }
      if (editing) return
      for (const [field, code] of Object.entries(validateEmployee(values.admin, { passwordRequired: true }))) {
        ctx.addIssue({ code: 'custom', path: ['admin', field], message: validationKey(code) })
      }
    })
}

export type OrganizationFormValues = z.infer<ReturnType<typeof organizationSchema>>

/** Admin almashtirish: mavjud xodim yoki yangi shaxs; tashkilot xati majburiy */
export const replaceAdminSchema = z
  .object({
    mode: z.enum(['EXISTING', 'NEW']),
    employeeId: z.string(),
    admin: z.object(adminShape),
    letter: z.instanceof(File).nullable(),
  })
  .superRefine((values, ctx) => {
    if (!values.letter) ctx.addIssue({ code: 'custom', path: ['letter'], message: 'REQUIRED' })
    if (values.mode === 'EXISTING') {
      if (!values.employeeId) ctx.addIssue({ code: 'custom', path: ['employeeId'], message: 'validation.required' })
      return
    }
    for (const [field, code] of Object.entries(validateEmployee(values.admin, { passwordRequired: true }))) {
      ctx.addIssue({ code: 'custom', path: ['admin', field], message: validationKey(code) })
    }
  })

export type ReplaceAdminValues = z.infer<typeof replaceAdminSchema>

export const emptyAdmin = { fullName: '', position: '', phone: '', email: '', username: '', password: '' }
