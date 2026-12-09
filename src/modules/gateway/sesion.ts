import { type Request, type Response } from 'express';
import { sendSuccess } from '../../core/utils/responseHandler.ts';

// el portal necesita saber quien inicio sesion para mostrar su nombre y armar el menu.
// resolverIdentidad ya se lo pregunto a ms-users, asi que solo hay que devolverlo
export const enviarSesion = (_req: Request, res: Response): void => {
    sendSuccess(res, res.locals.identidad);
};
