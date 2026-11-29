-- SOLO DEMO / DESARROLLO: cuenta de administrador para probar /panel-admin.
-- Ejecutar después de la migración 010_rol_admin.sql y de la semilla 001.
-- Contraseña de prueba: 123456. Credencial de ejemplo, no usar en producción.
INSERT INTO usuarios (id, nombre, email, contrasena_hash, rol, email_verificado, verificado_en, xp, racha)
VALUES (6, 'Admin', 'admin@ejemplo.es', crypt('123456', gen_salt('bf', 10)), 'admin', true, NOW(), 0, 0)
ON CONFLICT (email) DO NOTHING;

SELECT setval(pg_get_serial_sequence('usuarios', 'id'), (SELECT MAX(id) FROM usuarios));
