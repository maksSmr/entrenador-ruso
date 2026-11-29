import { Link } from 'react-router-dom';
import DocumentoTitulo from '../atomos/DocumentoTitulo';
import { EstadoCarga } from '../moleculas/Estado';
import useMaterialClase from '../hooks/useMaterialClase';
import { useAutenticacion } from '../hooks/useAutenticacion';
import PracticaOrden from '../organismos/PracticaOrden';

export default function OrdenarLetras() {
  const { tarjetas, cargando } = useMaterialClase();
  const { token } = useAutenticacion();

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
        {cargando ? (
          <EstadoCarga mensaje="Reuniendo palabras de tus clases…" />
        ) : (
          <PracticaOrden modo="letras" tarjetas={tarjetas} token={token} />
        )}
        <p className="texto-pequeno"><Link to="/estudiar">← Volver a Estudiar</Link></p>
      </section>
    </>
  );
}
