import { type Request, type Response, type NextFunction } from 'express';
import { config } from '../../config/index.ts';
import { AppError } from '../errors/AppError.ts';

// el token solo trae el sub: quien es esa persona en Inelco y que puede hacer lo sabe ms-users
export const resolverIdentidad = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // traemos el sub que guardo el middleware verificarToken en esta misma peticion
    const sub = res.locals.sub;
    // encodeURIComponent: el sub viaja como un solo dato de la direccion. sin codificar,
    // caracteres como | / ? # la pueden romper o hacer que apunte a otra ruta
    const url = config.servicios.users + '/api/internal/identidad/' + encodeURIComponent(sub);

    let respuesta;
    try {
        respuesta = await fetch(url);
    } catch (error) {
        throw new AppError('El servicio de usuarios no responde', 503, true);
    }

    // 404: la cuenta existe en Auth0 pero no esta unida a nadie de Inelco
    if (respuesta.status === 404) {
        throw new AppError('Tu cuenta no está habilitada en Inelco', 403, true);
    }

    const cuerpo: any = await respuesta.json();
    const identidad = cuerpo.data;

    if (!identidad.activo) {
        throw new AppError('Tu cuenta no está habilitada en Inelco', 403, true);
    }

    // limpiarCabeceras ya borro las x- que vinieran de afuera, asi que estas son las de nuestra base
    req.headers['x-usuario-id'] = identidad.usuario_id;
    req.headers['x-tipo-usuario'] = identidad.tipo;
    if (identidad.cliente_id) {
        req.headers['x-cliente-id'] = identidad.cliente_id;
    }
    if (identidad.empleado_id) {
        req.headers['x-empleado-id'] = identidad.empleado_id;
    }
    // una cabecera es texto: las listas viajan separadas por coma
    req.headers['x-permisos'] = identidad.permisos.join(',');
    req.headers['x-especialidades'] = identidad.especialidades.join(',');

    next();
};
