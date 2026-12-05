package tp_hotel.tp_hotel.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tp_hotel.tp_hotel.exceptions.EstadiaNoExistenteException;
import tp_hotel.tp_hotel.exceptions.SolicitudInvalidaException;
import tp_hotel.tp_hotel.exceptions.SolicitudNoExistenteException;
import tp_hotel.tp_hotel.exceptions.SolicitudNoPendienteException;
import tp_hotel.tp_hotel.exceptions.TokenInvalidoException;
import tp_hotel.tp_hotel.model.Consumo;
import tp_hotel.tp_hotel.model.ConsumoPortalDTO;
import tp_hotel.tp_hotel.model.Estadia;
import tp_hotel.tp_hotel.model.EstadoFactura;
import tp_hotel.tp_hotel.model.EstadoSolicitud;
import tp_hotel.tp_hotel.model.Factura;
import tp_hotel.tp_hotel.model.Huesped;
import tp_hotel.tp_hotel.model.PortalHuespedDTO;
import tp_hotel.tp_hotel.model.ServicioPortal;
import tp_hotel.tp_hotel.model.ServicioPortalDTO;
import tp_hotel.tp_hotel.model.SolicitudServicio;
import tp_hotel.tp_hotel.model.SolicitudServicioDTO;
import tp_hotel.tp_hotel.repository.ConsumoRepository;
import tp_hotel.tp_hotel.repository.EstadiaRepository;
import tp_hotel.tp_hotel.repository.SolicitudServicioRepository;

@Service
public class GestorPortalHuesped {

    private static final int CANTIDAD_MINIMA = 1;
    private static final int CANTIDAD_MAXIMA = 10;
    private static final int MAX_SOLICITUDES_PENDIENTES = 5;

    private final EstadiaRepository estadiaRepository;
    private final SolicitudServicioRepository solicitudServicioRepository;
    private final ConsumoRepository consumoRepository;

    @Autowired
    public GestorPortalHuesped(EstadiaRepository estadiaRepository,
                               SolicitudServicioRepository solicitudServicioRepository,
                               ConsumoRepository consumoRepository) {
        this.estadiaRepository = estadiaRepository;
        this.solicitudServicioRepository = solicitudServicioRepository;
        this.consumoRepository = consumoRepository;
    }

    @Transactional
    public String generarToken(Integer estadiaId) {
        Estadia estadia = estadiaRepository.findById(estadiaId)
                .orElseThrow(() -> new EstadiaNoExistenteException(
                        "No existe la estadía con id: " + estadiaId));

        if (estaVencida(estadia)) {
            throw new TokenInvalidoException(
                    "La estadía " + estadiaId + " finalizó el " + estadia.getCheckOut()
                            + "; no se puede generar un acceso al portal.", true);
        }

        // Si ya tiene token se reutiliza: generar dos veces devuelve el mismo QR.
        if (estadia.getPortalToken() == null) {
            estadia.setPortalToken(UUID.randomUUID().toString());
            estadiaRepository.save(estadia);
        }
        return estadia.getPortalToken();
    }

    @Transactional(readOnly = true)
    public PortalHuespedDTO obtenerDatosPortal(String token) {
        Estadia estadia = buscarEstadiaVigente(token);
        Huesped titular = estadia.getHuespedTitular();

        PortalHuespedDTO dto = new PortalHuespedDTO();
        dto.setNumeroHabitacion(estadia.getHabitacion().getNumero());
        dto.setCategoriaHabitacion(estadia.getHabitacion().getCategoria().name());
        dto.setCheckIn(estadia.getCheckIn());
        dto.setCheckOut(estadia.getCheckOut());
        dto.setNombreTitular(titular.getNombres() + " " + titular.getApellido());

        // Una estadía puede tener varias facturas: se acumulan las no anuladas.
        List<Factura> facturas = estadia.getFacturas().stream()
                .filter(f -> f.getEstado() != EstadoFactura.ANULADA)
                .toList();

        float totalFactura = 0f;
        float totalPagado = 0f;
        for (Factura factura : facturas) {
            totalFactura += factura.getTotal();
            if (factura.getPago() != null && factura.getPago().getMontoTotal() != null) {
                totalPagado += factura.getPago().getMontoTotal();
            }
        }
        dto.setTotalFactura(totalFactura);
        dto.setTotalPagado(totalPagado);
        dto.setSaldoPendiente(totalFactura - totalPagado);

        if (facturas.isEmpty()) {
            dto.setEstadoFactura("SIN_FACTURA");
        } else if (facturas.stream().allMatch(f -> f.getEstado() == EstadoFactura.PAGADA)) {
            dto.setEstadoFactura(EstadoFactura.PAGADA.name());
        } else {
            dto.setEstadoFactura(EstadoFactura.PENDIENTE.name());
        }

        dto.setConsumos(estadia.getConsumos().stream()
                .map(ConsumoPortalDTO::new)
                .toList());
        dto.setServicios(obtenerCatalogo());
        dto.setSolicitudes(solicitudServicioRepository.findByEstadiaOrderByFechaSolicitudDesc(estadia).stream()
                .map(SolicitudServicioDTO::new)
                .toList());

        return dto;
    }

