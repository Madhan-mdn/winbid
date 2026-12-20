import { Sequelize } from 'sequelize'

const isProduction = process.env.NODE_ENV === 'production'

function buildDialectOptions() {
  const sslEnv = String(process.env.DB_SSL || '').toLowerCase()

  if (sslEnv === 'true') {
    const rejectUnauthorized =
      String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false'
    return {
      ssl: {
        rejectUnauthorized,
        ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {}),
      },
    }
  }

  if (sslEnv === 'false') {
    return {}
  }

  // Local development default for MySQL 8 caching_sha2_password without TLS
  return isProduction ? {} : { allowPublicKeyRetrieval: true }
}

const commonOptions = {
  dialect: 'mysql',
  dialectOptions: buildDialectOptions(),
  timezone: '+00:00',
  logging: false,
  pool: {
    max: Number(process.env.DB_POOL_MAX) || 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
}

const connectionUrl = process.env.DATABASE_URL || process.env.MYSQL_URL

const sequelize = connectionUrl
  ? new Sequelize(connectionUrl, commonOptions)
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        ...commonOptions,
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
      }
    )

export default sequelize
