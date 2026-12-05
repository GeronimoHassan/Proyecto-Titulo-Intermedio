'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';
import { portalService, PortalHuespedDTO, EstadoSolicitud } from '@/services/api';

const INTERVALO_REFRESCO_MS = 10000;
const CANTIDAD_MAXIMA = 10;

type EstadoCarga = 'cargando' | 'ok' | 'invalido' | 'vencido' | 'error';

const ETIQUETA_ESTADO: Record<EstadoSolicitud, { texto: string; clase: string }> = {
  PENDIENTE: { texto: 'Pendiente', clase: 'bg-amber-100 text-amber-800' },
  CONFIRMADA: { texto: 'Confirmado', clase: 'bg-green-100 text-green-800' },
  RECHAZADA: { texto: 'Rechazado', clase: 'bg-red-100 text-red-800' },
};

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(v);

const formatFecha = (fecha: string) =>
  new Date(fecha + 'T00:00:00').toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

const formatHora = (fechaHora: string) =>
  new Date(fechaHora).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const mensajeDeError = (error: unknown, porDefecto: string) => {
  if (axios.isAxiosError(error) && typeof error.response?.data === 'string' && error.response.data) {
    return error.response.data;
  }
  return porDefecto;
};

export default function PortalHuespedPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [datos, setDatos] = useState<PortalHuespedDTO | null>(null);
  const [estado, setEstado] = useState<EstadoCarga>('cargando');
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [enviando, setEnviando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargar = useCallback(async () => {
    if (!token) return;
    try {
      const respuesta = await portalService.obtenerDatosPortal(token);
      setDatos(respuesta);
      setEstado('ok');
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 404) {
        setEstado('invalido');
      } else if (status === 410) {
        setEstado('vencido');
      } else {
        // Falla de red puntual: si ya había datos se siguen mostrando.
        setEstado((previo) => (previo === 'ok' ? 'ok' : 'error'));
      }
    }
  }, [token]);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(cargar, INTERVALO_REFRESCO_MS);
    return () => clearInterval(intervalo);
  }, [cargar]);

  const cambiarCantidad = (codigo: string, delta: number) => {
    setCantidades((previas) => {
      const actual = previas[codigo] ?? 1;
      const nueva = Math.min(CANTIDAD_MAXIMA, Math.max(1, actual + delta));
      return { ...previas, [codigo]: nueva };
    });
  };

  const pedir = async (codigo: string, nombre: string) => {
    if (!token) return;
    const cantidad = cantidades[codigo] ?? 1;
    setEnviando(codigo);
    setAviso(null);
    try {
      await portalService.solicitarServicio(token, codigo, cantidad);
      setAviso({
        tipo: 'ok',
        texto: `Pedido enviado: ${nombre} x${cantidad}. Recepción lo confirmará en breve.`,
      });
      setCantidades((previas) => ({ ...previas, [codigo]: 1 }));
      await cargar();
    } catch (error) {
      setAviso({
        tipo: 'error',
        texto: mensajeDeError(error, 'No pudimos enviar su pedido. Intente nuevamente.'),
      });
    } finally {
      setEnviando(null);
    }
  };

  if (estado === 'cargando') {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
        <p className="text-lg text-slate-600">Cargando su información...</p>
      </div>
    );
  }

  if (estado !== 'ok' || !datos) {
    const mensajes: Record<Exclude<EstadoCarga, 'cargando' | 'ok'>, { titulo: string; texto: string }> = {
      invalido: {
        titulo: 'Código no válido',
        texto: 'No encontramos este código QR. Por favor, acérquese a recepción para obtener uno nuevo.',
      },
      vencido: {
        titulo: 'Su estadía finalizó',
        texto: 'Este código QR ya no está activo. ¡Gracias por elegir Hotel Premier!',
      },
      error: {
        titulo: 'Sin conexión',
        texto: 'No pudimos cargar su información en este momento. Intente nuevamente en unos instantes.',
      },
    };
    const mensaje = mensajes[estado === 'ok' ? 'error' : estado];
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center px-6 text-center">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-sm w-full">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">{mensaje.titulo}</h1>
          <p className="text-base text-slate-600">{mensaje.texto}</p>
          {estado === 'error' && (
            <button
              onClick={() => {
                setEstado('cargando');
                cargar();
              }}
              className="mt-6 w-full h-12 rounded-xl bg-slate-900 text-white text-base font-semibold active:bg-slate-700"
            >
              Reintentar
            </button>
          )}
        </div>
      </div>
    );
  }

  const saldoCero = datos.saldoPendiente <= 0;
  const totalConsumos = datos.consumos.reduce((acc, c) => acc + c.monto * c.cantidad, 0);

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      <header className="bg-slate-900 text-white px-6 py-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Hotel Premier</h1>
        <p className="text-lg mt-2 text-slate-300">
          Habitación <span className="font-bold text-white">{datos.numeroHabitacion}</span>
        </p>
        <p className="text-sm text-slate-400">{datos.categoriaHabitacion.replace(/_/g, ' ')}</p>
      </header>

      <main className="max-w-md mx-auto px-4 mt-6 flex flex-col gap-4">
        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Su estadía</h2>
          <div className="flex flex-col gap-3 text-base">
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Titular</span>
              <span className="font-semibold text-slate-900 text-right">{datos.nombreTitular}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Check-in</span>
              <span className="font-semibold text-slate-900">{formatFecha(datos.checkIn)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Check-out</span>
              <span className="font-semibold text-slate-900">{formatFecha(datos.checkOut)}</span>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Consumos</h2>
          {datos.consumos.length === 0 ? (
            <p className="text-base text-slate-500">No hay consumos registrados.</p>
          ) : (
            <>
              <ul className="flex flex-col divide-y divide-slate-200">
                {datos.consumos.map((consumo, idx) => (
                  <li key={idx} className="py-3 flex justify-between items-start gap-4">
                    <div>
                      <p className="text-base font-medium text-slate-900">
                        {consumo.descripcion}
                        {consumo.cantidad > 1 && ` (x${consumo.cantidad})`}
                      </p>
                      <p className="text-sm text-slate-500">{formatFecha(consumo.fecha)}</p>
                    </div>
                    <p className="text-base font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(consumo.monto * consumo.cantidad)}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t border-slate-200 pt-3 mt-1 text-base">
                <span className="text-slate-600 font-medium">Total consumos</span>
                <span className="font-bold text-slate-900">{formatCurrency(totalConsumos)}</span>
              </div>
            </>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Su cuenta</h2>
          <div className="flex flex-col gap-3 text-base">
            <div className="flex justify-between">
              <span className="text-slate-600">Total facturado</span>
              <span className="font-semibold text-slate-900">{formatCurrency(datos.totalFactura)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Total pagado</span>
              <span className="font-semibold text-slate-900">{formatCurrency(datos.totalPagado)}</span>
            </div>
            <div className="flex justify-between items-center border-t border-slate-200 pt-3 mt-1">
              <span className="text-slate-600 font-medium">Saldo pendiente</span>
              <span className={`text-xl font-bold ${saldoCero ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(datos.saldoPendiente)}
              </span>
            </div>
            {datos.estadoFactura === 'SIN_FACTURA' && (
              <p className="text-sm text-slate-500">
                La factura se emitirá al momento del check-out.
              </p>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Pedir servicios</h2>
          {aviso && (
            <p
              role="status"
              className={`mb-4 rounded-xl px-4 py-3 text-base ${
                aviso.tipo === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}
            >
              {aviso.texto}
            </p>
          )}
          <ul className="flex flex-col gap-4">
            {datos.servicios.map((servicio) => {
              const cantidad = cantidades[servicio.codigo] ?? 1;
              return (
                <li key={servicio.codigo} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-between items-start gap-4">
                    <p className="text-base font-semibold text-slate-900">{servicio.nombre}</p>
                    <p className="text-base text-slate-700 whitespace-nowrap">
                      {formatCurrency(servicio.precioUnitario)}
                      <span className="text-sm text-slate-500"> / {servicio.unidad}</span>
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Restar cantidad de ${servicio.nombre}`}
                      onClick={() => cambiarCantidad(servicio.codigo, -1)}
                      disabled={cantidad <= 1}
                      className="h-12 w-12 rounded-xl border border-slate-300 text-2xl font-bold text-slate-900 disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-xl font-semibold text-slate-900">{cantidad}</span>
                    <button
                      type="button"
                      aria-label={`Sumar cantidad de ${servicio.nombre}`}
                      onClick={() => cambiarCantidad(servicio.codigo, 1)}
                      disabled={cantidad >= CANTIDAD_MAXIMA}
                      className="h-12 w-12 rounded-xl border border-slate-300 text-2xl font-bold text-slate-900 disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => pedir(servicio.codigo, servicio.nombre)}
                      disabled={enviando !== null}
                      className="ml-auto h-12 flex-1 rounded-xl bg-slate-900 text-white text-base font-semibold active:bg-slate-700 disabled:opacity-50"
                    >
                      {enviando === servicio.codigo ? 'Enviando...' : 'Pedir'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Mis pedidos</h2>
          {datos.solicitudes.length === 0 ? (
            <p className="text-base text-slate-500">Todavía no realizó pedidos.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-slate-200">
              {datos.solicitudes.map((solicitud) => {
                const etiqueta = ETIQUETA_ESTADO[solicitud.estado];
                return (
                  <li key={solicitud.id} className="py-3 flex justify-between items-center gap-4">
                    <div>
                      <p className="text-base font-medium text-slate-900">
                        {solicitud.nombreServicio} x{solicitud.cantidad}
                      </p>
                      <p className="text-sm text-slate-500">{formatHora(solicitud.fechaSolicitud)}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${etiqueta.clase}`}>
                      {etiqueta.texto}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <footer className="text-center text-sm text-slate-500 mt-2 px-6">
          Ante cualquier consulta, comuníquese con recepción.
        </footer>
      </main>
    </div>
  );
}
