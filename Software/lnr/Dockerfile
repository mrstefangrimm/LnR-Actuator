# Build and run image
# -------------------
# docker build -t lnr .
# docker run -d --rm -p 4201:80 lnr
# docker container list
# docker stop <container id>
# docker system prune -f

FROM node:26-alpine AS build

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

RUN npx ng build threeobject && npx ng build overlaybutton && npx ng build lnr

FROM nginx:alpine

COPY --from=build /usr/src/app/dist/lnr/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
