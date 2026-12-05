package tp_hotel.tp_hotel.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import tp_hotel.tp_hotel.model.Estadia;
import tp_hotel.tp_hotel.model.EstadoSolicitud;
import tp_hotel.tp_hotel.model.SolicitudServicio;

@Repository
public interface SolicitudServicioRepository extends JpaRepository<SolicitudServicio, Integer> {
    List<SolicitudServicio> findByEstadiaOrderByFechaSolicitudDesc(Estadia estadia);

    List<SolicitudServicio> findByEstadoOrderByFechaSolicitudAsc(EstadoSolicitud estado);

    long countByEstadiaAndEstado(Estadia estadia, EstadoSolicitud estado);
}
