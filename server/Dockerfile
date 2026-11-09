# syntax=docker/dockerfile:1

# Build context is this directory:  docker build -t show-cal-api server/
FROM golang:1.26-alpine AS build
WORKDIR /src
# Dependencies first, so source edits don't invalidate this layer.
COPY go.mod go.sum ./
RUN go mod download
COPY . .
# Static binary (no cgo) so it runs on the distroless static image.
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

# distroless/static ships CA certificates (needed for HTTPS to TVMaze) and nothing else.
# The binary embeds timezone data (time/tzdata), so user timezones resolve here too.
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
USER nonroot:nonroot
# Cloud Run injects PORT; 8080 is the default the server falls back to.
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["/api"]
