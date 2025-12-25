FROM node:20

WORKDIR /app

# Install netcat for DB wait loop
RUN apt-get update && apt-get install -y netcat-openbsd

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5000

CMD ["sh", "entrypoint.sh"]
