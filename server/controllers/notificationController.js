import { Notification } from '../models/index.js'
import AppError from '../utils/AppError.js'

export async function getMyNotifications(req, res) {
  const notifications = await Notification.findAll({
    where: { userId: req.user.id },
    order: [['createdAt', 'DESC']],
    limit: 50,
  })

  const unreadCount = notifications.filter((n) => !n.isRead).length

  res.status(200).json({
    success: true,
    data: {
      notifications,
      unreadCount,
    },
  })
}

export async function markAsRead(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid notification ID.', 400)
  }

  const notification = await Notification.findOne({
    where: { id, userId: req.user.id },
  })

  if (!notification) {
    throw new AppError('Notification not found.', 404)
  }

  notification.isRead = true
  await notification.save()

  res.status(200).json({
    success: true,
    data: { notification },
  })
}

export async function markAllAsRead(req, res) {
  await Notification.update(
    { isRead: true },
    { where: { userId: req.user.id, isRead: false } }
  )

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  })
}