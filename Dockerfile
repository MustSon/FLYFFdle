FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Backend bauen
RUN npx tsc -p tsconfig.build.json

EXPOSE 3001
CMD ["node", "dist/server/server.js"]
