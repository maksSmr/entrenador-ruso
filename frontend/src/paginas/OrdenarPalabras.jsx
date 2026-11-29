import { Link } from 'react-router-dom';
import DocumentoTitulo from '../atomos/DocumentoTitulo';
import PracticaOrden from '../organismos/PracticaOrden';

export default function OrdenarPalabras() {
  return (
    <>
      <DocumentoTitulo
        titulo="Ordenar palabras · Entrenador de ruso"
        descripcion="Ordena palabras rusas para formar oraciones y practica la pronunciación con el micrófono."
      />
      <section className="seccion">
        <p className="eyebrow">Práctica rápida</p>
        <h1>Ordenar palabras</h1>
        <p className="texto-suave">
          Forma la oración en ruso, escúchala y repítela. Si el micrófono no está disponible, puedes escribirla.
        </p>
        <PracticaOrden modo="palabras" />
        <p className="texto-pequeno"><Link to="/estudiar">← Volver a Estudiar</Link></p>
      </section>
    </>
  );
}
