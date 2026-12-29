FROM golang:1.26-alpine AS build
ARG GO_PROXY=https://proxy.golang.org,direct
ENV GOPROXY=$GO_PROXY CGO_ENABLED=0 GOTOOLCHAIN=local
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . ./
RUN go build -trimpath -ldflags="-s -w" -o /invites .

FROM alpine:3.22
COPY --from=build /invites /usr/local/bin/invites
USER nobody
EXPOSE 8080
CMD ["invites"]
