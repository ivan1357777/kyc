// craco.config.js
module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      // Set fallback for Node.js core modules (e.g., "assert")
      webpackConfig.resolve.fallback = {
        ...webpackConfig.resolve.fallback,
        assert: require.resolve("assert/"),
      };

      // Optionally, ignore source map warnings (non-fatal)
      webpackConfig.ignoreWarnings = [
        {
          message: /Failed to parse source map/,
        },
      ];

      return webpackConfig;
    },
  },
};
