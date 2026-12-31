FROM node:24-bookworm-slim
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY astro.config.mjs tsconfig.json ./
COPY data data
COPY specs specs
COPY scripts scripts
COPY src src
COPY public public
RUN npm run build && npm test
USER node
CMD ["node","node_modules/astro/bin/astro.mjs","preview","--host","0.0.0.0"]
