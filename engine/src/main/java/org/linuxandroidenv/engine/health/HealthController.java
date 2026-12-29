package org.linuxandroidenv.engine.health;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Reports that the engine is running. */
@RestController
public class HealthController {

  private static final String STATUS_OK = "ok";

  private final String version;

  /**
   * Creates the controller.
   *
   * @param version version of the running engine
   */
  public HealthController(@Value("${engine.version}") String version) {
    this.version = version;
  }

  /**
   * Returns the current health of the engine.
   *
   * @return the health status and the engine version
   */
  @GetMapping("/health")
  public Health health() {
    return new Health(STATUS_OK, version);
  }
}
