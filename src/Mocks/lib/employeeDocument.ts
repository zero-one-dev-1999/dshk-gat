import type { EmployeeDocument } from '@/Api/employees/types'

import { db } from '../db'

/** Xodim hujjati (tayinlash buyrug'i yoki admin almashtirish xati) mazmuni alohida blob'da */
export const employeeDocBlobId = (userId: string) => `emp-doc:${userId}`

export async function storeEmployeeDocument(userId: string, file: File, at: string): Promise<EmployeeDocument> {
  await db.putBlob(employeeDocBlobId(userId), file)
  return { name: file.name, size: file.size, mimeType: file.type || 'application/octet-stream', uploadedAt: at }
}
