import { createHash, randomBytes } from 'node:crypto'

export const newLinkKey = () => `car_${randomBytes(32).toString('base64url')}`
export const hashLinkKey = (key: string) => createHash('sha256').update(key).digest('hex')
