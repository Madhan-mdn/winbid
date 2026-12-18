import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const Auction = sequelize.define(
  'Auction',
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    sellerId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'seller_id',
    },
    winnerId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      defaultValue: null,
      field: 'winner_id',
    },
    title: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [10, 120],
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [20, 5000],
      },
    },
    category: {
      type: DataTypes.STRING(80),
      allowNull: false,
    },
    itemCondition: {
      type: DataTypes.STRING(50),
      allowNull: false,
      field: 'item_condition',
    },
    startingPrice: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      field: 'starting_price',
      validate: {
        min: 0.01,
      },
    },
    minBidIncrement: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      field: 'min_bid_increment',
      validate: {
        min: 0.01,
      },
    },
    currentHighestBid: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: null,
      field: 'current_highest_bid',
    },
    bidCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: 'bid_count',
    },
    startTime: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'start_time',
    },
    endTime: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'end_time',
    },
    status: {
      type: DataTypes.ENUM('upcoming', 'active', 'completed', 'cancelled'),
      allowNull: false,
      defaultValue: 'upcoming',
    },
  },
  {
    tableName: 'auctions',
    timestamps: true,
    underscored: true,
    validate: {
      endTimeAfterStartTime() {
        if (this.startTime && this.endTime && new Date(this.endTime) <= new Date(this.startTime)) {
          throw new Error('Auction end time must be after start time.')
        }
      },
    },
    indexes: [
      { name: 'idx_auctions_status_end_time', fields: ['status', 'end_time'] },
      { name: 'idx_auctions_category_status', fields: ['category', 'status'] },
      { name: 'idx_auctions_seller_id', fields: ['seller_id'] },
      { name: 'idx_auctions_winner_id', fields: ['winner_id'] },
    ],
  }
)

export default Auction