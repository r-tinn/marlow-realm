FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY --chown=node:node game.js deeds.js skills.js rowing.js life.js nav.js server.js ./
COPY --chown=node:node public ./public
ENV SAVE_DIR=/data PORT=4173
USER node
EXPOSE 4173
CMD ["node","server.js"]
