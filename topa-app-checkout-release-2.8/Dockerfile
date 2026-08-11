FROM node:20-alpine

EXPOSE 3000
RUN apk add --no-cache openssl

WORKDIR /app
COPY package.json .

RUN npm install
COPY . .
RUN npm run build

# You'll probably want to remove this in production, it's here to make it easier to test things!
RUN rm -f prisma/dev.sqlite

CMD ["npm", "run", "docker-start"]
