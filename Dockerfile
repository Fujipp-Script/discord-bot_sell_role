FROM node:20-bookworm-slim
# deps ของ Chromium
RUN apt-get update && apt-get install -y \
    libnss3 libx11-6 libx11-xcb1 libxcomposite1 libxdamage1 libxrandr2 \
    libasound2 libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0 \
    libcups2 libdbus-1-3 libdrm2 libgbm1 libgtk-3-0 libpangocairo-1.0-0 libpango-1.0-0 \
    libxshmfence1 libxkbcommon0 fonts-liberation \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY api/package*.json ./api/
RUN npm i && cd api && npm i && cd ..
COPY . .
RUN npx playwright install chromium
ENV PORT=3007
EXPOSE 3007
CMD ["node", "api/src/server.js"]