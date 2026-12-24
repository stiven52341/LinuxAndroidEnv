package org.linuxandroidenv.desktop;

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

  @Override
  public void start(Stage stage) {
    Label label = new Label(WelcomeMessage.forApp(APP_NAME));
    stage.setTitle(APP_NAME);
    stage.setScene(new Scene(new StackPane(label), WINDOW_WIDTH, WINDOW_HEIGHT));
    stage.show();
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
