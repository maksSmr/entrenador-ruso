import { Router } from 'express';
import { asincrono } from '../utilidades/asincrono.js';
import { validar } from '../middlewares/validar.js';
import { verificarToken } from '../middlewares/verificarToken.js';
import { exigirRol } from '../middlewares/exigirRol.js';
import { resultadoOrdenEsquema } from '../utilidades/esquemas.js';
import { ROLES } from '../utilidades/constantes.js';
import * as servicio from '../servicios/orden.servicio.js';

const router = Router();
const soloAlumno = exigirRol(ROLES.ALUMNO);

router.post(
  '/orden/resultado',
  verificarToken,
  soloAlumno,
  validar(resultadoOrdenEsquema),
  asincrono(async (req, res) => {
    const { modo, clave, aciertos, total } = req.body;
    res.json(await servicio.guardarResultado({ modo, clave, aciertos, total }, req.usuario.id));
  }),
);

export default router;
