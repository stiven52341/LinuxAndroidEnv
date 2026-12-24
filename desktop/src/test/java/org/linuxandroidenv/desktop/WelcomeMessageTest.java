package org.linuxandroidenv.desktop;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class WelcomeMessageTest {

  @Test
  void buildsWelcomeTextWithAppName() {
    assertEquals("Welcome to Notes", WelcomeMessage.forApp("Notes"));
  }

  @Test
  void stripsSurroundingWhitespace() {
    assertEquals("Welcome to Notes", WelcomeMessage.forApp("  Notes "));
  }

  @Test
  void rejectsBlankName() {
    assertThrows(IllegalArgumentException.class, () -> WelcomeMessage.forApp("  "));
  }

  @Test
  void rejectsNullName() {
    assertThrows(IllegalArgumentException.class, () -> WelcomeMessage.forApp(null));
  }
}
