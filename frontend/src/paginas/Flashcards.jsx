import { Link } from 'react-router-dom';
import DocumentoTitulo from '../atomos/DocumentoTitulo';
import Insignia from '../atomos/Insignia';
import { EstadoCarga, EstadoError, EstadoVacio } from '../moleculas/Estado';
import PracticaTarjetas from '../organismos/PracticaTarjetas';
import useMaterialClase from '../hooks/useMaterialClase';

const LIMITE = 40;

/** Flashcards centralizadas: reúne las tarjetas de todos los cursos del alumno. */
export default function Flashcards() {
  const { tarjetas, cargando, error, recargar: cargar } = useMaterialClase({
    limite: LIMITE,
    mensajeError: 'No se pudieron cargar tus flashcards.',
  });

  return (
    <>
      <DocumentoTitulo
        titulo="Flashcards · Entrenador de ruso"
        descripcion="Practica todas tus tarjetas con audio, traducción y repaso espaciado."
      />
      <section className="seccion">
        <p className="eyebrow">Práctica rápida</p>
        <h1>Flashcards</h1>
        <p className="texto-suave">
          Tarjetas de todos tus cursos. Al responder se actualiza tu caja Leitner, igual que en el repaso.
        </p>
        <Insignia tono="neutro">Máximo {LIMITE} tarjetas por ronda</Insignia>

        {cargando ? <EstadoCarga mensaje="Reuniendo tus tarjetas…" /> : null}
        {error ? <EstadoError mensaje={error} onReintentar={cargar} /> : null}
        {!cargando && !error && tarjetas.length === 0 ? (
          <EstadoVacio titulo="Todavía no hay tarjetas" mensaje="Entra en un curso y añade lecciones para ver sus tarjetas aquí.">
            <Link className="enlace-boton" to="/estudiar">Volver a Estudiar</Link>
          </EstadoVacio>
        ) : null}

        {!cargando && !error && tarjetas.length ? (
          <PracticaTarjetas tarjetas={tarjetas} idioma="ruso" />
        ) : null}

        <p className="texto-pequeno">
          <Link to="/estudiar">← Volver al menú de estudio</Link>
        </p>
      </section>
    </>
  );
}
