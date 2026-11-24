# Tahap 1: kompilasi
FROM golang:alpine AS build
ENV GOTOOLCHAIN=auto CGO_ENABLED=0
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN go build -o /out/rapiin .

# Tahap 2: image kecil untuk dijalankan
FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=build /out/rapiin /app/rapiin
RUN mkdir -p /app/uploads
ENV GIN_MODE=release PORT=8080
EXPOSE 8080
CMD ["/app/rapiin"]
