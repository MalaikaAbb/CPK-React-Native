const { getDefaultConfig } = require('expo/metro-config');
const {
  getBundleModeMetroConfig,
} = require('react-native-worklets/bundleMode');

const config = getDefaultConfig(__dirname);

// Watch the .worklets/ output directory
config.watchFolders.push(
  require('path').resolve(
    __dirname,
    'node_modules/react-native-worklets/.worklets'
  )
);

// @copilotkit/react-native's useAttachments calls FileSystem.readAsStringAsync
// from the "expo-file-system" root, which throws on SDK 54+ (that API moved to
// "expo-file-system/legacy"). Redirect only CopilotKit's import to the legacy
// entry; the rest of the app keeps the new API.
const copilotKitDir = require('path').join(
  'node_modules',
  '@copilotkit',
  'react-native',
);
const previousResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = previousResolveRequest ?? context.resolveRequest;
  if (
    moduleName === 'expo-file-system' &&
    context.originModulePath.includes(copilotKitDir)
  ) {
    return resolve(context, 'expo-file-system/legacy', platform);
  }
  return resolve(context, moduleName, platform);
};

module.exports = getBundleModeMetroConfig(config);
