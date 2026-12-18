import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const AuctionImage = sequelize.define(
  'AuctionImage',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    auctionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'auction_id',
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: false,
      field: 'image_url',
    },
    publicId: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'public_id',
    },
    displayOrder: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: 'display_order',
    },
    isPrimary: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_primary',
    },
  },
  {
    tableName: 'auction_images',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [
      { name: 'idx_auction_images_auction_order', fields: ['auction_id', 'display_order'] },
    ],
  }
)

export default AuctionImage