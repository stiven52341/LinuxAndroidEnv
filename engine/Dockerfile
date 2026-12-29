FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn ./.mvn
COPY mvnw pom.xml ./
COPY src ./src
# Tests and linters run in CI, not while building the image.
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:25-jre
RUN useradd --system --no-create-home engine \
    && mkdir /data \
    && chown engine /data
COPY --from=build /app/target/engine.jar /app/engine.jar
USER engine
ENV ENGINE_DATABASE_PATH=/data/engine.db
VOLUME /data
EXPOSE 8080
# The SQLite driver loads a native library.
CMD ["java", "--enable-native-access=ALL-UNNAMED", "-jar", "/app/engine.jar"]
