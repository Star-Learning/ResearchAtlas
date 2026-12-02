import { PrismaClient } from '@prisma/client'

const atlasGlobal = globalThis as typeof globalThis & { atlasPrisma?: PrismaClient }
export const db = atlasGlobal.atlasPrisma ?? new PrismaClient()
if (process.env.NODE_ENV !== 'production') atlasGlobal.atlasPrisma = db
