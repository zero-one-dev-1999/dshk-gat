import { z } from 'zod'

// Xato matni — tarjima kaliti; FieldWrapper uni t() orqali ko'rsatadi
export const signInSchema = z.object({
  username: z.string().trim().min(1, 'validation.required'),
  password: z.string().min(1, 'validation.required'),
})

export type SignInValues = z.infer<typeof signInSchema>
