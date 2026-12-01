import webpack from 'webpack';
import { BuildOptions } from './types/buildOptions';
import buildLoader from './buildLoaders';
import { buildPugins } from './buildPlugins';
import buildResolvers from './buildResolvers';
import buildDevServer from './buildDevServer';

export function buildWebpackConfig(
  options: BuildOptions,
): webpack.Configuration {
  const {
    mode, paths, isDev, publicPath,
  } = options;
  return {
    mode,
    entry: paths.entry,
    output: {
      filename: '[name].[contenthash].js',
      path: paths.build,
      publicPath,
      clean: true,
    },
    resolve: buildResolvers(options),
    module: {
      rules: buildLoader(options),
    },
    plugins: buildPugins(options),
    devServer:  buildDevServer(options),
    devtool: isDev && 'inline-source-map',
  };
}
