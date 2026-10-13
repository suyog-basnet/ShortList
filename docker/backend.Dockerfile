# ---- Build stage ----
FROM node:20-alpine AS build
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci
COPY backend/ .
RUN npm run build

# ---- Runtime stage ----
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# poppler-utils + tesseract power the OCR fallback for scanned PDFs
RUN apk add --no-cache poppler-utils tesseract-ocr tesseract-ocr-data-eng
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
RUN addgroup -S app && adduser -S app -G app \
    && mkdir -p /app/uploads && chown -R app:app /app/uploads
USER app
EXPOSE 3000
CMD ["node", "dist/main.js"]
