-- Tercer rol: admin. Maestros y alumnos siguen funcionando igual.
-- El nombre del constraint coincide con el que PostgreSQL crea en la migración 001.
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
ALTER TABLE usuarios
  ADD CONSTRAINT usuarios_rol_check CHECK (rol IN ('admin', 'maestro', 'alumno'));

-- Para promover a un administrador en un entorno controlado, ejecuta a mano:
-- UPDATE usuarios SET rol = 'admin' WHERE email = 'tu-correo@ejemplo.es';
-- La semilla 002_admin_ejemplo.sql crea una cuenta de demostración; NO es automática.
