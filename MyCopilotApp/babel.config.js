// Worklets Babel plugin options (react-native-worklets Bundle Mode, required by
// react-native-streamdown).
const workletsPluginOptions = {
  bundleMode: true,
  importForwarding: {
    moduleNames: ['remend'],
  },
};

module.exports = {
  presets: [
    // worklets: false — the preset would otherwise add react-native-worklets/plugin
    // on its own without the Bundle Mode options below, so it would run twice.
    ['babel-preset-expo', { worklets: false }],
  ],
  plugins: [
    '@babel/plugin-transform-export-namespace-from',
    // react-native-worklets/plugin has to be listed last.
    ['react-native-worklets/plugin', workletsPluginOptions],
  ],
};
