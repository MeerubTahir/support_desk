# Production image: builds the Vite app, serves the static bundle.
#   docker build -t frontend --build-arg VITE_API_BASE_URL=https://api.example.com .
#
# VITE_API_BASE_URL must be available at BUILD time, not just runtime — Vite
# inlines import.meta.env.VITE_* values into the JS bundle when it builds, so
# setting it as a plain runtime env var on the running container would do
# nothing. Railway passes a service's environment variables as build args
# automatically for Dockerfile builds, so setting VITE_API_BASE_URL as a
# Railway variable on this service is enough — no extra Railway config needed.

FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# Final stage: a tiny static file server, not Node's full toolchain
FROM node:20-alpine
WORKDIR /app
RUN npm install -g serve@14

# Run as non-root
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/dist ./dist
USER app

# Railway assigns $PORT; default 4173 for local docker compose.
ENV PORT=4173
EXPOSE 4173

# -s enables SPA fallback: any unknown path (e.g. a direct load of
# /tickets/14) serves index.html instead of 404ing, so React Router's
# client-side routing can take over.
CMD ["sh", "-c", "serve -s dist -l ${PORT}"]
