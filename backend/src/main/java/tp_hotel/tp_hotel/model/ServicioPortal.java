package tp_hotel.tp_hotel.model;

public enum ServicioPortal {
    LAVANDERIA(1, "Servicio Lavandería", 4500f, "prenda"),
    SAUNA(2, "Sauna", 3000f, "persona"),
    BEBIDAS_BAR(3, "Bebidas Bar", 8000f, "pedido"),
    MINIBAR(4, "Bebidas Minibar", 2500f, "unidad");

    private final int id;
    private final String nombre;
    private final Float precioUnitario;
    private final String unidad;

    ServicioPortal(int id, String nombre, Float precioUnitario, String unidad) {
        this.id = id;
        this.nombre = nombre;
        this.precioUnitario = precioUnitario;
        this.unidad = unidad;
    }

    public int getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public Float getPrecioUnitario() {
        return precioUnitario;
    }

    public String getUnidad() {
        return unidad;
    }
}
