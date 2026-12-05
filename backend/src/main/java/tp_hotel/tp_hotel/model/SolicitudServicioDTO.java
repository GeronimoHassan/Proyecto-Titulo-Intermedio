package tp_hotel.tp_hotel.model;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SolicitudServicioDTO {
    private Integer id;
    private String servicio;
    private String nombreServicio;
    private Integer cantidad;
    private Float precioUnitario;
    private EstadoSolicitud estado;
    private LocalDateTime fechaSolicitud;
    private Integer idEstadia;
    private String numeroHabitacion;
    private String nombreTitular;

    public SolicitudServicioDTO(SolicitudServicio solicitud) {
        this.id = solicitud.getId();
        this.servicio = solicitud.getServicio().name();
        this.nombreServicio = solicitud.getServicio().getNombre();
        this.cantidad = solicitud.getCantidad();
        this.precioUnitario = solicitud.getServicio().getPrecioUnitario();
        this.estado = solicitud.getEstado();
        this.fechaSolicitud = solicitud.getFechaSolicitud();
        Estadia estadia = solicitud.getEstadia();
        this.idEstadia = estadia.getId();
        this.numeroHabitacion = estadia.getHabitacion().getNumero();
        Huesped titular = estadia.getHuespedTitular();
        this.nombreTitular = titular.getNombres() + " " + titular.getApellido();
    }
}
