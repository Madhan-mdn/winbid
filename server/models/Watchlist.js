import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const Watchlist = sequelize.define(
  'Watchlist',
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
      allowNull: false,
      field: 'auction_id',
    },
  },
  {
    tableName: 'watchlists',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [
      {
        name: 'uq_watchlists_user_auction',
        unique: true,
        fields: ['user_id', 'auction_id'],
      },
      {
        name: 'idx_watchlists_auction_id',
        fields: ['auction_id'],
      },
    ],
  }
)

export default Watchlist