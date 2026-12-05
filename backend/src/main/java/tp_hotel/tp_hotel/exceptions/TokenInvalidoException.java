package tp_hotel.tp_hotel.exceptions;

public class TokenInvalidoException extends RuntimeException {
    private final boolean vencido;

    public TokenInvalidoException(String message, boolean vencido) {
        super(message);
        this.vencido = vencido;
    }

    public boolean isVencido() {
        return vencido;
    }
}
