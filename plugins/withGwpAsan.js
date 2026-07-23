const { withAndroidManifest } = require('expo/config-plugins');

const withGwpAsan = (config) => {
  return withAndroidManifest(config, (config) => {
    const androidManifest = config.modResults.manifest;
    const app = androidManifest.application[0];

    if (!app.$['android:gwpAsanMode']) {
      app.$['android:gwpAsanMode'] = 'always';
    }

    return config;
  });
};

module.exports = withGwpAsan;
