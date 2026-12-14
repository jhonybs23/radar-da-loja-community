FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY package.json build.js server.js db.js 001.sql ./
COPY web/ web/
RUN node build.js

FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --from=build /src/dist/ ./
COPY LICENSE ./
ENV NODE_ENV=production HOST=0.0.0.0 DATA_DIR=/data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
