import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
// https://vitejs.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        "delivery": resolve(__dirname, "delivery/index.html"),
        "returns": resolve(__dirname, "returns/index.html"),
        "lighting-size-guide": resolve(__dirname, "lighting-size-guide/index.html"),
        home: resolve(__dirname, 'index.html'),
        collection: resolve(__dirname, 'collection/index.html'),
        about: resolve(__dirname, 'about/index.html'),
        contact: resolve(__dirname, 'contact/index.html'),
        order: resolve(__dirname, 'order/index.html'),
      },
    },
  },
})
