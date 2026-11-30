FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY index.html vite.config.js tailwind.config.js postcss.config.js ./
COPY client ./client
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

COPY server ./server
COPY --from=builder /app/dist ./dist

RUN mkdir -p /app/data

EXPOSE 3000
CMD ["node", "server/index.js"]

