package org.linuxandroidenv.desktop;

import java.util.List;
import javafx.geometry.Pos;
import javafx.scene.Node;
import javafx.scene.control.ScrollPane;
import javafx.scene.control.ToggleButton;
import javafx.scene.control.ToggleGroup;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Pane;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.StackPane;
import javafx.scene.layout.VBox;

/** Frame of the app: the main navigation and the open section, adapted to the window size. */
public final class AppShell extends BorderPane {

  private static final double CONTENT_WIDTH = 720;
  private static final double RAIL_WIDTH = 176;

  private final StackPane content = new StackPane();
  private final List<ToggleButton> buttons;

  /**
   * Creates the frame and opens the first section.
   *
   * @param sections sections of the app, at least one
   */
  public AppShell(List<Section> sections) {
    ToggleGroup group = new ToggleGroup();
    buttons = sections.stream().map(section -> createButton(section, group)).toList();
    content.setAlignment(Pos.TOP_CENTER);
    ScrollPane scroll = new ScrollPane(content);
    scroll.setFitToWidth(true);
    scroll.setStyle("-fx-background: -app-background; -fx-background-color: transparent;");
    setCenter(scroll);
    widthProperty()
        .map(width -> NavigationPlacement.forWidth(width.doubleValue()))
        .subscribe(this::placeNavigation);
    buttons.getFirst().fire();
  }

  private ToggleButton createButton(Section section, ToggleGroup group) {
    ToggleButton button = new ToggleButton(section.name());
    button.setToggleGroup(group);
    button.setMaxWidth(Double.MAX_VALUE);
    button.setOnAction(event -> {
      // Clicking the open section again must not leave the navigation without selection.
      button.setSelected(true);
      open(section);
    });
    return button;
  }

  private void open(Section section) {
    Node node = section.content().get();
    if (node instanceof Region region) {
      region.setMaxWidth(CONTENT_WIDTH);
    }
    content.getChildren().setAll(node);
  }

  private void placeNavigation(NavigationPlacement placement) {
    boolean side = placement == NavigationPlacement.SIDE;
    Pane navigation = side ? new VBox() : new HBox();
    navigation.getStyleClass().add("navigation");
    buttons.forEach(button -> HBox.setHgrow(button, Priority.ALWAYS));
    navigation.getChildren().setAll(buttons);
    if (side) {
      navigation.setPrefWidth(RAIL_WIDTH);
    }
    setLeft(side ? navigation : null);
    setBottom(side ? null : navigation);
  }
}
