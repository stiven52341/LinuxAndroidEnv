//! LinuxAndroidEnv sync engine.
//!
//! This crate exposes the HTTP application so it can be tested without
//! binding a network socket.

pub mod health;

use axum::{Router, routing::get};

/// Builds the engine's HTTP application with all of its routes.
pub fn app() -> Router {
    Router::new().route("/health", get(health::health))
}
