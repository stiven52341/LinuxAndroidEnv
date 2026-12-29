package org.linuxandroidenv.desktop;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalDatabaseTest {

  private static final String FILE_NAME = "app.db";

  @TempDir private Path directory;

  private Path folder;

  @BeforeEach
  void setUp() {
    folder = directory.resolve("data");
  }

  @Test
  void createsMissingFolderAndFile() throws Exception {
    LocalDatabase.open(folder, FILE_NAME).close();

    assertTrue(Files.exists(folder.resolve(FILE_NAME)));
  }

  @Test
  void keepsDataAfterReopening() throws Exception {
    try (Connection database = LocalDatabase.open(folder, FILE_NAME);
        Statement statement = database.createStatement()) {
      statement.executeUpdate("CREATE TABLE item (name TEXT)");
      statement.executeUpdate("INSERT INTO item VALUES ('saved')");
    }

    assertEquals("saved", queryText("SELECT name FROM item"));
  }

  @Test
  void enforcesForeignKeys() throws Exception {
    assertEquals("1", queryText("PRAGMA foreign_keys"));
  }

  @Test
  void rejectsFileThatIsNotDatabase() throws Exception {
    Files.createDirectories(folder);
    Files.writeString(
        folder.resolve(FILE_NAME), "this is plain text, not a SQLite database".repeat(50));

    assertThrows(SQLException.class, () -> LocalDatabase.open(folder, FILE_NAME));
  }

  private String queryText(String sql) throws Exception {
    try (Connection database = LocalDatabase.open(folder, FILE_NAME);
        Statement statement = database.createStatement();
        ResultSet result = statement.executeQuery(sql)) {
      result.next();
      return result.getString(1);
    }
  }
}
