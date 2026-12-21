//! Thin WebAssembly wrapper around Brave's `adblock` (`adblock-rust`) engine
//! for Shimmy Browser's extension service worker.

use adblock::Engine;
use adblock::request::Request;
use wasm_bindgen::prelude::*;

/// Compiled `adblock-rust` network request and cosmetic matcher.
#[wasm_bindgen]
pub struct AdblockEngine {
    engine: Engine,
}

#[wasm_bindgen]
impl AdblockEngine {
    /// Parses newline-delimited EasyList / EasyPrivacy / Adblock Plus rules.
    #[wasm_bindgen(constructor)]
    pub fn new(rules_text: &str) -> Self {
        Self {
            engine: Engine::new_with_list_text(rules_text),
        }
    }

    /// Loads an engine from bytes previously produced by [`Self::serialize`].
    #[wasm_bindgen(js_name = fromSerialized)]
    pub fn from_serialized(bytes: &[u8]) -> Result<AdblockEngine, JsValue> {
        let mut engine = Engine::default();
        engine.deserialize(bytes).map_err(|err| {
            JsValue::from_str(&format!("Failed to deserialize adblock engine: {err:?}"))
        })?;
        Ok(Self { engine })
    }

    /// Serializes the compiled engine into a compact binary snapshot.
    pub fn serialize(&self) -> Vec<u8> {
        self.engine.serialize()
    }

    /// Returns `true` when the request matches a blocking rule without an exception.
    #[wasm_bindgen(js_name = shouldBlock)]
    pub fn should_block(
        &self,
        url: &str,
        source_url: &str,
        request_type: &str,
        method: &str,
    ) -> bool {
        let Ok(request) = Request::new(url, source_url, request_type, method) else {
            return false;
        };
        let result = self.engine.check_network_request(&request);
        result.should_block()
    }

    /// Returns a CSS stylesheet hiding cosmetic ad selectors for `url`, or an empty string.
    #[wasm_bindgen(js_name = cosmeticCss)]
    pub fn cosmetic_css(&self, url: &str) -> String {
        let resources = self.engine.url_cosmetic_resources(url);
        if resources.hide_selectors.is_empty() {
            return String::new();
        }
        let mut selectors: Vec<&str> = resources.hide_selectors.iter().map(String::as_str).collect();
        selectors.sort_unstable();
        format!("{} {{ display: none !important; }}", selectors.join(", "))
    }

    /// Returns any scriptlet JavaScript generated for `url`, or an empty string.
    #[wasm_bindgen(js_name = injectedScript)]
    pub fn injected_script(&self, url: &str) -> String {
        self.engine.url_cosmetic_resources(url).injected_script
    }
}

#[cfg(test)]
mod tests {
    use super::AdblockEngine;

    #[test]
    fn blocks_matching_rules_and_respects_exceptions() {
        let rules = "\
||ads.example.com^
@@||ads.example.com/allowed.js^
";
        let engine = AdblockEngine::new(rules);
        assert!(engine.should_block(
            "https://ads.example.com/banner.png",
            "https://news.example.org/",
            "image",
            "GET"
        ));
        assert!(!engine.should_block(
            "https://ads.example.com/allowed.js",
            "https://news.example.org/",
            "script",
            "GET"
        ));
        assert!(!engine.should_block(
            "https://cdn.example.org/app.js",
            "https://news.example.org/",
            "script",
            "GET"
        ));
    }

    #[test]
    fn generates_cosmetic_css_for_matching_domain() {
        let rules = "\
example.org##.ad-banner
example.org###sponsored-box
";
        let engine = AdblockEngine::new(rules);
        let css = engine.cosmetic_css("https://example.org/article");
        assert!(css.contains(".ad-banner"));
        assert!(css.contains("#sponsored-box"));
        assert!(css.contains("display: none !important;"));
        assert!(engine.cosmetic_css("https://unrelated.example.net/").is_empty());
    }

    #[test]
    fn handles_malformed_urls_without_panicking() {
        let engine = AdblockEngine::new("||ads.example.com^");
        assert!(!engine.should_block("not-a-valid-url", "", "other", "GET"));
    }

    #[test]
    fn round_trips_serialized_engine() {
        let engine = AdblockEngine::new("||tracker.example.net^");
        let bytes = engine.serialize();
        assert!(!bytes.is_empty());

        let mut restored = adblock::Engine::default();
        assert!(restored.deserialize(&bytes).is_ok());
        let wrapped = AdblockEngine { engine: restored };
        assert!(wrapped.should_block(
            "https://tracker.example.net/pixel.gif",
            "https://site.example.org/",
            "image",
            "GET"
        ));
    }
}
