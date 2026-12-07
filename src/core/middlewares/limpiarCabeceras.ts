import { type Request, type Response, type NextFunction } from "express";

//elimina las cabeceras con prefijo X- recibidas del cliente
//para evitar la suplantación de información interna (Header Spoofing).
export const limpiarCabeceras = (
    req: Request,
    _res: Response,
    next: NextFunction
): void => {

    const nombres = Object.keys(req.headers);

    for (const nombre of nombres) {
        if (nombre.startsWith("x-")) {
            delete req.headers[nombre];
        }
    }

    next();
};