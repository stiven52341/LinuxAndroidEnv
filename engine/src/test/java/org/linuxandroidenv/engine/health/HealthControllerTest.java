package org.linuxandroidenv.engine.health;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class HealthControllerTest {

  private static final String VERSION = "1.2.3";

  private final HealthController controller = new HealthController(VERSION);
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
  }

  @Test
  void reportsOkStatusAndVersion() {
    assertEquals(new Health("ok", VERSION), controller.health());
  }

  @Test
  void healthRouteReturnsJson() throws Exception {
    mockMvc
        .perform(get("/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("ok"))
        .andExpect(jsonPath("$.version").value(VERSION));
  }

  @Test
  void unknownRouteReturnsNotFound() throws Exception {
    mockMvc.perform(get("/missing")).andExpect(status().isNotFound());
  }
}
