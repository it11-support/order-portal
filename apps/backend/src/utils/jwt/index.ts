import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET!

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not defined')
}

export const generateToken = (payload: { id: string }) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '1d',
  })
}

export const verifyAccessToken = (
  token: string,
): {
  userId: number
  authVersion: number
  sessionId: string
  expiresAt: number
} | null => {
  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
    })

    if (typeof payload === 'string') return null

    const userId = Number(payload.id)

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      !Number.isSafeInteger(payload.authVersion) ||
      payload.authVersion < 0 ||
      typeof payload.sessionId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        payload.sessionId,
      ) ||
      typeof payload.exp !== 'number'
    ) {
      return null
    }

    return {
      userId,
      authVersion: payload.authVersion,
      sessionId: payload.sessionId,
      expiresAt: payload.exp * 1000,
    }
  } catch {
    return null
  }
}

export const createSapToken = (user: { id: number; role: string }) => {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    process.env.JWT_SECRET!,
    {
      algorithm: 'HS256',
      expiresIn: '5m',
      issuer: 'order-portal',
      audience: 'sap-worker',
    },
  )
}
