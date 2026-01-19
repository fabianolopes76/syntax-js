# 1. Base - Instalando dependências apenas quando necessário
FROM node:20-alpine AS base
WORKDIR /app
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
RUN npm install

# 2. Development - Estágio para rodar o 'next dev'
FROM base AS dev
COPY . .
CMD ["npm", "run", "dev"]

# 3. Builder - Compilando o projeto para produção
FROM base AS builder
COPY . .
RUN npm run build

# 4. Runner - Servidor final de produção
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "start"]