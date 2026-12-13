import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { createCorsDelegate, parseAllowedOrigins } from './config/cors';
import { swaggerSpec } from './docs/swagger';
import { createApiRouter } from './routes';
import { AppDeps, buildDeps } from './container';
import { notFoundHandler } from './middlewares/notFoundHandler';
import { errorHandler } from './middlewares/errorHandler';
import { createApiRateLimit } from './middlewares/rateLimit';

/**
 * Crea la aplicación Express. `overrides` permite inyectar dobles de prueba
 * (verificador de tokens, proveedor de identidad, repositorio de usuarios).
 */
export function createApp(overrides: Partial<AppDeps> = {}): Application {
  const app = express();
  const deps = buildDeps(overrides);

  // 1. Cabeceras de seguridad
  app.use(
    helmet({
      contentSecurityPolicy: false, // Permite cargar Swagger UI sin bloqueos CSP
    })
  );

  // Render (y Docker con proxy) termina TLS antes de Express: confiar en el primer proxy
  // para que req.protocol refleje https y la comparación de mismo origen funcione.
  app.set('trust proxy', 1);

  // 2. Configuración de CORS restringida a los orígenes de CORS_ORIGIN (ver config/cors.ts)
  app.use(cors(createCorsDelegate(parseAllowedOrigins(env.CORS_ORIGIN))));

  // Logging de solicitudes HTTP
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // 5. Documentación Swagger UI en /api/docs
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customSiteTitle: 'Salón de Estudio - API Docs (Swagger)',
    })
  );

  // Redirecciones amigables para /api-docs y /docs
  app.get('/api-docs', (_req: Request, res: Response) => {
    res.redirect('/api/docs');
  });
  app.get('/docs', (_req: Request, res: Response) => {
    res.redirect('/api/docs');
  });

  // Esquema OpenAPI en JSON
  app.get('/api/docs.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
  app.get('/api-docs.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // 6. Ruta raíz informativa
  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      name: 'Salón de Estudio Colaborativo - Backend API',
      status: 'active',
      sprint: 'Sprint 2: Perfil, Eliminar Cuenta y Salas (US-04, US-05, US-06, TS-02)',
      standards: 'TS-05: Contrato API y Errores Estándar',
      documentation: '/api/docs',
      health: '/api/health',
      endpoints: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/users/me',
        updateMe: 'PATCH /api/users/me',
        deleteMe: 'DELETE /api/users/me',
        username: 'POST /api/users/me/username',
        avatar: 'POST /api/users/me/avatar',
        // NUEVOS:
        createRoom: 'POST /api/rooms',
        listRooms: 'GET /api/rooms',
        getRoom: 'GET /api/rooms/:id',
      },
      archetypeEndpoint: '/api/archetype/data',
      timestamp: new Date().toISOString(),
    });
  });

  // Limitar antes del parseo, la autenticación y las consultas a Firestore.
  app.use('/api', createApiRateLimit(), express.json(), express.urlencoded({ extended: true }), createApiRouter(deps));

  // 8. Manejo de rutas 404 (no encontradas)
  app.use(notFoundHandler);

  // 9. Manejador de errores global con estándar TS-05
  app.use(errorHandler);

  return app;
}
