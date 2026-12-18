import sequelize from '../config/database.js'
import User from './User.js'
import Auction from './Auction.js'
import AuctionImage from './AuctionImage.js'
import Bid from './Bid.js'
import Watchlist from './Watchlist.js'
import Notification from './Notification.js'

// Users <-> Auctions (Seller ownership)
User.hasMany(Auction, {
  foreignKey: 'sellerId',
  as: 'sellingAuctions',
  onDelete: 'RESTRICT',
})
Auction.belongsTo(User, {
  foreignKey: 'sellerId',
  as: 'seller',
  onDelete: 'RESTRICT',
})

// Users <-> Auctions (Winning buyer)
User.hasMany(Auction, {
  foreignKey: 'winnerId',
  as: 'wonAuctions',
  onDelete: 'SET NULL',
})
Auction.belongsTo(User, {
  foreignKey: 'winnerId',
  as: 'winner',
  onDelete: 'SET NULL',
})

// Auctions <-> AuctionImages (1:N)
Auction.hasMany(AuctionImage, {
  foreignKey: 'auctionId',
  as: 'images',
  onDelete: 'CASCADE',
})
AuctionImage.belongsTo(Auction, {
  foreignKey: 'auctionId',
  as: 'auction',
  onDelete: 'CASCADE',
})

// Auctions <-> Bids (1:N) & Users <-> Bids (1:N)
Auction.hasMany(Bid, {
  foreignKey: 'auctionId',
  as: 'bids',
  onDelete: 'RESTRICT',
})
Bid.belongsTo(Auction, {
  foreignKey: 'auctionId',
  as: 'auction',
  onDelete: 'RESTRICT',
})

User.hasMany(Bid, {
  foreignKey: 'bidderId',
  as: 'bids',
  onDelete: 'RESTRICT',
})
Bid.belongsTo(User, {
  foreignKey: 'bidderId',
  as: 'bidder',
  onDelete: 'RESTRICT',
})

// Users <-> Auctions via Watchlists (M:N)
User.belongsToMany(Auction, {
  through: Watchlist,
  foreignKey: 'userId',
  otherKey: 'auctionId',
  as: 'watchedAuctions',
})
Auction.belongsToMany(User, {
  through: Watchlist,
  foreignKey: 'auctionId',
  otherKey: 'userId',
  as: 'watchers',
})

// Direct links for querying Watchlist rows directly
User.hasMany(Watchlist, {
  foreignKey: 'userId',
  as: 'watchlistItems',
  onDelete: 'CASCADE',
})
Watchlist.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
  onDelete: 'CASCADE',
})

Auction.hasMany(Watchlist, {
  foreignKey: 'auctionId',
  as: 'watchlistEntries',
  onDelete: 'CASCADE',
})
Watchlist.belongsTo(Auction, {
  foreignKey: 'auctionId',
  as: 'auction',
  onDelete: 'CASCADE',
})

// Users <-> Notifications (1:N) & Auctions <-> Notifications (1:N)
User.hasMany(Notification, {
  foreignKey: 'userId',
  as: 'notifications',
  onDelete: 'CASCADE',
})
Notification.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user',
  onDelete: 'CASCADE',
})

Auction.hasMany(Notification, {
  foreignKey: 'auctionId',
  as: 'notifications',
  onDelete: 'SET NULL',
})
Notification.belongsTo(Auction, {
  foreignKey: 'auctionId',
  as: 'auction',
  onDelete: 'SET NULL',
})

export { sequelize, User, Auction, AuctionImage, Bid, Watchlist, Notification }