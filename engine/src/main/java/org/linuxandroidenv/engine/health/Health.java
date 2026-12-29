package org.linuxandroidenv.engine.health;

/**
 * Body returned by the health endpoint.
 *
 * @param status always {@code "ok"} while the engine is able to serve requests
 * @param version version of the running engine
 */
public record Health(String status, String version) {}
