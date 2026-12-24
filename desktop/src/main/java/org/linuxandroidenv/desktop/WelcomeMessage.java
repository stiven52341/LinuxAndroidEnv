package org.linuxandroidenv.desktop;

/** Builds the text shown in the main window of the desktop app. */
public final class WelcomeMessage {

  private static final String TEMPLATE = "Welcome to %s";

  private WelcomeMessage() {}

  /**
   * Creates the welcome text for an application.
   *
   * @param appName the display name of the application, must not be blank
   * @return the welcome text
   * @throws IllegalArgumentException if {@code appName} is null or blank
   */
  public static String forApp(String appName) {
    if (appName == null || appName.isBlank()) {
      throw new IllegalArgumentException("appName must not be blank");
    }
    return TEMPLATE.formatted(appName.strip());
  }
}
