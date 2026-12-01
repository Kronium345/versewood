/**
 * Registers the Google Sign-In iOS URL scheme from EXPO_PUBLIC_IOS_CLIENT_ID at prebuild
 * (copied from oq-agile-athletes). Used instead of @react-native-google-signin's own plugin,
 * which, without options, expects Firebase config files that Versewood doesn't have.
 * EAS builds read the variable from the EAS environment (.env files are in .easignore).
 */
const { createRunOncePlugin, IOSConfig, withInfoPlist } = require('expo/config-plugins');

function withGoogleSignInIosScheme(config) {
  const iosClientId = process.env.EXPO_PUBLIC_IOS_CLIENT_ID;
  if (!iosClientId?.includes('.apps.googleusercontent.com')) {
    console.warn(
      '[with-google-sign-in-ios-scheme] EXPO_PUBLIC_IOS_CLIENT_ID is missing: the Google Sign-In iOS URL scheme will not be added.',
    );
    return config;
  }

  const iosUrlScheme = `com.googleusercontent.apps.${iosClientId.replace('.apps.googleusercontent.com', '')}`;
  return withInfoPlist(config, (cfg) => {
    if (!IOSConfig.Scheme.hasScheme(iosUrlScheme, cfg.modResults)) {
      cfg.modResults = IOSConfig.Scheme.appendScheme(iosUrlScheme, cfg.modResults);
    }
    return cfg;
  });
}

module.exports = createRunOncePlugin(withGoogleSignInIosScheme, 'with-google-sign-in-ios-scheme');
