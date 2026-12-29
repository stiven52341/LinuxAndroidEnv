package org.linuxandroidenv.desktop;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class NavigationPlacementTest {

  @Test
  void usesTheSideInWideWindows() {
    assertEquals(NavigationPlacement.SIDE, NavigationPlacement.forWidth(768));
  }

  @Test
  void usesTheBottomInNarrowWindows() {
    assertEquals(NavigationPlacement.BOTTOM, NavigationPlacement.forWidth(767));
  }
}
