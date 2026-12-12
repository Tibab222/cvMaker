const path = require('path');
const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const { version } = require('./package.json');

// The app runs from the Vite builds; node_modules is there for the externalized native modules.
// Assets and the MCP bridge are copied as extraResource.
const SHIPPED = ['/package.json', '/dist', '/dist-electron', '/node_modules'];
const otherPlatformBinaries = new RegExp(`^/node_modules/onnxruntime-node/bin/napi-v3/(?!${process.platform}(/|$))`);

function shipped(file) {
  if (!file) return true;
  if (/^\/node_modules\/\.(bin|vite|cache)(\/|$)/.test(file) || otherPlatformBinaries.test(file)) return false;
  return SHIPPED.some((entry) => file === entry || file.startsWith(`${entry}/`));
}

module.exports = {
  packagerConfig: {
    appBundleId: 'com.electron.cv-maker',
    icon: path.resolve(__dirname, 'assets/logo'),
    extraResource: [
      path.resolve(__dirname, 'assets'),
      path.resolve(__dirname, 'dist-mcp')
    ],
    asar: {
      unpack: [
        '**/better-sqlite3/**/*',
        '**/@xenova/transformers/**/*',
        '**/sharp/**/*',
        '**/@img/**/*',
        '**/onnxruntime-node/**/*'
      ],
    },
    ignore: (file) => !shipped(file),
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      platforms: ['win32'],
      config: {
        name: 'cvmaker',
        authors: 'Thibaut Delahaie and contributors',
        description: 'A helper to make your CV, Fight the ATS, empower the job seeker, 100% locally, free and open source.',
        setupIcon: path.resolve(__dirname, 'assets/logo.ico'),
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },
    {
      name: '@electron-forge/maker-dmg',
      platforms: ['darwin'],
      config: (arch) => ({
        format: 'ULFO',
        name: `cv-maker-${arch}-${version}`,
      }),
    },
    {
      name: '@electron-forge/maker-deb',
      platforms: ['linux'],
      config: {
        options: {
          icon: path.resolve(__dirname, 'assets/logo.png'),
        }
      },
    },
    {
      name: '@electron-forge/maker-rpm',
      platforms: ['linux'],
      config: {},
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: false,
    }),
  ],
};
