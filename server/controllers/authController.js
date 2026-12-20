import bcrypt from 'bcrypt'
import { User } from '../models/index.js'
import { signToken } from '../utils/jwt.js'
import AppError from '../utils/AppError.js'

const SALT_ROUNDS = 10
const PUBLIC_ROLES = ['buyer', 'seller']

function formatUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    isActive: user.isActive,
    createdAt: user.createdAt,
  }
}

export async function register(req, res) {
  const { fullName, email, password, role = 'buyer', phone = null } = req.body || {}

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
    throw new AppError('Full name must be at least 2 characters.', 400)
  }

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    throw new AppError('Please provide a valid email address.', 400)
  }

  if (!password || typeof password !== 'string' || password.length < 8) {
    throw new AppError('Password must be at least 8 characters.', 400)
  }

  if (!PUBLIC_ROLES.includes(role)) {
    throw new AppError('Role must be either "buyer" or "seller".', 400)
  }

  const normalizedEmail = email.trim().toLowerCase()

  const existingUser = await User.findOne({ where: { email: normalizedEmail } })
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409)
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    phone: phone ? String(phone).trim() : null,
  })

  const token = signToken({ id: user.id, role: user.role })

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      user: formatUser(user),
      token,
    },
  })
}

export async function login(req, res) {
  const { email, password } = req.body || {}

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400)
  }

  const normalizedEmail = String(email).trim().toLowerCase()

  const user = await User.scope('withPassword').findOne({
    where: { email: normalizedEmail },
  })

  if (!user) {
    throw new AppError('Invalid email or password.', 401)
  }

  const isPasswordValid = await bcrypt.compare(String(password), user.passwordHash)
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401)
  }

  if (!user.isActive) {
    throw new AppError('Your account has been suspended.', 403)
  }

  const token = signToken({ id: user.id, role: user.role })

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      user: formatUser(user),
      token,
    },
  })
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: {
      user: formatUser(req.user),
    },
  })
}

export async function updateProfile(req, res) {
  const { fullName, phone } = req.body || {}
  const user = await User.findByPk(req.user.id)

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  if (fullName !== undefined) {
    const trimmedName = String(fullName).trim()
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      throw new AppError('Full name must be between 2 and 100 characters.', 400)
    }
    user.fullName = trimmedName
  }

  if (phone !== undefined) {
    const trimmedPhone = phone === null ? '' : String(phone).trim()
    if (trimmedPhone.length > 20) {
      throw new AppError('Phone number must be 20 characters or fewer.', 400)
    }
    user.phone = trimmedPhone || null
  }

  await user.save()

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user: formatUser(user),
    },
  })
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {}

  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400)
  }

  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters.', 400)
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400)
  }

  const user = await User.scope('withPassword').findByPk(req.user.id)
  if (!user) {
    throw new AppError('User not found.', 404)
  }

  const isMatch = await bcrypt.compare(String(currentPassword), user.passwordHash)
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401)
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
  await user.save()

  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  })
}