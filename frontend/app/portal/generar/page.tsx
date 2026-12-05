'use client';

import { useState } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { portalService, estadiaService } from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

type ModoBusqueda = 'estadia' | 'habitacion';

const mensajeDeError = (error: unknown, porDefecto: string) => {
  if (axios.isAxiosError(error) && typeof error.response?.data === 'string' && error.response.data) {
    return error.response.data;
  }
  return porDefecto;
};

export default function GenerarPortalPage() {
  const [modo, setModo] = useState<ModoBusqueda>('habitacion');
  const [valor, setValor] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ estadiaId: number; url: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const generar = async (e: React.FormEvent) => {
    e.preventDefault();
    const texto = valor.trim();
    if (!texto) {
      setError(modo === 'estadia' ? 'Ingrese el ID de la estadía.' : 'Ingrese el número de habitación.');
      return;
    }

    setCargando(true);
    setError(null);
    setResultado(null);
    setCopiado(false);
    try {
      let estadiaId: number;
      if (modo === 'estadia') {
        estadiaId = Number(texto);
        if (!Number.isInteger(estadiaId) || estadiaId <= 0) {
          setError('El ID de estadía debe ser un número entero positivo.');
          return;
        }
      } else {
        const estadia = await estadiaService.buscarEstadia(texto);
        estadiaId = estadia.id;
      }

      const token = await portalService.generarToken(estadiaId);
      const base = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      setResultado({ estadiaId, url: `${base}/portal/${token}` });
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo generar el código QR.'));
    } finally {
      setCargando(false);
    }
  };

  const copiarEnlace = async () => {
    if (!resultado) return;
    try {
      await navigator.clipboard.writeText(resultado.url);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="container mx-auto py-10 max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-8 print:hidden">Portal del Huésped</h1>

      <Card className="mb-8 print:hidden">
        <CardHeader>
          <CardTitle>Generar código QR</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={generar} className="flex flex-col gap-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={modo === 'habitacion' ? 'default' : 'outline'}
                onClick={() => setModo('habitacion')}
              >
                Por número de habitación
              </Button>
              <Button
                type="button"
                variant={modo === 'estadia' ? 'default' : 'outline'}
                onClick={() => setModo('estadia')}
              >
                Por ID de estadía
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="valor">
                {modo === 'habitacion' ? 'Número de habitación (estadía activa)' : 'ID de estadía'}
              </Label>
              <div className="flex gap-2">
                <Input
                  id="valor"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  inputMode={modo === 'estadia' ? 'numeric' : 'text'}
                  placeholder={modo === 'habitacion' ? 'Ej: 3' : 'Ej: 1'}
                />
                <Button type="submit" disabled={cargando}>
                  {cargando ? 'Generando...' : 'Generar QR'}
                </Button>
              </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {resultado && (
        <Card>
          <CardContent className="flex flex-col items-center gap-6 py-8">
            <div className="text-center">
              <p className="text-2xl font-bold text-slate-900">Hotel Premier</p>
              <p className="text-slate-600">Escanee para ver su cuenta y pedir servicios</p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-slate-200">
              <QRCodeSVG value={resultado.url} size={320} marginSize={2} />
            </div>
            <p className="text-sm text-slate-600 break-all text-center max-w-md">{resultado.url}</p>
            <div className="flex gap-2 print:hidden">
              <Button onClick={() => window.print()}>Imprimir</Button>
              <Button variant="outline" onClick={copiarEnlace}>
                {copiado ? 'Enlace copiado' : 'Copiar enlace'}
              </Button>
              <a href={resultado.url} target="_blank" rel="noopener noreferrer">
                <Button variant="outline">Abrir portal</Button>
              </a>
            </div>
            <p className="text-xs text-slate-500 print:hidden">
              Estadía #{resultado.estadiaId}. El código es válido hasta el día del check-out.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
