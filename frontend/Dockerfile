# Builds the Vite app and serves the static output with nginx.
# Optional - the normal `pnpm dev` / `npm run dev` workflow works fine
# without Docker; this is provided so `docker-compose up` can also serve
# the frontend end-to-end.
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --frozen-lockfile || npm install
COPY . .
ARG VITE_API_BASE_URL=http://localhost:8080
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN pnpm run build || npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
