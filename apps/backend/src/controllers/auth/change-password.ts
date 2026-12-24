import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import { prisma } from '@utils'
import { ws } from '@/services/websocket'
import * as bcrypt from 'bcrypt'

export const changePassword = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const userId = Number(req.user?.id)
  const { currentPassword, newPassword } = req.body ?? {}

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    res.status(401).json({
      message: 'Tidak terautentikasi.',
    })
    return
  }

  if (
    typeof currentPassword !== 'string' ||
    !currentPassword
  ) {
    res.status(400).json({
      message: 'Password saat ini wajib diisi.',
    })
    return
  }

  if (
    typeof newPassword !== 'string' ||
    newPassword.length < 8 ||
    !newPassword.trim() ||
    Buffer.byteLength(newPassword, 'utf8') > 72
  ) {
    res.status(400).json({
      message: 'Password baru minimal 12 karakter dan maksimal 72 byte.',
    })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      password: true,
      isActive: true,
      authVersion: true,
    },
  })

  if (!user || !user.isActive) {
    res.status(401).json({
      message: 'Akun tidak ditemukan atau tidak aktif.',
    })
    return
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.password,
  )

  if (!isPasswordValid) {
    res.status(400).json({
      message: 'Password saat ini salah.',
    })
    return
  }

  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.password,
  )

  if (isSamePassword) {
    res.status(400).json({
      message: 'Password baru harus berbeda.',
    })
    return
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12)

  const result = await prisma.user.updateMany({
    where: {
      id: userId,
      isActive: true,
      authVersion: user.authVersion,
      password: user.password,
    },
    data: {
      password: hashedPassword,
      encryptedPassword: null,
      authVersion: {
        increment: 1,
      },
    },
  })

  if (result.count !== 1) {
    res.status(409).json({
      message: 'Akun telah berubah. Silakan login kembali.',
    })
    return
  }

  ws.disconnectUser(userId)

  res.setHeader('Cache-Control', 'no-store')

  res.status(200).json({
    message: 'Password berhasil diubah. Silakan login kembali.',
  })
}