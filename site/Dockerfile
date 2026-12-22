FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG API_URL
ENV API_URL=$API_URL
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

# next start : le serveur Next est nécessaire pour le proxy /api
CMD ["npm", "start"]
