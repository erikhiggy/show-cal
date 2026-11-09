import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In dev, forward API calls to the Go server so the browser sees one origin
// (no CORS). Start it with `cd server && go run ./cmd/api`.
export default defineConfig({
	plugins: [react(), tailwindcss()],
	server: {
		proxy: {
			'/api': 'http://localhost:8080'
		}
	}
});
