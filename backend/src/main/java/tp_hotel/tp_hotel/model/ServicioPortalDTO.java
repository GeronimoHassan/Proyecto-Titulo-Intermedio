package tp_hotel.tp_hotel.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ServicioPortalDTO {
    private Integer id;
    private String codigo;
    private String nombre;
    private Float precioUnitario;
    private String unidad;

    public ServicioPortalDTO(ServicioPortal servicio) {
        this.id = servicio.getId();
        this.codigo = servicio.name();
        this.nombre = servicio.getNombre();
        this.precioUnitario = servicio.getPrecioUnitario();
        this.unidad = servicio.getUnidad();
    }
}
