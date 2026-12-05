'use client';

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { portalService, SolicitudServicioDTO } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

const INTERVALO_REFRESCO_MS = 5000;

const formatHora = (fechaHora: string) =>
  new Date(fechaHora).toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(v);

const mensajeDeError = (error: unknown, porDefecto: string) => {
  if (axios.isAxiosError(error) && typeof error.response?.data === 'string' && error.response.data) {
    return error.response.data;
  }
  return porDefecto;
};

export default function SolicitudesPendientesPage() {
  const [solicitudes, setSolicitudes] = useState<SolicitudServicioDTO[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [procesando, setProcesando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargar = useCallback(async () => {
    try {
      const pendientes = await portalService.listarPendientes();
      setSolicitudes(pendientes);
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(mensajeDeError(error, 'No se pudieron cargar los pedidos pendientes.'));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(cargar, INTERVALO_REFRESCO_MS);
    return () => clearInterval(intervalo);
  }, [cargar]);

  useEffect(() => {
    if (!aviso) return;
    const timeout = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(timeout);
  }, [aviso]);

  const resolver = async (solicitud: SolicitudServicioDTO, accion: 'confirmar' | 'rechazar') => {
    setProcesando(solicitud.id);
    try {
      if (accion === 'confirmar') {
        await portalService.confirmarSolicitud(solicitud.id);
        setAviso({
          tipo: 'ok',
          texto: `Confirmado: ${solicitud.nombreServicio} x${solicitud.cantidad} cargado a la habitación ${solicitud.numeroHabitacion}.`,
        });
      } else {
        await portalService.rechazarSolicitud(solicitud.id);
        setAviso({
          tipo: 'ok',
          texto: `Rechazado: ${solicitud.nombreServicio} x${solicitud.cantidad} de la habitación ${solicitud.numeroHabitacion}.`,
        });
      }
      setSolicitudes((previas) => previas.filter((s) => s.id !== solicitud.id));
    } catch (error) {
      setAviso({ tipo: 'error', texto: mensajeDeError(error, 'No se pudo procesar el pedido.') });
    } finally {
      setProcesando(null);
      cargar();
    }
  };

  return (
    <div className="container mx-auto py-10">
      <div className="flex items-baseline justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Pedidos del Portal</h1>
        <p className="text-sm text-slate-500">Se actualiza automáticamente cada 5 segundos</p>
      </div>

      {aviso && (
        <div
          role="status"
          className={`mb-6 rounded-md border px-4 py-3 text-sm ${
            aviso.tipo === 'ok'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {aviso.texto}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Pendientes ({solicitudes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {errorCarga && <p className="mb-4 text-sm text-red-600">{errorCarga}</p>}
          {cargando ? (
            <p className="text-sm text-slate-500">Cargando...</p>
          ) : solicitudes.length === 0 ? (
            <p className="text-sm text-slate-500">No hay pedidos pendientes.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-slate-600">
                    <th className="py-2 pr-4 font-medium">Habitación</th>
                    <th className="py-2 pr-4 font-medium">Huésped</th>
                    <th className="py-2 pr-4 font-medium">Servicio</th>
                    <th className="py-2 pr-4 font-medium text-right">Cantidad</th>
                    <th className="py-2 pr-4 font-medium text-right">Importe</th>
                    <th className="py-2 pr-4 font-medium">Hora</th>
                    <th className="py-2 font-medium text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitudes.map((solicitud) => (
                    <tr key={solicitud.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-semibold text-slate-900">{solicitud.numeroHabitacion}</td>
                      <td className="py-3 pr-4 text-slate-900">{solicitud.nombreTitular}</td>
                      <td className="py-3 pr-4 text-slate-900">{solicitud.nombreServicio}</td>
                      <td className="py-3 pr-4 text-right text-slate-900">{solicitud.cantidad}</td>
                      <td className="py-3 pr-4 text-right text-slate-900">
                        {formatCurrency(solicitud.precioUnitario * solicitud.cantidad)}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{formatHora(solicitud.fechaSolicitud)}</td>
                      <td className="py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            onClick={() => resolver(solicitud, 'confirmar')}
                            disabled={procesando !== null}
                          >
                            Confirmar
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => resolver(solicitud, 'rechazar')}
                            disabled={procesando !== null}
                          >
                            Rechazar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
