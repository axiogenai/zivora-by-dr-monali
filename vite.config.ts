import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_ROUTES: Record<string, string> = {
  '/api/create-order': '/api/create-order.ts',
  '/api/verify-payment': '/api/verify-payment.ts',
  '/api/razorpay-webhook': '/api/razorpay-webhook.ts',
  '/api/order-status': '/api/order-status.ts',
  '/api/admin-orders': '/api/admin-orders.ts',
};

/**
 * Local Vite dev-server middleware that mounts all Vercel serverless
 * Razorpay routes during `npm run dev`. Secrets stay strictly server-side.
 */
function razorpayDevApiPlugin(): Plugin {
  return {
    name: 'razorpay-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = req.url?.split('?')[0];
        const modPath = pathname ? API_ROUTES[pathname] : undefined;
        if (!modPath) return next();

        const env = loadEnv('development', process.cwd(), '');
        for (const key of [
          'RAZORPAY_KEY_ID',
          'RAZORPAY_KEY_SECRET',
          'RAZORPAY_WEBHOOK_SECRET',
          'ADMIN_ACCESS_KEY',
        ]) {
          if (!process.env[key] && env[key]) {
            process.env[key] = env[key];
          }
        }

        try {
          const mod = await server.ssrLoadModule(modPath);
          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Internal API error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), razorpayDevApiPlugin()],
});
