FROM node:22-slim
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install --omit=dev

COPY prisma/ prisma/
RUN npx prisma generate

COPY src/ src/

ENV NODE_ENV=production
ENV PORT=3050
ENV NODE_OPTIONS=--max-old-space-size=256

EXPOSE 3050

CMD ["node", "src/index.js"]
