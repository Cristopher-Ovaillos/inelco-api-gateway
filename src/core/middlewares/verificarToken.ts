import { type Request, type Response, type NextFunction } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { config } from '../../config/index.ts';
import { AppError } from '../errors/AppError.ts';
import { logger } from '../../loaders/logger.ts';

//la direccion de nuestro Auth0 y de donde se bajan sus claves publicas
const emisor = 'https://' + config.auth0.dominio + '/';
const clavesPublicas = createRemoteJWKSet(new URL(emisor + '.well-known/jwks.json')); //buscamo la clave publica y guardamos para que no pedirle siempre a AUTH0 en cada intento

export const verificarToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const cabecera = req.headers.authorization;

    if (!cabecera) {
        throw new AppError('Se requiere iniciar sesión', 401, true);
    }

    const token = cabecera.replace('Bearer ', '');

    try {
        const resultado = await jwtVerify(token, clavesPublicas, {
            issuer: emisor,
            audience: config.auth0.audience,
        });
        //sub es lo que vincula mi bd con auth0
        res.locals.sub = resultado.payload.sub; // res.locals lo ofrece express para que un middleware le deje un dato al sigueitne osea las claves publicas
    } catch (error) {
        logger.warn(error, 'token rechazado');
        throw new AppError('El token no es válido o venció', 401, true);
    }

    next();
};
