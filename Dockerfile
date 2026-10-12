# ETAPA 1: dependencias (deps)
FROM node:20-alpine AS deps
WORKDIR /app
# Primero solo los manifiestos para aprovechar la caché de Docker
COPY package.json package-lock.json ./
# Instalación exacta según package-lock.json (incluye devDependencies)
RUN npm ci

# ETAPA 2: compilación de TypeScript a JavaScript (builder)
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# nest build: genera el JavaScript en /app/dist
RUN npm run build

# ETAPA 3: imagen final de producción (runner)
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Solo dependencias de producción, sin TypeScript ni herramientas de test
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
EXPOSE 3000
CMD ["node", "dist/main"]
