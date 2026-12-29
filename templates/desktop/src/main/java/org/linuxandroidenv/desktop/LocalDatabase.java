package org.linuxandroidenv.desktop;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import org.sqlite.SQLiteConfig;

/** SQLite database where the app keeps its own data, so that it works without the engine. */
public final class LocalDatabase {

  private static final String URL_PREFIX = "jdbc:sqlite:";

  private LocalDatabase() {}

  /**
   * Opens the database, creating the file and its folder when they do not exist.
   *
   * @param folder folder that contains the database file
   * @param fileName name of the database file
   * @return the open connection, which the caller must close
   * @throws IOException if the folder cannot be created
   * @throws SQLException if the file cannot be opened as a database
   */
  public static Connection open(Path folder, String fileName) throws IOException, SQLException {
    Files.createDirectories(folder);
    SQLiteConfig config = new SQLiteConfig();
    config.enforceForeignKeys(true);
    config.setJournalMode(SQLiteConfig.JournalMode.WAL);
    return config.createConnection(URL_PREFIX + folder.resolve(fileName));
  }
}
