# Uma imagem por escola: as cores (EXPO_PUBLIC_*) são embutidas no build, então cada serviço do Dokploy
# passa os seus em "Build-time Arguments". Só API_ORIGIN é lido em runtime (CSP do nginx).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_BASE_DOMAIN
ARG EXPO_PUBLIC_COLOR_MAIN
ARG EXPO_PUBLIC_COLOR_ACCENT
ARG EXPO_PUBLIC_LOGO_URL
ARG EXPO_PUBLIC_CACHE_OFFLINE_DIAS=14
ARG EXPO_PUBLIC_NOTA_CASAS=1
RUN npx expo export --platform web

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# A imagem oficial aplica envsubst nos *.template (só nas variáveis definidas no ambiente).
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
EXPOSE 80

# Uma imagem por escola: as cores (EXPO_PUBLIC_*) são embutidas no build, então cada serviço do Dokploy
# passa os seus em "Build-time Arguments". Só API_ORIGIN é lido em runtime (CSP do nginx).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_BASE_DOMAIN
ARG EXPO_PUBLIC_COLOR_MAIN
ARG EXPO_PUBLIC_COLOR_ACCENT
ARG EXPO_PUBLIC_LOGO_URL
ARG EXPO_PUBLIC_CACHE_OFFLINE_DIAS=14
ARG EXPO_PUBLIC_NOTA_CASAS=1
RUN npx expo export --platform web

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# A imagem oficial aplica envsubst nos *.template (só nas variáveis definidas no ambiente).
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
EXPOSE 80

# apenas 
