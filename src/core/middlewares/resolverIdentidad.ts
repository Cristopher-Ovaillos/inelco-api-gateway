import { type Request, type Response, type NextFunction } from 'express';
import { config } from '../../config/index.ts';
import { AppError } from '../errors/AppError.ts';

// primera vez que entra: su cuenta de Auth0 todavia no esta unida a nadie.
// el correo se le pregunta a Auth0 con el mismo token, no se toma de la peticion, para que nadie diga ser otro
const unirPorEmail = async (url: string, autorizacion: string) => {
    const respuestaPerfil = await fetch('https://' + config.auth0.dominio + '/userinfo', {
        headers: { Authorization: autorizacion },
    });
    if (!respuestaPerfil.ok) {
        return null;
    }
    const perfil: any = await respuestaPerfil.json();
    // sin verificar, cualquiera podria registrarse con el correo de otro y quedarse con su cuenta
    if (!perfil.email_verified) {
        return null;
    }
    return fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: perfil.email }),
    });
};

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
        if (respuesta.status === 404) {
            respuesta = await unirPorEmail(url, req.headers.authorization as string);
        }
    } catch (error) {
        throw new AppError('No se pudo comprobar la identidad', 503, true);
    }

    // la cuenta existe en Auth0 pero no se pudo unir a nadie de Inelco
    if (respuesta === null || respuesta.status === 404) {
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
    // queda guardada por si responde el gateway mismo (GET /auth/me)
    res.locals.identidad = identidad;

    next();
};
