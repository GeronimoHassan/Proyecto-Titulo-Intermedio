package tp_hotel.tp_hotel.model;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ConsumoPortalDTO {
    private String descripcion;
    private Float monto;
    private Integer cantidad;
    private LocalDate fecha;

    public ConsumoPortalDTO(Consumo consumo) {
        this.descripcion = consumo.getDescripcion();
        this.monto = consumo.getMonto();
        this.cantidad = consumo.getCantidad();
        this.fecha = consumo.getFecha();
    }
}
