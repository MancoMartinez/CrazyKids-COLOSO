# COLOSO con servidor. La web se compila en la primera etapa; la imagen final lleva solo lo necesario para correr.
FROM node:22-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run servidor:web

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY src ./src
COPY --from=web /app/dist-servidor ./dist-servidor
USER node
CMD ["node", "--conditions=coloso-servidor", "server/index.js"]
