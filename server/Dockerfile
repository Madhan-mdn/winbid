FROM node:22-slim

WORKDIR /app

# Install production dependencies using lockfile for deterministic builds
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy backend application source
COPY . .

ENV NODE_ENV=production

EXPOSE 5000

CMD ["npm", "start"]
