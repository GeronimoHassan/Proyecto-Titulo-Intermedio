import axios from 'axios';
import { Huesped, UsuarioDTO, PersonaJuridicaDTO, BusquedaResponsablePagoDTO, ConsumoDTO, DatosFacturaDTO, FacturaDTO, TipoPagoDTO, ResponsablePagoDTO, BusquedaFacturaResponsableDTO, NotaCredito } from '../types';

const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
const API_URL = `${baseURL}/api`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authService = {
  login: async (credentials: UsuarioDTO) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
};

export const huespedService = {
  getAll: async (params?: {
    apellido?: string;
    nombres?: string;
    tipoDocumento?: string;
    numeroDocumento?: string;
  }) => {
    try {
      const response = await api.get<Huesped[]>('/huespedes', { params });
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        return [];
      }
      throw error;
    }
  },
  getById: async (id: number) => {
    const response = await api.get<Huesped>(`/huespedes/${id}`);
    return response.data;
  },
  create: async (huesped: Huesped) => {
    try {
      const response = await api.post<Huesped>('/huespedes', huesped);
      return { success: true, data: response.data };
    } catch (error: any) {
      if (error.response && error.response.status === 409) {
        return { success: false, status: 409, message: error.response.data };
      }
      throw error;
    }
  },
  update: async (id: number, huesped: Huesped) => {
    try {
      const response = await api.put<Huesped>(`/huespedes/${id}`, huesped);
      return { success: true, data: response.data };
    } catch (error: any) {
      if (error.response && error.response.status === 409) {
        return { success: false, status: 409, message: error.response.data };
      }
      throw error;
    }
  },
  delete: async (id: number) => {
    const response = await api.delete(`/huespedes/${id}`);
    return response.data;
  },
  getByIds: async (ids: number[]) => {
    
    const response = await api.post<Huesped[]>('/huespedes/lista', ids);
    return response.data;
  }
};

export const estadiaService = {
  buscarEstadia: async (numeroHabitacion: string) => {
    const response = await api.get(`/estadias/${numeroHabitacion}`);
    return response.data;
  },
  getConsumos: async (idEstadia: number) => {
    const response = await api.get<ConsumoDTO[]>(`/estadias/consumos/${idEstadia}`);
    return response.data;
  }
};

export const facturacionService = {
  generarFactura: async (datos: DatosFacturaDTO) => {
    const response = await api.post<number>('/facturar', datos);
    return response.data;
  },
  getFacturaPdf: async (id: number) => {
    const response = await api.get(`/facturar/pdf/${id}`, {
      responseType: 'arraybuffer'
    });
    return response.data;
  }
};

