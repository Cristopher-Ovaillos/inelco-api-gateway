import { type Request, type Response } from 'express';
import { config } from '../../config/index.ts';
import { sendSuccess } from '../../core/utils/responseHandler.ts';
import { rutasServicios, type NombreServicio } from '../gateway/rutas.ts';

type Estado = 'ok' | 'caido';

const consultarPing = async (destino: string): Promise<Estado> => {
    try {
        const respuesta = await fetch(`${destino}${config.api.prefix}/ping`, {
            signal: AbortSignal.timeout(3000),
        });
        if (respuesta.ok) {
            return 'ok';
        }
        return 'caido';
    } catch {
        return 'caido';
    }
};

export const health = async (_req: Request, res: Response): Promise<void> => {
    const estados: Record<NombreServicio, Estado> = { users: 'caido', tickets: 'caido', chat: 'caido' };
    const consultas = rutasServicios.map(async (ruta) => {
        estados[ruta.servicio] = await consultarPing(ruta.destino);
    });
    await Promise.all(consultas);
    sendSuccess(res, { gateway: 'ok', ...estados });
};