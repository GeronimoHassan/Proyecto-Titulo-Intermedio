package tp_hotel.tp_hotel.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

// Los límites (servicio obligatorio, cantidad 1..10) se validan en GestorPortalHuesped
// para devolver un mensaje claro al celular del huésped.
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NuevaSolicitudDTO {
    private ServicioPortal servicio;
    private Integer cantidad;
}
