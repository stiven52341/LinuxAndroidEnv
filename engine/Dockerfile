FROM rust:1 AS build
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN cargo build --release

FROM debian:stable-slim
RUN useradd --system --no-create-home engine
COPY --from=build /app/target/release/engine /usr/local/bin/engine
USER engine
EXPOSE 8080
CMD ["engine"]
