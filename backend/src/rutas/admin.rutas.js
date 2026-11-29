import { Router } from 'express';
import { asincrono } from '../utilidades/asincrono.js';
import { verificarToken } from '../middlewares/verificarToken.js';
import { exigirRol } from '../middlewares/exigirRol.js';
import { ROLES } from '../utilidades/constantes.js';
import * as servicio from '../servicios/admin.servicio.js';

const router = Router();

router.get(
  '/panel/admin',
  verificarToken,
  exigirRol(ROLES.ADMIN),
  asincrono(async (_req, res) => {
    res.json(await servicio.panelAdmin());
  }),
);

export default router;
