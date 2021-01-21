FROM node:12-alpine

# Install Python, Global Yarn dependencies
RUN apk --no-cache add --virtual native-deps \
  g++ gcc libgcc libstdc++ linux-headers make python curl && \
  yarn global add pm2
# apk del native-deps

# Prepare workspace
RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app

ARG NODE_ENV=production
ENV NODE_ENV $NODE_ENV
ARG HOST
ENV HOST ${HOST:-0.0.0.0}
ARG PORT=8080
ENV PORT $PORT
ARG DB_HOST
ENV DB_PORT ${DB_PORT:-5432}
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

COPY . /usr/src/app
RUN chown -R node:node /usr/src/app/
USER node
RUN yarn install --production=false --immutable
RUN yarn build

# Expose ports needed to use Keymetrics.io
EXPOSE $PORT 9229 9230

#CMD ["node", "server/server"]
CMD ["pm2-runtime", "start", "ecosystem.config.js"]
