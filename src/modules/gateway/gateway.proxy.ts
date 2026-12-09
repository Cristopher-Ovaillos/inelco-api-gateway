import { type Application, type Request, type Response, type NextFunction } from 'express';
import { ServerResponse } from 'node:http';
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import { config } from '../../config/index.ts';
import { logger } from '../../loaders/logger.ts';
import { AppError } from '../../core/errors/AppError.ts';
import { type ApiErrorResponse } from '../../types/api.ts';
import { limpiarCabeceras } from '../../core/middlewares/limpiarCabeceras.ts';
import { rutasServicios, rutaCoincide, esRutaInterna, type RutaServicio } from './rutas.ts';
import { verificarToken } from '../../core/middlewares/verificarToken.ts';
import { resolverIdentidad } from '../../core/middlewares/resolverIdentidad.ts';
import { enviarSesion } from './sesion.ts';


const bloquearRutasInternas = (req: Request, _res: Response, next: NextFunction): void => {
    if (esRutaInterna(req.method, req.path)) {
        next(new AppError('Recurso no encontrado', 404, true));
        return;
    }
    next();
};

const crearProxy = (ruta: RutaServicio) => {
    return createProxyMiddleware({
        target: ruta.destino,
        changeOrigin: true,
        pathFilter: (rutaPedida: string) => {
            return rutaCoincide(rutaPedida, ruta.prefijos);
        },
        on: {
            proxyReq: (proxyReq, req) => {
                fixRequestBody(proxyReq, req as Request);
            },
            error: (err, _req, res) => {
                logger.error({ servicio: ruta.servicio, err: err.message }, 'el servicio no responde');
                if (!(res instanceof ServerResponse)) {
                    return;
                }
                if (res.headersSent) {
                    return;
                }
                const cuerpo: ApiErrorResponse = {
                    success: false,
                    statusCode: 503,
                    message: `El servicio ${ruta.servicio} no responde`,
                };
                res.statusCode = 503;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify(cuerpo));
            },
        },
    });
};


export const montarGateway = (app: Application): void => {
    app.use(config.api.prefix, limpiarCabeceras);
    app.use(bloquearRutasInternas);
    // el orden importa: resolverIdentidad usa el sub que deja verificarToken
    app.use(config.api.prefix, verificarToken);
    app.use(config.api.prefix, resolverIdentidad);
    // como se lee: el primer argumento dice cuando y el segundo que hacer.
    // app.use('/api', f) corre f con cualquier metodo en /api y en todo lo que cuelga de /api/ (no en /apix).
    // app.get('/api/auth/me', f) corre f solo con GET y esa direccion. va aca para que ya haya pasado por el token
    app.get(config.api.prefix + '/auth/me', enviarSesion);
    for (const ruta of rutasServicios) {
        app.use(crearProxy(ruta));
    }
};