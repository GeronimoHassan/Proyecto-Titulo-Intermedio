# Hotel Premier - Sistema de Gestión Hotelera

Trabajo práctico de Diseño de Sistemas (UTN FRSF). Backend en Java + Spring Boot, base de datos MySQL en Docker y frontend en Next.js.

## Requisitos

- Docker Desktop abierto
- Java 17 o superior (el backend usa Maven Wrapper, no hace falta instalar Maven)
- Node.js 20 o superior y npm

## Puesta en marcha (en este orden)

### 1. Base de datos

En `./backend`:

```
docker-compose up -d
```

Crea el contenedor `tp_hotel_mysql` (MySQL 8, usuario `root`, contraseña `root`, base `tp_hotel_db`, puerto 3306). Las tablas las crea Hibernate solas cuando arranca el backend.

Si el contenedor no levanta con el error "ports are not available ... 3306", hay otro MySQL usando el puerto (por ejemplo el servicio de Windows). Abrir una consola como administrador y ejecutar `net stop MySQL80`, después `docker start tp_hotel_mysql`.

### 2. Backend

En `./backend`:

```
.\mvnw spring-boot:run
```

Queda en http://localhost:8080 (la API cuelga de `/api`). Hay que dejarlo corriendo y esperar a que termine de arrancar antes de cargar los datos de prueba, porque es quien crea las tablas.

### 3. Datos de prueba

Ejecutar desde la raíz del proyecto, en este orden por las claves foráneas:

1. usuarios
2. huesped
3. habitacion
4. responsables_pago
5. reservas
6. estadias
7. estadia_huespedes_invitados
8. consumos
9. facturas_pagos_cheques (opcional: carga facturas, pagos y cheques para probar los listados; usa ids fijos, por lo que solo se carga sobre una base sin facturas ni responsables previos)

Una por una:

```
docker exec -i tp_hotel_mysql mysql -u root -proot tp_hotel_db < scripts_BD\usuarios.sql
```

O todas juntas en cmd de Windows:

```
for %f in (usuarios huesped habitacion responsables_pago reservas estadias estadia_huespedes_invitados consumos facturas_pagos_cheques) do docker exec -i tp_hotel_mysql mysql -u root -proot tp_hotel_db < scripts_BD\%f.sql
```

`responsables_pago.sql` y `facturas_pagos_cheques.sql` cargan datos para probar facturación y listados; si no los necesitás, podés omitirlos (en ese caso salteá `facturas_pagos_cheques`, que depende de los responsables).

### 4. Frontend

En `./frontend`, crear el archivo `.env.local` con:

```
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Después:

```
npm install
npm run dev
```

Queda en http://localhost:3000.

### 5. Iniciar sesión

Usuarios de prueba cargados por `usuarios.sql`:

| Usuario | Contraseña |
|---|---|
| gerohassan | 46492893 |
| francarthery | 46296695 |
| taiomarelli | 12345678 |

La contraseña debe tener entre 8 y 100 caracteres.

## Problemas frecuentes

- **"Credenciales inválidas o error en el servidor" al loguearse:** revisar que el backend esté corriendo, que se hayan cargado los usuarios y que `frontend/.env.local` exista (reiniciar `npm run dev` después de crearlo o cambiarlo).
- **El backend no conecta a la base:** verificar que el contenedor esté activo con `docker ps` y que no haya otro MySQL ocupando el puerto 3306.
- **`El sistema no puede encontrar la ruta especificada` al cargar scripts:** los comandos de `scripts_BD` se ejecutan desde la raíz del proyecto, no desde `backend`.
- **Los comandos se pegan dentro de `mysql>`:** escribir `exit` primero; los comandos de Docker van en la consola normal.

## Base de datos desde consola

```
docker exec -it tp_hotel_mysql mysql -u root -proot
USE tp_hotel_db;
SHOW TABLES;
DESCRIBE nombre_tabla;
```

## Reiniciar la base de datos desde cero

```
cd backend
docker-compose down -v
docker-compose up -d
```

`-v` borra todos los datos. Después volver a levantar el backend (para que cree las tablas) y cargar los scripts de nuevo. Para detener el contenedor sin borrar datos: `docker-compose down`.

-------------Aclaraciones entrega TP--------------------
Aclaracion frontend
Con nuestro grupo mantuvimos el frontend y backend separados en dos repositorios desde un inicio. Para cumplir con la entrega, la cual pide un solo repositorio, juntamos todo en el repositorio del backend. Por eso aparecera como que el frontend se hizo en un solo commit. El repositorio real es (rama deso-final):
https://github.com/francarthery/front_tp_deso


Patrones utilizados:
--Factory: Para abstraer la creacion de Pagos sin exponer la logica de creacion al cliente. Strategy Factory devuelve la estrategia de validacion adecuada segun el tipo de pago.
--Strategy: Permite definir una familia de algoritmos para la validacion de pago. Si el sistema fuera real, utilizando esta arquitectura se podria agregar un metodo "realizarPago" que dependiendo del tipo de pago cumpla las funciones correspondientes. Por ejemplo, en pago con tarjeta conectar con el banco.
--Singleton: El strategyFactory tiene un bloque estatico que inicializa las estrategias, creando y manteniendo una unica entidad de cada una. Ademas, al utilizar utilizar Spring Boot con inyeccion de dependencias, este maneja beans de las clases en forma de singleton.
--DTO: se utilizan objetos simples para transferir datos entre las capas de aplicacion y hacia el cliente, evitando exponer las entidades de la BD directamente.


Factura:
Dado que por un tema de complejidad el sistema no se conecta a la API real de ARCA para generar la factura, generamos un PDF que simula la factura en el gestorFacturacion. Lo hicimos siguiendo un mock que hicimos para diseño de sistemas ./Factura_hotel.pdf

## Portal del Huésped (QR)

Durante la estadía, el huésped escanea un QR de su habitación y desde el celular ve sus consumos y su saldo, y puede pedir servicios (lavandería, sauna, bar, minibar). Los pedidos quedan pendientes hasta que recepción los confirma en **Pedidos**; recién ahí se cargan como consumo. El portal no admite pagos.

- Recepción genera el QR en **Portal QR** (`/portal/generar`), por número de habitación o ID de estadía. Generarlo otra vez devuelve el mismo código. El QR deja de funcionar después del día del check-out.
- Los pedidos se confirman o rechazan en **Pedidos** (`/portal/solicitudes`).

### Escanear el QR desde un celular

Por defecto el QR apunta a `localhost`, que en el celular no es la PC. Para probarlo desde un celular conectado a la misma red Wi-Fi:

1. En `frontend/.env.local` poner la IP de la PC en la red (se ve con `ipconfig`, "Dirección IPv4"):
   ```
   NEXT_PUBLIC_BASE_URL=http://<IP-de-la-PC-en-la-red>:3000
   ```
   Solo cambia ese valor: `NEXT_PUBLIC_API_URL` sigue en `http://localhost:8080`. El celular solo habla con el puerto 3000 y el servidor de Next reenvía las consultas del portal al backend (`/portal-api/...`).
2. Permitir el puerto 3000 en el Firewall de Windows (como administrador, en PowerShell):
   ```
   New-NetFirewallRule -DisplayName "Next.js 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
   ```
3. Reiniciar `npm run dev` para que tome el cambio, y volver a generar el QR.
