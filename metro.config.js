const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Enable inlineRequires to speed up app cold start and reduce initial memory usage
const prevGetTransformOptions = config.transformer?.getTransformOptions;
config.transformer = {
  ...config.transformer,
  getTransformOptions: async (entryPoints, options, getDependenciesOf) => {
    const prevOpts = prevGetTransformOptions
      ? await prevGetTransformOptions(entryPoints, options, getDependenciesOf)
      : {};
    return {
      ...prevOpts,
      transform: {
        ...(prevOpts.transform || {}),
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    };
  },
};

module.exports = withNativeWind(config, { input: "./global.css" });
