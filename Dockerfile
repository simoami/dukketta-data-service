FROM node:10-alpine

# Install Python, Global Yarn dependencies
RUN apk --no-cache add --virtual native-deps \
  g++ gcc libgcc libstdc++ linux-headers make python curl && \
  yarn global add pm2
  # apk del native-deps

# Prepare workspace
RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app

ARG NODE_ENV
ENV NODE_ENV ${NODE_ENV:-production}
ARG HOST
ENV HOST ${HOST:-0.0.0.0}
ARG PORT
ENV PORT ${PORT:-8080}
ARG DB_HOST
ENV DB_PORT ${DB_PORT:-27017}
ARG DB_DATABASE
ENV DB_DATABASE ${DB_DATABASE:-dukketta}
ARG DB_USER
ENV DB_USER ${DB_USER:-dukketta-user}
ARG DB_PASSWORD
ENV DB_PASSWORD ${DB_PASSWORD}
ARG COMMIT_REF
ARG BUILD_DATE
ENV APP_COMMIT_REF=${COMMIT_REF}
ENV APP_BUILD_DATE=${BUILD_DATE}

# Downstream dependency install
COPY package.json /usr/src/app/
RUN yarn install --production=false

COPY . /usr/src/app
RUN chown -R node:node /usr/src/app/
USER node

RUN yarn build

# Expose ports needed to use Keymetrics.io
EXPOSE 80 8080 3000  443 43554
EXPOSE 3000

#CMD ["node", "server/server.js"]
CMD ["pm2-runtime", "start", "ecosystem.config.js"]
