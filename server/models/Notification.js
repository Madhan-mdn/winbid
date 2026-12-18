import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const Notification = sequelize.define(
  'Notification',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'user_id',
    },
    auctionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      defaultValue: null,
      field: 'auction_id',
    },
    type: {
      type: DataTypes.ENUM(
        'outbid',
        'auction_won',
        'auction_ended',
        'ending_soon',
        'new_bid',
        'system'
      ),
      allowNull: false,
    },
    message: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: 'is_read',
    },
  },
  {
    tableName: 'notifications',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [
      {
        name: 'idx_notifications_user_read_created',
        fields: ['user_id', 'is_read', { name: 'created_at', order: 'DESC' }],
      },
    ],
  }
)

export default Notification