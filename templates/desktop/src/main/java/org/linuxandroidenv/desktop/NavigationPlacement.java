package org.linuxandroidenv.desktop;

/** Where the main navigation goes, depending on the space available. */
public enum NavigationPlacement {
  /** Rail at the side, for wide windows. */
  SIDE,
  /** Bar at the bottom, for narrow windows. */
  BOTTOM;

  private static final double WIDE_WINDOW = 768;

  /**
   * Chooses the placement for a window.
   *
   * @param width width of the window in pixels
   * @return the placement that leaves enough space for the content
   */
  public static NavigationPlacement forWidth(double width) {
    return width >= WIDE_WINDOW ? SIDE : BOTTOM;
  }
}
