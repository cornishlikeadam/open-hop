# Open Hop standalone server (API + tldraw TLSync websockets).
# Build from repo root: docker build -f deploy/Dockerfile -t open-hop-server .
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY api ./api
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8789
EXPOSE 8789
CMD ["node", "server/index.mjs"]
