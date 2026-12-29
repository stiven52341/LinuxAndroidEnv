package org.linuxandroidenv.engine;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Entry point of the sync engine service. */
@SpringBootApplication
public class EngineApplication {

  /**
   * Starts the engine.
   *
   * @param args command line arguments
   */
  public static void main(String[] args) {
    SpringApplication.run(EngineApplication.class, args);
  }
}
