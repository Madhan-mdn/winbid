import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const Bid = sequelize.define(
  'Bid',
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
    bidderId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'bidder_id',
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: {
        min: 0.01,
      },
    },
    createdAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'created_at',
    },
  },
  {
    tableName: 'bids',
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [
      {
        name: 'idx_bids_auction_amount',
        fields: ['auction_id', { name: 'amount', order: 'DESC' }],
      },
      {
        name: 'idx_bids_auction_created',
        fields: ['auction_id', { name: 'created_at', order: 'DESC' }],
      },
      {
        name: 'idx_bids_bidder_created',
        fields: ['bidder_id', { name: 'created_at', order: 'DESC' }],
      },
    ],
  }
)

export default Bid