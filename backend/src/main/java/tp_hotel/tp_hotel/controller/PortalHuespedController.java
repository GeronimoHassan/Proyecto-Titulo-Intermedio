package tp_hotel.tp_hotel.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import tp_hotel.tp_hotel.exceptions.EstadiaNoExistenteException;
import tp_hotel.tp_hotel.exceptions.SolicitudInvalidaException;
import tp_hotel.tp_hotel.exceptions.SolicitudNoExistenteException;
import tp_hotel.tp_hotel.exceptions.SolicitudNoPendienteException;
import tp_hotel.tp_hotel.exceptions.TokenInvalidoException;
import tp_hotel.tp_hotel.model.NuevaSolicitudDTO;
import tp_hotel.tp_hotel.model.PortalHuespedDTO;
import tp_hotel.tp_hotel.model.SolicitudServicioDTO;
import tp_hotel.tp_hotel.service.GestorPortalHuesped;

@RestController
@RequestMapping("/api/portal")
@CrossOrigin(origins = "http://localhost:3000")
public class PortalHuespedController {

    private final GestorPortalHuesped gestorPortalHuesped;

    @Autowired
    public PortalHuespedController(GestorPortalHuesped gestorPortalHuesped) {
        this.gestorPortalHuesped = gestorPortalHuesped;
    }

    // ---- Recepción ----

    @PostMapping("/generar/{estadiaId}")
    public ResponseEntity<?> generarToken(@PathVariable Integer estadiaId) {
        try {
            String token = gestorPortalHuesped.generarToken(estadiaId);
            return ResponseEntity.status(HttpStatus.OK).body(token);
        } catch (EstadiaNoExistenteException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (TokenInvalidoException e) {
            return respuestaTokenInvalido(e);
        }
    }

    @GetMapping("/solicitudes/pendientes")
    public ResponseEntity<?> listarPendientes() {
        List<SolicitudServicioDTO> pendientes = gestorPortalHuesped.listarPendientes();
        return ResponseEntity.status(HttpStatus.OK).body(pendientes);
    }

    @PostMapping("/solicitudes/{id}/confirmar")
    public ResponseEntity<?> confirmar(@PathVariable Integer id) {
        try {
            return ResponseEntity.status(HttpStatus.OK).body(gestorPortalHuesped.confirmar(id));
        } catch (SolicitudNoExistenteException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (SolicitudNoPendienteException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    @PostMapping("/solicitudes/{id}/rechazar")
    public ResponseEntity<?> rechazar(@PathVariable Integer id) {
        try {
            return ResponseEntity.status(HttpStatus.OK).body(gestorPortalHuesped.rechazar(id));
        } catch (SolicitudNoExistenteException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        } catch (SolicitudNoPendienteException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(e.getMessage());
        }
    }

    // ---- Públicos: los usa el celular del huésped ----

    @CrossOrigin(origins = "*")
    @GetMapping("/huesped/{token}")
    public ResponseEntity<?> obtenerDatosPortal(@PathVariable String token) {
        try {
            PortalHuespedDTO datos = gestorPortalHuesped.obtenerDatosPortal(token);
            return ResponseEntity.status(HttpStatus.OK).body(datos);
        } catch (TokenInvalidoException e) {
            return respuestaTokenInvalido(e);
        }
    }

    @CrossOrigin(origins = "*")
    @PostMapping("/huesped/{token}/solicitudes")
    public ResponseEntity<?> solicitarServicio(@PathVariable String token, @RequestBody NuevaSolicitudDTO nuevaSolicitud) {
        try {
            SolicitudServicioDTO solicitud = gestorPortalHuesped.solicitarServicio(
                    token, nuevaSolicitud.getServicio(), nuevaSolicitud.getCantidad());
            return ResponseEntity.status(HttpStatus.CREATED).body(solicitud);
        } catch (TokenInvalidoException e) {
            return respuestaTokenInvalido(e);
        } catch (SolicitudInvalidaException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(e.getMessage());
        }
    }

    private ResponseEntity<String> respuestaTokenInvalido(TokenInvalidoException e) {
        HttpStatus status = e.isVencido() ? HttpStatus.GONE : HttpStatus.NOT_FOUND;
        return ResponseEntity.status(status).body(e.getMessage());
    }
}