export const responsablePagoService = {
  darAltaPersonaFisica: async (idHuesped: number) => {
    try {
      const response = await api.post(`/responsablePago/personaFisica/${idHuesped}`);
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        throw new Error('Huesped no encontrado');
      }
      throw error;
    }
  },
  buscarPersonaJuridica: async (params: BusquedaResponsablePagoDTO) => {
    try {
      const response = await api.get<PersonaJuridicaDTO[]>('/responsablePago/personaJuridica', { params });
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        return [];
      }
      throw error;
    }
  },
  buscarResponsablePago: async (params: BusquedaResponsablePagoDTO) => {
    try {
      const response = await api.get<ResponsablePagoDTO[]>('/responsablePago', { params });
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        return [];
      }
      throw error;
    }
  },
  darAltaPersonaJuridica: async (persona: PersonaJuridicaDTO) => {
    const response = await api.post('/responsablePago/personaJuridica', persona);
    return response.data;
  },
  getPersonaJuridicaById: async (id: number) => {
    const response = await api.get<PersonaJuridicaDTO>(`/responsablePago/personaJuridica/${id}`);
    return response.data;
  },
  modificarPersonaJuridica: async (id: number, persona: PersonaJuridicaDTO) => {
    const response = await api.put<PersonaJuridicaDTO>(`/responsablePago/personaJuridica/${id}`, persona);
    return response.data;
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/responsablePago/${id}`);
      return { success: true, data: response.data };
    } catch (error: any) {
      if (error.response && error.response.status === 409) {
        return { success: false, status: 409 };
      }
      throw error;
    }
  }
};

export const facturaService = {
  getByRoom: async (numeroHabitacion: string) => {
    const response = await api.get<FacturaDTO[]>(`/facturar/${numeroHabitacion}`);
    return response.data;
  },
  obtenerFacturasPorResponsable: async (params: BusquedaFacturaResponsableDTO) => {
    try {
      const response = await api.get<FacturaDTO[]>('/facturar', { params });
      return response.data;
    } catch (error: any) {
      if (error.response && error.response.status === 404) {
        return [];
      }
      throw error;
    }
  }
};

export const pagoService = {
  pagar: async (idFactura: number, pagos: TipoPagoDTO[]) => {
    const response = await api.post(`/pago/pagar/${idFactura}`, pagos);
    return response.data;
  },
};

export const notaCreditoService = {
  crearNotaCredito: async (facturasIds: number[]) => {
    const response = await api.post<number>('/notaCredito', facturasIds);
    return response.data;
  },
  generarPDFNotaCredito: async (id: number) => {
    const response = await api.get(`/notaCredito/${id}`, {
      responseType: 'arraybuffer'
    });
    return response.data;
  }
};

export const listadosService = {
  listarCheques: async (desde: string, hasta: string) => {
    const response = await api.get('/listados/cheques', { params: { desde, hasta } });
    return response.data;
  },
  listarIngresos: async (desde: string, hasta: string) => {
    const response = await api.get('/listados/ingresos', { params: { desde, hasta } });
    return response.data;
  },
};

// ---- Portal del Huésped ----

export type EstadoSolicitud = 'PENDIENTE' | 'CONFIRMADA' | 'RECHAZADA';

export interface ConsumoPortalDTO {
  descripcion: string;
  monto: number;
  cantidad: number;
  fecha: string;
}

export interface ServicioPortalDTO {
  id: number;
  codigo: string;
  nombre: string;
  precioUnitario: number;
  unidad: string;
}

export interface SolicitudServicioDTO {
  id: number;
  servicio: string;
  nombreServicio: string;
  cantidad: number;
  precioUnitario: number;
  estado: EstadoSolicitud;
  fechaSolicitud: string;
  idEstadia: number;
  numeroHabitacion: string;
  nombreTitular: string;
}

export interface PortalHuespedDTO {
  numeroHabitacion: string;
  categoriaHabitacion: string;
  checkIn: string;
  checkOut: string;
  nombreTitular: string;
  totalFactura: number;
  totalPagado: number;
  saldoPendiente: number;
  estadoFactura: string;
  consumos: ConsumoPortalDTO[];
  servicios: ServicioPortalDTO[];
  solicitudes: SolicitudServicioDTO[];
}

// Las rutas públicas pasan por el rewrite /portal-api de Next (mismo origen que la página),
// así el celular del huésped solo necesita llegar al puerto 3000.
const portalPublicoApi = axios.create({
  baseURL: '/portal-api/huesped',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const portalService = {
  generarToken: async (estadiaId: number) => {
    const response = await api.post<string>(`/portal/generar/${estadiaId}`);
    return response.data;
  },
  listarPendientes: async () => {
    const response = await api.get<SolicitudServicioDTO[]>('/portal/solicitudes/pendientes');
    return response.data;
  },
  confirmarSolicitud: async (id: number) => {
    const response = await api.post<SolicitudServicioDTO>(`/portal/solicitudes/${id}/confirmar`);
    return response.data;
  },
  rechazarSolicitud: async (id: number) => {
    const response = await api.post<SolicitudServicioDTO>(`/portal/solicitudes/${id}/rechazar`);
    return response.data;
  },
  obtenerDatosPortal: async (token: string) => {
    const response = await portalPublicoApi.get<PortalHuespedDTO>(`/${encodeURIComponent(token)}`);
    return response.data;
  },
  solicitarServicio: async (token: string, servicio: string, cantidad: number) => {
    const response = await portalPublicoApi.post<SolicitudServicioDTO>(
      `/${encodeURIComponent(token)}/solicitudes`,
      { servicio, cantidad }
    );
    return response.data;
  },
};

export default api;
