const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const aliases = {
  '@shared/': path.resolve(projectRoot, '../backend/src'),
  '@web/': path.resolve(projectRoot, '../web/src'),
};

const config = getDefaultConfig(projectRoot);
config.watchFolders = [...(config.watchFolders ?? []), ...Object.values(aliases)];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  for (const [prefix, folder] of Object.entries(aliases)) {
    if (moduleName.startsWith(prefix)) {
      return context.resolveRequest(context, path.join(folder, moduleName.slice(prefix.length)), platform);
    }
  }
  const isPackage = !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
  if (isPackage && !context.originModulePath.startsWith(projectRoot + path.sep)) {
    const origin = path.join(projectRoot, 'package.json');
    return context.resolveRequest({ ...context, originModulePath: origin }, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
