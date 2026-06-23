FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
COPY core/ ./core/
COPY messages/ ./messages/
COPY middlewares/ ./middlewares/
COPY models/ ./models/
COPY notification/ ./notification/
COPY repository/ ./repository/
COPY services/ ./services/
COPY endpoints/ ./endpoints/
COPY workers/ ./workers/
COPY mock-models/ ./mock-models/
COPY app.js bootstrap.js ./

RUN npm install --omit=dev

EXPOSE ${PORT:-3000}

CMD ["node", "app.js"]
