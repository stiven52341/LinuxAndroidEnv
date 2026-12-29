package org.linuxandroidenv.desktop;

import java.io.IOException;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import java.util.Objects;
import javafx.application.Application;
import javafx.scene.Node;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

/** JavaFX entry point of the desktop app. */
public class DesktopApp extends Application {

  private static final String APP_NAME = "LinuxAndroidEnv";
  private static final double WINDOW_WIDTH = 960;
  private static final double WINDOW_HEIGHT = 640;
  private static final double MIN_WIDTH = 360;
  private static final double MIN_HEIGHT = 480;
  private static final String THEME = "theme.css";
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
    stage.setTitle(APP_NAME);
    stage.setMinWidth(MIN_WIDTH);
    stage.setMinHeight(MIN_HEIGHT);
    stage.setScene(createScene());
    stage.show();
  }

  @Override
  public void stop() throws SQLException {
    database.close();
  }

  static Scene createScene() {
    AppShell shell =
        new AppShell(
            List.of(
                new Section("Home", () -> createPage(WelcomeMessage.forApp(APP_NAME))),
                new Section("Settings", () -> createPage("Settings"))));
    Scene scene = new Scene(shell, WINDOW_WIDTH, WINDOW_HEIGHT);
    scene
        .getStylesheets()
        .add(Objects.requireNonNull(DesktopApp.class.getResource(THEME)).toExternalForm());
    return scene;
  }

  private static Node createPage(String text) {
    Label title = new Label(text);
    title.getStyleClass().add("title");
    title.setWrapText(true);
    Label detail = new Label("Secondary text");
    detail.getStyleClass().add("muted");
    VBox group = new VBox(new Label("Row title"), detail);
    group.getStyleClass().add("group");
    VBox page = new VBox(title, group, new Button("Main action"));
    page.getStyleClass().add("page");
    return page;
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
