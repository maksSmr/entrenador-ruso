import { Link } from 'react-router-dom';
import DocumentoTitulo from '../atomos/DocumentoTitulo';
import PracticaOrden from '../organismos/PracticaOrden';

export default function OrdenarLetras() {
  return (
    <>
      <DocumentoTitulo
        titulo="Ordenar letras · Entrenador de ruso"
        descripcion="Ordena letras cirílicas para formar palabras rusas y comprueba la pronunciación con el micrófono."
      />
      <section className="seccion">
        <p className="eyebrow">Práctica rápida</p>
        <h1>Ordenar letras</h1>
        <p className="texto-suave">
          Pulsa las letras en orden, escucha la palabra y repite con el micrófono. Todo en español.
        </p>
        <PracticaOrden modo="letras" />
        <p className="texto-pequeno"><Link to="/estudiar">← Volver a Estudiar</Link></p>
      </section>
    </>
  );
}
