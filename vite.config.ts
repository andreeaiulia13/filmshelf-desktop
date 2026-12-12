import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const CSP_PLACEHOLDER = '<!--CSP-->'

const IMAGE_HOSTS = ['https://image.tmdb.org', 'https://media.themoviedb.org']

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  `img-src 'self' data: ${IMAGE_HOSTS.join(' ')}`,
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const contentSecurityPolicy = (): Plugin => ({
  name: 'filmshelf-csp',
  apply: 'build',
  transformIndexHtml: (html) => {
    if (!html.includes(CSP_PLACEHOLDER)) {
      throw new Error(`index.html is missing the ${CSP_PLACEHOLDER} placeholder`)
    }
    return html.replace(
      CSP_PLACEHOLDER,
      `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`,
    )
  },
})

export default defineConfig({
  base: './',
  plugins: [react(), contentSecurityPolicy()],
  server: {
    port: 5173,
    strictPort: true,
  },
})
