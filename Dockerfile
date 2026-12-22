FROM node:20-alpine
RUN mkdir -p /certs \
    && wget -O /certs/global-bundle.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 8001
CMD ["node", "server.js"]
