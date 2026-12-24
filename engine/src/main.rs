//! Entry point of the sync engine service.

use std::env;

const DEFAULT_ADDRESS: &str = "0.0.0.0:8080";

#[tokio::main]
async fn main() {
    let address = env::var("ENGINE_ADDRESS").unwrap_or_else(|_| DEFAULT_ADDRESS.to_string());
    let listener = tokio::net::TcpListener::bind(&address)
        .await
        .unwrap_or_else(|error| panic!("cannot bind to {address}: {error}"));

    println!("engine listening on {address}");
    axum::serve(listener, engine::app())
        .await
        .expect("server error");
}
