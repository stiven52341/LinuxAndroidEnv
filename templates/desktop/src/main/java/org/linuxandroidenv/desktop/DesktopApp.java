package org.linuxandroidenv.desktop;

import java.io.IOException;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.control.Label;
import javafx.scene.layout.StackPane;
import javafx.stage.Stage;

/** JavaFX entry point of the desktop app. */
public class DesktopApp extends Application {

  private static final String APP_NAME = "LinuxAndroidEnv";
  private static final double WINDOW_WIDTH = 480;
  private static final double WINDOW_HEIGHT = 320;
  private static final Path DATA_FOLDER =
      Path.of(System.getProperty("user.home"), ".linuxandroidenv");
  private static final String DATABASE_FILE_NAME = "desktop.db";

  private Connection database;

  @Override
  public void init() throws IOException, SQLException {
    database = LocalDatabase.open(DATA_FOLDER, DATABASE_FILE_NAME);
  }

  @Override
  public void start(Stage stage) {
    Label label = new Label(WelcomeMessage.forApp(APP_NAME));
    stage.setTitle(APP_NAME);
    stage.setScene(new Scene(new StackPane(label), WINDOW_WIDTH, WINDOW_HEIGHT));
    stage.show();
  }

  @Override
  public void stop() throws SQLException {
    database.close();
  }

  /**
   * Launches the application.
   *
   * @param args command line arguments
   */
  public static void main(String[] args) {
    launch(args);
  }
}
