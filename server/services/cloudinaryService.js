import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js'
import AppError from '../utils/AppError.js'

export function uploadImageBuffer(buffer, folder = 'winbid/auctions') {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary credentials are missing in server/.env.',
      500
    )
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          return reject(
            new AppError(`Image upload failed: ${error.message}`, 502)
          )
        }
        return resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
        })
      }
    )

    stream.end(buffer)
  })
}

export async function deleteImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return
  try {
    await cloudinary.uploader.destroy(publicId)
  } catch (error) {
    console.warn(`Failed to delete Cloudinary image ${publicId}:`, error.message)
  }
}