package org.linuxandroidenv.desktop;

import java.util.function.Supplier;
import javafx.scene.Node;

/**
 * Part of the app that the main navigation opens.
 *
 * @param name text of the navigation button
 * @param content creates the content each time the section opens
 */
public record Section(String name, Supplier<Node> content) {}
