// Forces the mock-model layer before any test file loads, since the
// real-vs-mock decision in @app-core/repository-factory is made once at
// require time. Loaded via .mocharc.json's `require` array, so it applies
// regardless of host shell/platform.
process.env.USE_MOCK_MODEL = '1';
