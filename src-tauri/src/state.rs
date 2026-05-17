use reqwest::Client;
use std::sync::atomic::AtomicBool;
use std::sync::Arc;

const USER_AGENT: &str = "VintagePack/1.0 (+https://github.com/Pixnop/VintagePack)";

#[derive(Clone)]
pub struct AppState {
    pub http: Client,
    /// Set to true to request the in-progress install to abort gracefully.
    pub cancel_install: Arc<AtomicBool>,
}

impl Default for AppState {
    fn default() -> Self {
        let http = Client::builder()
            .user_agent(USER_AGENT)
            .timeout(std::time::Duration::from_secs(60))
            .connect_timeout(std::time::Duration::from_secs(15))
            .build()
            .expect("reqwest client build");
        AppState {
            http,
            cancel_install: Arc::new(AtomicBool::new(false)),
        }
    }
}
