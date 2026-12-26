FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY app.js server.js ./
ENV PORT=5000
EXPOSE 5000
CMD ["node", "server.js"]