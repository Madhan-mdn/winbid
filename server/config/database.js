import { Sequelize } from 'sequelize'

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    dialectOptions:
      process.env.NODE_ENV === 'production'
        ? { ssl: { rejectUnauthorized: true } }
        : { allowPublicKeyRetrieval: true },
    timezone: '+00:00',
    logging: false, // Change to console.log anytime you want to inspect raw SQL queries
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
)

export default sequelize