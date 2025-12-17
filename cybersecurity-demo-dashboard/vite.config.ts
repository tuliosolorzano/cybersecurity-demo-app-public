import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Plugin to make CSS load asynchronously
function asyncCssPlugin() {
  return {
    name: 'async-css',
    transformIndexHtml(html: string) {
      // Find all <link rel="stylesheet"> tags and make them async
      return html.replace(
        /<link([^>]*rel=["']stylesheet["'][^>]*)>/g,
        (match, attrs) => {
          // Skip if already has media="print" (our critical CSS)
          if (attrs.includes('media=')) return match
          // Convert to async loading using media="print" trick
          return `<link${attrs} media="print" onload="this.media='all'" />`
        }
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), asyncCssPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    // Optimize module resolution for better tree-shaking
    mainFields: ['module', 'jsnext:main', 'jsnext'],
  },
  build: {
    // Remove manual chunking to avoid React 19 compatibility issues
    // Rely on lazy loading for code splitting instead
    chunkSizeWarningLimit: 1000, // Increase limit to 1000KB
    // Use esbuild for faster builds and better tree-shaking
    minify: 'esbuild',
    rollupOptions: {
      output: {
        // Optimize chunk names for better caching
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
      treeshake: {
        // More aggressive tree-shaking
        moduleSideEffects: false,
        preset: 'smallest',
        propertyReadSideEffects: false,
        tryCatchDeoptimization: false,
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true, // Exit if port is already in use
    hmr: {
      overlay: true, // Show errors in browser overlay
    },
  },
  css: {
    devSourcemap: true, // Enable source maps for CSS in dev
  },
})