    @Transactional
    public SolicitudServicioDTO solicitarServicio(String token, ServicioPortal servicio, Integer cantidad) {
        Estadia estadia = buscarEstadiaVigente(token);

        if (servicio == null) {
            throw new SolicitudInvalidaException("Debe indicar el servicio que desea solicitar.");
        }
        if (cantidad == null || cantidad < CANTIDAD_MINIMA || cantidad > CANTIDAD_MAXIMA) {
            throw new SolicitudInvalidaException(
                    "La cantidad debe estar entre " + CANTIDAD_MINIMA + " y " + CANTIDAD_MAXIMA + ".");
        }
        long pendientes = solicitudServicioRepository.countByEstadiaAndEstado(estadia, EstadoSolicitud.PENDIENTE);
        if (pendientes >= MAX_SOLICITUDES_PENDIENTES) {
            throw new SolicitudInvalidaException(
                    "Ya tiene " + MAX_SOLICITUDES_PENDIENTES
                            + " pedidos pendientes. Espere a que recepción los confirme para pedir más.");
        }

        SolicitudServicio solicitud = new SolicitudServicio();
        solicitud.setEstadia(estadia);
        solicitud.setServicio(servicio);
        solicitud.setCantidad(cantidad);
        solicitud.setEstado(EstadoSolicitud.PENDIENTE);
        solicitud.setFechaSolicitud(LocalDateTime.now());

        return new SolicitudServicioDTO(solicitudServicioRepository.save(solicitud));
    }

    @Transactional(readOnly = true)
    public List<SolicitudServicioDTO> listarPendientes() {
        return solicitudServicioRepository.findByEstadoOrderByFechaSolicitudAsc(EstadoSolicitud.PENDIENTE).stream()
                .map(SolicitudServicioDTO::new)
                .toList();
    }

    @Transactional
    public SolicitudServicioDTO confirmar(Integer id) {
        SolicitudServicio solicitud = buscarSolicitudPendiente(id);
        Estadia estadia = solicitud.getEstadia();
        ServicioPortal servicio = solicitud.getServicio();

        Consumo consumo = new Consumo();
        consumo.setDescripcion(servicio.getNombre());
        consumo.setMonto(servicio.getPrecioUnitario());
        consumo.setCantidad(solicitud.getCantidad());
        consumo.setFecha(LocalDate.now());
        consumo.setFacturado(false);
        consumo.setEstadia(estadia);
        consumo = consumoRepository.save(consumo);
        estadia.getConsumos().add(consumo);

        solicitud.setConsumo(consumo);
        solicitud.setEstado(EstadoSolicitud.CONFIRMADA);
        return new SolicitudServicioDTO(solicitudServicioRepository.save(solicitud));
    }

    @Transactional
    public SolicitudServicioDTO rechazar(Integer id) {
        SolicitudServicio solicitud = buscarSolicitudPendiente(id);
        solicitud.setEstado(EstadoSolicitud.RECHAZADA);
        return new SolicitudServicioDTO(solicitudServicioRepository.save(solicitud));
    }

    private List<ServicioPortalDTO> obtenerCatalogo() {
        return Arrays.stream(ServicioPortal.values())
                .map(ServicioPortalDTO::new)
                .toList();
    }

    private Estadia buscarEstadiaVigente(String token) {
        Estadia estadia = estadiaRepository.findByPortalToken(token)
                .orElseThrow(() -> new TokenInvalidoException(
                        "El código QR no es válido. Solicite uno nuevo en recepción.", false));
        if (estaVencida(estadia)) {
            throw new TokenInvalidoException(
                    "Su estadía ya finalizó, por lo que este código QR dejó de estar activo.", true);
        }
        return estadia;
    }

    private boolean estaVencida(Estadia estadia) {
        return LocalDate.now().isAfter(estadia.getCheckOut());
    }

    private SolicitudServicio buscarSolicitudPendiente(Integer id) {
        SolicitudServicio solicitud = solicitudServicioRepository.findById(id)
                .orElseThrow(() -> new SolicitudNoExistenteException("No existe la solicitud con id: " + id));
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new SolicitudNoPendienteException(
                    "La solicitud " + id + " ya fue " + solicitud.getEstado().name().toLowerCase() + ".");
        }
        return solicitud;
    }
}
