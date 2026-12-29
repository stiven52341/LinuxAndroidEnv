package org.linuxandroidenv.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest
class DatabaseConfigurationTest {

  @TempDir private static Path directory;

  @Autowired private JdbcTemplate jdbcTemplate;

  @DynamicPropertySource
  static void useTemporaryDatabase(DynamicPropertyRegistry registry) {
    registry.add("engine.database.path", () -> databaseFile().toString());
  }

  private static Path databaseFile() {
    return directory.resolve("engine.db");
  }

  @Test
  void createsDatabaseAtConfiguredPath() {
    jdbcTemplate.execute("SELECT 1");

    assertTrue(Files.exists(databaseFile()));
  }

  @Test
  void enablesWriteAheadLogging() {
    assertEquals("wal", jdbcTemplate.queryForObject("PRAGMA journal_mode", String.class));
  }

  @Test
  void enforcesForeignKeys() {
    assertEquals(1, jdbcTemplate.queryForObject("PRAGMA foreign_keys", Integer.class));
  }
}
