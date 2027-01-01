FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --include=dev --no-audit --no-fund

COPY . .
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=8080
ENV TAPE_TV_DATA_DIR=/data/tape-tv

EXPOSE 8080

CMD ["node", "server.js"]
