import { Router } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler.ts';
import { health } from './health.controller.ts';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
    // #swagger.tags = ['Health']
    // #swagger.summary = 'Estado del gateway y de cada servicio, consultando el ping de cada uno'
    // #swagger.responses[200] = { description: 'gateway, users, tickets y chat en "ok" o "caido"' }
    return health(req, res);
}));

export default router;