import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Disable React Compiler to reduce memory usage during development
    reactCompiler: false,

    // Explicitly set empty turbopack config to use webpack instead
    turbopack: {},

    // Optimize for memory usage
    experimental: {
        // Reduce memory by not pre-rendering all pages
        workerThreads: false,
        cpus: 1,
    },

    // Webpack configuration to optimize heavy dependencies
    webpack: (config, { isServer }) => {
        // Externalize heavy AI/ML libraries on server to reduce bundle size
        if (isServer) {
            config.externals = config.externals || [];
            config.externals.push({
                '@tensorflow/tfjs-core': 'commonjs @tensorflow/tfjs-core',
                '@tensorflow/tfjs-backend-webgl': 'commonjs @tensorflow/tfjs-backend-webgl',
                'face-api.js': 'commonjs face-api.js',
            });
        }

        // Optimize chunk splitting
        config.optimization = {
            ...config.optimization,
            splitChunks: {
                ...(config.optimization?.splitChunks || {}),
                chunks: 'all',
                cacheGroups: {
                    tensorflow: {
                        test: /[\\/]node_modules[\\/](@tensorflow|face-api)/,
                        name: 'tensorflow-vendor',
                        chunks: 'all',
                        priority: 10,
                    },
                },
            },
        };

        return config;
    },

    // Reduce source map size in development
    productionBrowserSourceMaps: false,
};

export default nextConfig;

