package tp_hotel.tp_hotel.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Sin @Data a propósito: equals/hashCode/toString de Lombok recorrerían
// Estadia -> consumos -> Estadia y entrarían en recursión.
@Entity
@Getter
@Setter
@NoArgsConstructor
public class SolicitudServicio {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "estadia_id", nullable = false)
    private Estadia estadia;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private ServicioPortal servicio;

    @Column(nullable = false)
    private Integer cantidad;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private EstadoSolicitud estado;

    @Column(nullable = false)
    private LocalDateTime fechaSolicitud;

    @OneToOne
    @JoinColumn(name = "consumo_id")
    private Consumo consumo;
}
