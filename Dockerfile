# LOKA - image untuk deploy (Fly.io).
# Rahasia tidak ada di sini: diberikan lewat variabel lingkungan saat jalan.
FROM node:26-bookworm-slim

WORKDIR /app

# Dependensi dulu supaya lapisan ini dipakai ulang kalau kode berubah.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Hanya yang dibutuhkan saat jalan.
COPY server.js ./
COPY src/ ./src/
COPY public/ ./public/

ENV NODE_ENV=production
ENV DATA_DIR=/data
ENV PORT=8080

# Folder token dan cache. Entrypoint berjalan sebagai root hanya untuk
# memperbaiki hak tulis volume, lalu server jalan sebagai user node.
RUN mkdir -p /data && chown node:node /data

COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]
