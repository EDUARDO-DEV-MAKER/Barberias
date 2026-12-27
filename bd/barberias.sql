-- ============================================================
-- SISTEMA PARA BARBERIAS - BASE DE DATOS
-- MySQL 8.0.16 o mayor. Ejecutar completo, una sola vez.
--
-- REGLAS PARA PROGRAMAR SOBRE ESTA BASE
-- 1. Toda consulta de una barberia lleva WHERE negocio_id = ?
--    El valor sale de la sesion del usuario, nunca de la pantalla.
--    MySQL no filtra esto solo: es responsabilidad del servidor.
-- 2. Fechas con hora se guardan en UTC. Se convierten a la zona
--    horaria del negocio al mostrarlas. "horarios" va en hora local.
-- 3. Contrasenas y tokens de sesion: solo su hash, nunca el valor original.
--    Numeros de tarjeta: nunca. Solo el identificador que da el proveedor de pagos.
-- 4. Al iniciar cada peticion ejecuta SET @app_usuario_id = <id del usuario>;
--    asi la bitacora sabe quien hizo el cambio.
-- ============================================================
CREATE DATABASE barberias CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE barberias;
SET NAMES utf8mb4;

-- ============================================================
-- 1. PLATAFORMA: lo que llevas tu como administrador
-- ============================================================
CREATE TABLE planes (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre          VARCHAR(60) NOT NULL UNIQUE,
  precio_mensual  DECIMAL(10,2) NOT NULL CHECK (precio_mensual >= 0),
  max_sucursales  INT NOT NULL DEFAULT 1 CHECK (max_sucursales > 0),
  activo          BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=INNODB;

CREATE TABLE funciones (  -- modulos que se prenden o apagan por plan
  clave VARCHAR(40) PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL
) ENGINE=INNODB;

CREATE TABLE plan_funciones (
  plan_id BIGINT UNSIGNED NOT NULL,
  funcion_clave VARCHAR(40) NOT NULL,
  PRIMARY KEY (plan_id, funcion_clave),
  FOREIGN KEY (plan_id) REFERENCES planes(id),
  FOREIGN KEY (funcion_clave) REFERENCES funciones(clave)
) ENGINE=INNODB;

CREATE TABLE negocios (
  id                   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre               VARCHAR(120) NOT NULL,
  slug                 VARCHAR(80) NOT NULL UNIQUE,      -- link y QR de reservas
  descripcion          VARCHAR(500),
  logo_url             VARCHAR(500),
  color_primario       CHAR(7) NOT NULL DEFAULT '#1F2937',
  telefono             VARCHAR(20),
  whatsapp             VARCHAR(20),
  instagram            VARCHAR(80),
  zona_horaria         VARCHAR(50) NOT NULL DEFAULT 'America/Mexico_City',
  mensaje_recordatorio VARCHAR(500) NOT NULL DEFAULT
    'Hola {cliente}, te recordamos tu cita en {negocio} el {fecha} a las {hora}.',
  creado_en            DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK (slug REGEXP '^[a-z0-9-]+$')
) ENGINE=INNODB;

CREATE TABLE expedientes (  -- contrato, datos fiscales y notas de cada barberia
  negocio_id BIGINT UNSIGNED PRIMARY KEY,
  contacto VARCHAR(120),
  correo VARCHAR(190),
  razon_social VARCHAR(200),
  rfc VARCHAR(13),
  regimen_fiscal VARCHAR(5),
  cp_fiscal CHAR(5),
  proveedor_cfdi_id VARCHAR(120),            -- cuenta del negocio con el proveedor de facturacion
  contrato_url VARCHAR(500),
  contrato_firmado_en DATE,
  instalado_en DATE,
  notas TEXT,
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE suscripciones (
  negocio_id     BIGINT UNSIGNED PRIMARY KEY,
  plan_id        BIGINT UNSIGNED NOT NULL,
  vigente_hasta  DATE NOT NULL,                          -- ultimo dia pagado o de prueba
  dias_gracia    INT NOT NULL DEFAULT 5 CHECK (dias_gracia >= 0),
  suspendida     BOOLEAN NOT NULL DEFAULT FALSE,         -- suspension manual
  baja_en        DATE,                                   -- fecha en que cancelo
  FOREIGN KEY (negocio_id) REFERENCES negocios(id),
  FOREIGN KEY (plan_id)    REFERENCES planes(id)
) ENGINE=INNODB;

CREATE TABLE pagos_suscripcion (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  monto       DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  meses       INT NOT NULL DEFAULT 1 CHECK (meses > 0),
  metodo      ENUM('tarjeta','transferencia','efectivo','otro') NOT NULL,
  referencia  VARCHAR(120) UNIQUE,                       -- evita capturar dos veces el mismo pago
  pagado_en   DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (negocio_id) REFERENCES suscripciones(negocio_id)
) ENGINE=INNODB;

CREATE TABLE suscripcion_eventos (  -- altas, bajas y cambios de plan; se llena sola
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('alta','cambio_plan','suspension','reactivacion','baja') NOT NULL,
  plan_anterior_id BIGINT UNSIGNED,
  plan_id BIGINT UNSIGNED NOT NULL,
  ocurrido_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  KEY ix_eventos (tipo, ocurrido_en),
  FOREIGN KEY (negocio_id) REFERENCES suscripciones(negocio_id),
  FOREIGN KEY (plan_anterior_id) REFERENCES planes(id),
  FOREIGN KEY (plan_id) REFERENCES planes(id)
) ENGINE=INNODB;

CREATE TABLE metodos_cobro (  -- tarjeta guardada con el proveedor de pagos
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  proveedor VARCHAR(40) NOT NULL,            -- mercado_pago, stripe, conekta...
  cliente_externo VARCHAR(120) NOT NULL,     -- identificadores del proveedor, no la tarjeta
  metodo_externo VARCHAR(120) NOT NULL,
  ultimos4 CHAR(4),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_metodo (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE cobros_automaticos (  -- cada intento de cobro mensual
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  metodo_cobro_id BIGINT UNSIGNED NOT NULL,
  periodo DATE NOT NULL,                     -- vencimiento que se esta cobrando
  intento INT NOT NULL DEFAULT 1,
  monto DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  estado ENUM('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'pendiente',
  error VARCHAR(300),
  pago_id BIGINT UNSIGNED UNIQUE,                        -- pago generado al aprobarse
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE (negocio_id, periodo, intento),
  FOREIGN KEY (negocio_id, metodo_cobro_id) REFERENCES metodos_cobro(negocio_id, id),
  FOREIGN KEY (pago_id) REFERENCES pagos_suscripcion(id)
) ENGINE=INNODB;


-- ============================================================
-- 2. USUARIOS Y ACCESOS
-- ============================================================
CREATE TABLE usuarios (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre              VARCHAR(120) NOT NULL,
  correo              VARCHAR(190) NOT NULL UNIQUE,
  password_hash       VARCHAR(255) NOT NULL,
  es_admin_plataforma BOOLEAN NOT NULL DEFAULT FALSE,    -- TRUE solo para ti
  activo              BOOLEAN NOT NULL DEFAULT TRUE,     -- FALSE = bloqueado
  creado_en           DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP())
) ENGINE=INNODB;

CREATE TABLE sucursales (                                -- minimo una por negocio
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  nombre      VARCHAR(100) NOT NULL DEFAULT 'Principal',
  direccion   VARCHAR(300),
  mapa_url    VARCHAR(500),
  activa      BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_sucursal (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE miembros (                                  -- a que barberia entra y con que rol
  negocio_id  BIGINT UNSIGNED NOT NULL,
  usuario_id  BIGINT UNSIGNED NOT NULL,
  rol         ENUM('dueno','encargado','recepcion','barbero') NOT NULL,
  sucursal_id BIGINT UNSIGNED,                           -- vacio = todas; con valor = solo esa
  PRIMARY KEY (negocio_id, usuario_id),
  CHECK (rol <> 'encargado' OR sucursal_id IS NOT NULL),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE permisos_soporte (  -- entrar como soporte, con permiso y fecha limite
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  autorizado_por BIGINT UNSIGNED NOT NULL,                -- el dueno que da permiso
  admin_id BIGINT UNSIGNED NOT NULL,
  motivo VARCHAR(300) NOT NULL,
  desde DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  hasta DATETIME NOT NULL,
  revocado_en DATETIME,
  CHECK (hasta > desde),
  FOREIGN KEY (negocio_id, autorizado_por) REFERENCES miembros(negocio_id, usuario_id),
  FOREIGN KEY (admin_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE sesiones (                                  -- inicio de sesion; tambien dira quien esta conectado
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id        BIGINT UNSIGNED NOT NULL,
  negocio_id        BIGINT UNSIGNED,                     -- vacio cuando entras como administrador
  permiso_soporte_id BIGINT UNSIGNED,                    -- con valor = sesion de soporte
  token_hash        CHAR(64) NOT NULL UNIQUE,
  ip                VARCHAR(45),
  equipo            VARCHAR(200),
  creada_en         DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  ultima_actividad  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  expira_en         DATETIME NOT NULL,
  cerrada_en        DATETIME,                            -- con valor = ya no entra
  cerrada_por       BIGINT UNSIGNED,                     -- quien la cerro a distancia
  KEY ix_sesiones_actividad (ultima_actividad),
  FOREIGN KEY (permiso_soporte_id) REFERENCES permisos_soporte(id),
  FOREIGN KEY (cerrada_por) REFERENCES usuarios(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  FOREIGN KEY (negocio_id, usuario_id) REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE accesos (  -- historial de entradas, incluidas las fallidas
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id BIGINT UNSIGNED,                            -- vacio si el correo no existe
  correo VARCHAR(190) NOT NULL,
  exitoso BOOLEAN NOT NULL,
  ip VARCHAR(45),
  equipo VARCHAR(200),
  ocurrido_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  KEY ix_accesos (correo, ocurrido_en),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE restablecer_password (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  BIGINT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expira_en   DATETIME NOT NULL,
  usado_en    DATETIME,                                  -- cada enlace sirve una vez
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE avisos_legales (                            -- aviso de privacidad y terminos
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo          ENUM('privacidad','terminos') NOT NULL,
  VERSION       VARCHAR(20) NOT NULL,
  texto         MEDIUMTEXT NOT NULL,
  publicado_en  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE (tipo, VERSION)
) ENGINE=INNODB;

CREATE TABLE aceptaciones_legales (
  negocio_id   BIGINT UNSIGNED NOT NULL,
  usuario_id   BIGINT UNSIGNED NOT NULL,
  aviso_id     BIGINT UNSIGNED NOT NULL,
  aceptado_en  DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (negocio_id, usuario_id, aviso_id),
  FOREIGN KEY (negocio_id, usuario_id) REFERENCES miembros(negocio_id, usuario_id),
  FOREIGN KEY (aviso_id) REFERENCES avisos_legales(id)
) ENGINE=INNODB;

CREATE TABLE reportes_falla (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  asunto VARCHAR(200) NOT NULL,
  estado ENUM('abierto','en_proceso','resuelto','cerrado') NOT NULL DEFAULT 'abierto',
  prioridad ENUM('baja','media','alta') NOT NULL DEFAULT 'media',
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  resuelto_en DATETIME,
  FOREIGN KEY (negocio_id, usuario_id) REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE reporte_mensajes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporte_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  texto TEXT NOT NULL,
  adjunto_url VARCHAR(500),
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (reporte_id) REFERENCES reportes_falla(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE anuncios (  -- avisos dentro de la app
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED,                            -- vacio = para todas las barberias
  titulo VARCHAR(150) NOT NULL,
  texto TEXT NOT NULL,
  desde DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  hasta DATETIME,
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE anuncios_leidos (
  anuncio_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  leido_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (anuncio_id, usuario_id),
  FOREIGN KEY (anuncio_id) REFERENCES anuncios(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=INNODB;

CREATE TABLE bitacora (  -- quien cambio que; se llena sola en lo delicado
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED,
  usuario_id BIGINT UNSIGNED,                            -- sale de @app_usuario_id
  tabla VARCHAR(60) NOT NULL,
  registro_id BIGINT UNSIGNED NOT NULL,
  accion VARCHAR(30) NOT NULL,
  antes JSON,
  despues JSON,
  ocurrido_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  KEY ix_bitacora (negocio_id, ocurrido_en)
) ENGINE=INNODB;

-- ============================================================
-- 3. CONFIGURACION DE LA BARBERIA
--    Las llaves (negocio_id, id) impiden mezclar datos entre negocios.
-- ============================================================
CREATE TABLE barberos (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id    BIGINT UNSIGNED NOT NULL,
  usuario_id    BIGINT UNSIGNED,                         -- vacio si no usa la app
  nombre        VARCHAR(120) NOT NULL,
  telefono      VARCHAR(20),
  foto_url      VARCHAR(500),
  comision_pct  DECIMAL(5,2) NOT NULL DEFAULT 50 CHECK (comision_pct BETWEEN 0 AND 100),
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_barbero (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id),
  FOREIGN KEY (negocio_id, usuario_id)  REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE reglas_citas (
  negocio_id BIGINT UNSIGNED PRIMARY KEY,
  intervalo_min INT NOT NULL DEFAULT 15 CHECK (intervalo_min > 0),      -- cada cuanto se ofrece un horario
  anticipacion_min INT NOT NULL DEFAULT 60 CHECK (anticipacion_min >= 0), -- minutos antes para reservar
  dias_adelante INT NOT NULL DEFAULT 30 CHECK (dias_adelante > 0),
  horas_para_cancelar INT NOT NULL DEFAULT 2 CHECK (horas_para_cancelar >= 0),
  pide_anticipo BOOLEAN NOT NULL DEFAULT FALSE,
  monto_anticipo DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (monto_anticipo >= 0),
  recordatorio_horas INT NOT NULL DEFAULT 24 CHECK (recordatorio_horas > 0),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE barbero_sucursales (  -- donde trabaja; puede ser en varias
  negocio_id BIGINT UNSIGNED NOT NULL,
  barbero_id BIGINT UNSIGNED NOT NULL,
  sucursal_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (negocio_id, barbero_id, sucursal_id),
  FOREIGN KEY (negocio_id, barbero_id) REFERENCES barberos(negocio_id, id),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE servicios (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id    BIGINT UNSIGNED NOT NULL,
  nombre        VARCHAR(120) NOT NULL,
  descripcion   VARCHAR(300),
  precio        DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  duracion_min  INT NOT NULL CHECK (duracion_min > 0),
  iva_pct       DECIMAL(5,2) NOT NULL DEFAULT 16 CHECK (iva_pct BETWEEN 0 AND 100), -- precios con IVA incluido
  activo        BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_servicio (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE barbero_servicios (                         -- que servicios hace cada barbero
  negocio_id   BIGINT UNSIGNED NOT NULL,
  barbero_id   BIGINT UNSIGNED NOT NULL,
  servicio_id  BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (barbero_id, servicio_id),
  FOREIGN KEY (negocio_id, barbero_id)  REFERENCES barberos(negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE horarios (                                  -- turno semanal; dos renglones si hay comida
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  barbero_id  BIGINT UNSIGNED NOT NULL,
  sucursal_id BIGINT UNSIGNED NOT NULL,
  dia_semana  TINYINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6), -- 0 = domingo
  entra       TIME NOT NULL,
  sale        TIME NOT NULL,
  CHECK (sale > entra),
  FOREIGN KEY (negocio_id, barbero_id, sucursal_id) REFERENCES barbero_sucursales(negocio_id, barbero_id, sucursal_id)
) ENGINE=INNODB;

CREATE TABLE bloqueos (                                  -- vacaciones, permisos, descansos especiales
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  barbero_id  BIGINT UNSIGNED NOT NULL,
  inicio      DATETIME NOT NULL,
  fin         DATETIME NOT NULL,
  motivo      VARCHAR(200),
  CHECK (fin > inicio),
  FOREIGN KEY (negocio_id, barbero_id) REFERENCES barberos(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE asistencias (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  sucursal_id BIGINT UNSIGNED NOT NULL,
  barbero_id BIGINT UNSIGNED,                            -- barbero...
  usuario_id BIGINT UNSIGNED,                            -- ...u otro miembro del personal
  entrada DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  salida DATETIME,
  CHECK ((barbero_id IS NULL) <> (usuario_id IS NULL)),
  CHECK (salida IS NULL OR salida > entrada),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, barbero_id) REFERENCES barberos(negocio_id, id),
  FOREIGN KEY (negocio_id, usuario_id) REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE paquetes (  -- ejemplo: corte + barba
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_paquete (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE paquete_servicios (
  negocio_id BIGINT UNSIGNED NOT NULL,
  paquete_id BIGINT UNSIGNED NOT NULL,
  servicio_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (paquete_id, servicio_id),
  FOREIGN KEY (negocio_id, paquete_id) REFERENCES paquetes(negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE promociones (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  tipo ENUM('porcentaje','monto','2x1') NOT NULL,
  valor DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (valor >= 0),
  servicio_id BIGINT UNSIGNED,                           -- vacio = cualquiera
  dia_semana TINYINT CHECK (dia_semana BETWEEN 0 AND 6), -- vacio = todos los dias
  desde DATE NOT NULL,
  hasta DATE,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (tipo <> 'porcentaje' OR valor <= 100),
  UNIQUE KEY ux_promocion (negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

-- ============================================================
-- 4. CLIENTES, CITAS Y FILA DE ESPERA
-- ============================================================
CREATE TABLE clientes (
  id                 BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id         BIGINT UNSIGNED NOT NULL,
  nombre             VARCHAR(120) NOT NULL,
  telefono           VARCHAR(20),
  notas              TEXT,                               -- "degradado bajo, navaja del 1"
  acepta_mensajes    BOOLEAN NOT NULL DEFAULT FALSE,
  aviso_aceptado_en  DATETIME,                           -- acepto el aviso de privacidad al reservar
  creado_en          DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE KEY ux_cliente (negocio_id, id),
  UNIQUE KEY ux_cliente_telefono (negocio_id, telefono),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE cliente_datos_fiscales (  -- para facturarle al cliente
  negocio_id BIGINT UNSIGNED NOT NULL,
  cliente_id BIGINT UNSIGNED NOT NULL,
  razon_social VARCHAR(200) NOT NULL,
  rfc VARCHAR(13) NOT NULL,
  regimen_fiscal VARCHAR(5) NOT NULL,
  cp_fiscal CHAR(5) NOT NULL,
  uso_cfdi VARCHAR(5) NOT NULL,
  correo VARCHAR(190),
  PRIMARY KEY (cliente_id),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE citas (
  id                  BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id          BIGINT UNSIGNED NOT NULL,
  sucursal_id         BIGINT UNSIGNED NOT NULL,
  barbero_id          BIGINT UNSIGNED NOT NULL,
  cliente_id          BIGINT UNSIGNED NOT NULL,
  inicio              DATETIME NOT NULL,
  fin                 DATETIME NOT NULL,
  estado              ENUM('pendiente','confirmada','en_servicio','terminada','cancelada','no_asistio')
                      NOT NULL DEFAULT 'pendiente',
  origen              ENUM('web','app','mostrador') NOT NULL DEFAULT 'web',
  paquete_id          BIGINT UNSIGNED,
  codigo_publico      CHAR(32) NOT NULL UNIQUE DEFAULT (LOWER(HEX(RANDOM_BYTES(16)))), -- link para cancelar o reagendar
  creado_en           DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK (fin > inicio),
  UNIQUE KEY ux_cita (negocio_id, id),
  KEY ix_citas_dia (negocio_id, inicio),
  KEY ix_citas_barbero (barbero_id, inicio),
  FOREIGN KEY (negocio_id, barbero_id, sucursal_id) REFERENCES barbero_sucursales(negocio_id, barbero_id, sucursal_id),
  FOREIGN KEY (negocio_id, cliente_id)  REFERENCES clientes(negocio_id, id),
  FOREIGN KEY (negocio_id, paquete_id) REFERENCES paquetes(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE cita_historial (  -- cambios de estado y de hora; se llena sola
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  cita_id BIGINT UNSIGNED NOT NULL,
  estado_antes VARCHAR(20) NOT NULL,
  estado_despues VARCHAR(20) NOT NULL,
  inicio_antes DATETIME NOT NULL,
  inicio_despues DATETIME NOT NULL,
  ocurrido_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (negocio_id, cita_id) REFERENCES citas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE cliente_fotos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  cliente_id BIGINT UNSIGNED NOT NULL,
  cita_id BIGINT UNSIGNED,
  foto_url VARCHAR(500) NOT NULL,            -- la imagen va en almacenamiento de archivos
  autoriza_publicar BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id),
  FOREIGN KEY (negocio_id, cita_id) REFERENCES citas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE cita_servicios (
  negocio_id   BIGINT UNSIGNED NOT NULL,
  cita_id      BIGINT UNSIGNED NOT NULL,
  servicio_id  BIGINT UNSIGNED NOT NULL,
  precio       DECIMAL(10,2) NOT NULL CHECK (precio >= 0), -- precio al agendar
  PRIMARY KEY (cita_id, servicio_id),
  FOREIGN KEY (negocio_id, cita_id)     REFERENCES citas(negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE fila_espera (                               -- clientes que llegan sin cita
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id   BIGINT UNSIGNED NOT NULL,
  sucursal_id  BIGINT UNSIGNED NOT NULL,
  cliente_id   BIGINT UNSIGNED,                          -- vacio si no quiere registrarse
  nombre       VARCHAR(120) NOT NULL,
  servicio_id  BIGINT UNSIGNED,
  barbero_id   BIGINT UNSIGNED,                          -- vacio = con cualquiera
  estado       ENUM('esperando','en_servicio','atendido','se_fue') NOT NULL DEFAULT 'esperando',
  llego_en     DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  atendido_en  DATETIME,
  UNIQUE KEY ux_fila (negocio_id, id),
  KEY ix_fila (sucursal_id, estado, llego_en),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, cliente_id)  REFERENCES clientes(negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id),
  FOREIGN KEY (negocio_id, barbero_id)  REFERENCES barberos(negocio_id, id)
) ENGINE=INNODB;

-- ============================================================
-- 5. PRODUCTOS
-- ============================================================
CREATE TABLE productos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  codigo VARCHAR(60),
  precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  costo DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (costo >= 0),
  iva_pct DECIMAL(5,2) NOT NULL DEFAULT 16 CHECK (iva_pct BETWEEN 0 AND 100),
  stock_minimo INT NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0), -- por sucursal
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_producto (negocio_id, id),
  UNIQUE KEY ux_producto_codigo (negocio_id, codigo),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

-- ============================================================
-- 6. CAJA, VENTAS Y COMISIONES
-- ============================================================
CREATE TABLE cajas (                                     -- apertura y corte
  id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id        BIGINT UNSIGNED NOT NULL,
  sucursal_id       BIGINT UNSIGNED NOT NULL,
  abierta_por       BIGINT UNSIGNED NOT NULL,
  abierta_en        DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  fondo_inicial     DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (fondo_inicial >= 0),
  cerrada_por       BIGINT UNSIGNED,
  cerrada_en        DATETIME,
  efectivo_contado  DECIMAL(10,2),
  sucursal_abierta  BIGINT UNSIGNED GENERATED ALWAYS AS (IF(cerrada_en IS NULL, sucursal_id, NULL)) VIRTUAL,
  CHECK ((cerrada_en IS NULL) = (efectivo_contado IS NULL)),
  UNIQUE KEY ux_caja (negocio_id, id),
  UNIQUE KEY ux_una_caja_abierta (sucursal_abierta),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, abierta_por) REFERENCES miembros(negocio_id, usuario_id),
  FOREIGN KEY (negocio_id, cerrada_por) REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE ventas (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id    BIGINT UNSIGNED NOT NULL,
  caja_id       BIGINT UNSIGNED NOT NULL,
  cita_id       BIGINT UNSIGNED,                         -- si vino con cita
  fila_id       BIGINT UNSIGNED,                         -- si vino de la fila de espera
  cliente_id    BIGINT UNSIGNED,
  cancelada     BOOLEAN NOT NULL DEFAULT FALSE,
  codigo_publico CHAR(32) NOT NULL UNIQUE DEFAULT (LOWER(HEX(RANDOM_BYTES(16)))), -- link del ticket y la resena
  creado_en     DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  cita_cobrada  BIGINT UNSIGNED GENERATED ALWAYS AS (IF(cancelada, NULL, cita_id)) VIRTUAL,
  fila_cobrada  BIGINT UNSIGNED GENERATED ALWAYS AS (IF(cancelada, NULL, fila_id)) VIRTUAL,
  CHECK (cita_id IS NULL OR fila_id IS NULL),
  UNIQUE KEY ux_venta (negocio_id, id),
  UNIQUE KEY ux_cita_una_vez (cita_cobrada),
  UNIQUE KEY ux_fila_una_vez (fila_cobrada),
  KEY ix_ventas_fecha (negocio_id, creado_en),
  FOREIGN KEY (negocio_id, caja_id)    REFERENCES cajas(negocio_id, id),
  FOREIGN KEY (negocio_id, cita_id)    REFERENCES citas(negocio_id, id),
  FOREIGN KEY (negocio_id, fila_id)    REFERENCES fila_espera(negocio_id, id),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE venta_detalle (                             -- un renglon por servicio, producto o paquete
  id               BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id       BIGINT UNSIGNED NOT NULL,
  venta_id         BIGINT UNSIGNED NOT NULL,
  servicio_id      BIGINT UNSIGNED,
  producto_id      BIGINT UNSIGNED,
  paquete_id       BIGINT UNSIGNED,
  promocion_id     BIGINT UNSIGNED,                      -- promocion que dio el descuento
  barbero_id       BIGINT UNSIGNED,                      -- quien gana la comision
  cantidad         INT NOT NULL DEFAULT 1 CHECK (cantidad > 0),
  precio_unitario  DECIMAL(10,2) NOT NULL CHECK (precio_unitario >= 0),
  descuento        DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (descuento >= 0),
  comision_pct     DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK (comision_pct BETWEEN 0 AND 100),
  iva_pct          DECIMAL(5,2) NOT NULL DEFAULT 16 CHECK (iva_pct BETWEEN 0 AND 100),
  importe          DECIMAL(12,2) GENERATED ALWAYS AS (cantidad * precio_unitario - descuento) STORED,
  comision         DECIMAL(12,2) GENERATED ALWAYS AS
                   (ROUND((cantidad * precio_unitario - descuento) * comision_pct / 100, 2)) STORED,
  CHECK ((servicio_id IS NOT NULL) + (producto_id IS NOT NULL) + (paquete_id IS NOT NULL) = 1),
  CHECK (descuento <= cantidad * precio_unitario),
  FOREIGN KEY (negocio_id, venta_id)    REFERENCES ventas(negocio_id, id),
  FOREIGN KEY (negocio_id, servicio_id) REFERENCES servicios(negocio_id, id),
  FOREIGN KEY (negocio_id, producto_id) REFERENCES productos(negocio_id, id),
  FOREIGN KEY (negocio_id, paquete_id) REFERENCES paquetes(negocio_id, id),
  FOREIGN KEY (negocio_id, promocion_id) REFERENCES promociones(negocio_id, id),
  FOREIGN KEY (negocio_id, barbero_id)  REFERENCES barberos(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE venta_pagos (                               -- varios renglones = pago mixto
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  venta_id    BIGINT UNSIGNED NOT NULL,
  metodo      ENUM('efectivo','tarjeta','transferencia','anticipo') NOT NULL,
  monto       DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  propina     DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (propina >= 0),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE gastos (                                    -- salidas de efectivo de la caja
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  caja_id     BIGINT UNSIGNED NOT NULL,
  concepto    VARCHAR(200) NOT NULL,
  monto       DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  creado_en   DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (negocio_id, caja_id) REFERENCES cajas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE pagos_comision (                            -- si se paga con efectivo de caja, captura tambien el gasto
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id  BIGINT UNSIGNED NOT NULL,
  barbero_id  BIGINT UNSIGNED NOT NULL,
  desde       DATE NOT NULL,
  hasta       DATE NOT NULL,
  monto       DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  pagado_en   DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK (hasta >= desde),
  FOREIGN KEY (negocio_id, barbero_id) REFERENCES barberos(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE anticipos (  -- al cobrar se captura en venta_pagos con metodo anticipo
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  cita_id BIGINT UNSIGNED NOT NULL UNIQUE,
  monto DECIMAL(10,2) NOT NULL CHECK (monto > 0),
  metodo ENUM('tarjeta','transferencia') NOT NULL, -- se paga en linea, no entra a la caja
  referencia VARCHAR(120) UNIQUE,
  estado ENUM('pendiente','pagado','aplicado','devuelto','retenido') NOT NULL DEFAULT 'pendiente',
  venta_id BIGINT UNSIGNED,                              -- venta donde se aplico
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK (estado <> 'aplicado' OR venta_id IS NOT NULL),
  FOREIGN KEY (negocio_id, cita_id) REFERENCES citas(negocio_id, id),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE facturas (  -- CFDI emitido por un proveedor autorizado
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  venta_id BIGINT UNSIGNED NOT NULL,
  cliente_id BIGINT UNSIGNED,                            -- vacio = publico en general
  uuid_sat CHAR(36) UNIQUE,
  total DECIMAL(12,2) NOT NULL CHECK (total > 0),
  estado ENUM('pendiente','timbrada','error','cancelada') NOT NULL DEFAULT 'pendiente',
  xml_url VARCHAR(500),
  pdf_url VARCHAR(500),
  error VARCHAR(500),
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  venta_vigente BIGINT UNSIGNED GENERATED ALWAYS AS (IF(estado = 'cancelada', NULL, venta_id)) VIRTUAL,
  UNIQUE KEY ux_factura_por_venta (venta_vigente),
  CHECK (estado <> 'timbrada' OR uuid_sat IS NOT NULL),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id)
) ENGINE=INNODB;

-- ============================================================
-- 7. INVENTARIO, PROVEEDORES Y TRASPASOS
--    Venta, compra y traspaso mueven el inventario solos.
-- ============================================================
CREATE TABLE proveedores (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  telefono VARCHAR(20),
  notas VARCHAR(500),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY ux_proveedor (negocio_id, id),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id)
) ENGINE=INNODB;

CREATE TABLE compras (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  sucursal_id BIGINT UNSIGNED NOT NULL,                  -- donde entra la mercancia
  proveedor_id BIGINT UNSIGNED,
  folio VARCHAR(60),
  recibida_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  UNIQUE KEY ux_compra (negocio_id, id),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, proveedor_id) REFERENCES proveedores(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE compra_detalle (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  compra_id BIGINT UNSIGNED NOT NULL,
  producto_id BIGINT UNSIGNED NOT NULL,
  cantidad INT NOT NULL CHECK (cantidad > 0),
  costo_unitario DECIMAL(10,2) NOT NULL CHECK (costo_unitario >= 0),
  FOREIGN KEY (negocio_id, compra_id) REFERENCES compras(negocio_id, id),
  FOREIGN KEY (negocio_id, producto_id) REFERENCES productos(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE traspasos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  origen_id BIGINT UNSIGNED NOT NULL,
  destino_id BIGINT UNSIGNED NOT NULL,
  usuario_id BIGINT UNSIGNED NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CHECK (origen_id <> destino_id),
  UNIQUE KEY ux_traspaso (negocio_id, id),
  FOREIGN KEY (negocio_id, origen_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, destino_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, usuario_id) REFERENCES miembros(negocio_id, usuario_id)
) ENGINE=INNODB;

CREATE TABLE traspaso_detalle (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  traspaso_id BIGINT UNSIGNED NOT NULL,
  producto_id BIGINT UNSIGNED NOT NULL,
  cantidad INT NOT NULL CHECK (cantidad > 0),
  FOREIGN KEY (negocio_id, traspaso_id) REFERENCES traspasos(negocio_id, id),
  FOREIGN KEY (negocio_id, producto_id) REFERENCES productos(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE movimientos_inventario (  -- a mano solo: inicial y ajuste
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  sucursal_id BIGINT UNSIGNED NOT NULL,
  producto_id BIGINT UNSIGNED NOT NULL,
  cantidad INT NOT NULL CHECK (cantidad <> 0), -- entra positivo, sale negativo
  motivo ENUM('inicial','compra','venta','devolucion','traspaso','ajuste') NOT NULL,
  origen_id BIGINT UNSIGNED,                             -- id de la compra, venta o traspaso
  nota VARCHAR(200),
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  KEY ix_existencia (sucursal_id, producto_id),
  FOREIGN KEY (negocio_id, sucursal_id) REFERENCES sucursales(negocio_id, id),
  FOREIGN KEY (negocio_id, producto_id) REFERENCES productos(negocio_id, id)
) ENGINE=INNODB;

-- ============================================================
-- 8. MENSAJES, LEALTAD Y RESENAS
-- ============================================================
CREATE TABLE mensajes (  -- todo lo que se manda: recordatorios, cobros, tickets
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  tipo ENUM('recordatorio_cita','aviso_cobro','ticket','regresa','resena','otro') NOT NULL,
  canal ENUM('whatsapp_boton','whatsapp_auto','correo') NOT NULL,
  cliente_id BIGINT UNSIGNED,
  cita_id BIGINT UNSIGNED,
  venta_id BIGINT UNSIGNED,
  destino VARCHAR(190) NOT NULL,             -- telefono o correo
  texto VARCHAR(1000) NOT NULL,
  programado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  estado ENUM('pendiente','enviado','error','cancelado') NOT NULL DEFAULT 'pendiente',
  enviado_en DATETIME,
  error VARCHAR(300),
  costo DECIMAL(8,4) NOT NULL DEFAULT 0,
  clave_unica VARCHAR(120) UNIQUE,           -- ej. 'recordatorio-cita-15': evita mandarlo dos veces
  KEY ix_mensajes_por_enviar (estado, programado_en),
  FOREIGN KEY (negocio_id) REFERENCES negocios(id),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id),
  FOREIGN KEY (negocio_id, cita_id) REFERENCES citas(negocio_id, id),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE lealtad_programas (
  negocio_id BIGINT UNSIGNED PRIMARY KEY,
  visitas_para_premio INT NOT NULL DEFAULT 10 CHECK (visitas_para_premio > 1),
  servicio_premio_id BIGINT UNSIGNED NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (negocio_id, servicio_premio_id) REFERENCES servicios(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE lealtad_sellos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  cliente_id BIGINT UNSIGNED NOT NULL,
  venta_id BIGINT UNSIGNED NOT NULL,
  sellos INT NOT NULL CHECK (sellos <> 0),   -- 1 por visita; negativo al canjear el premio
  UNIQUE (venta_id, sellos),
  FOREIGN KEY (negocio_id, cliente_id) REFERENCES clientes(negocio_id, id),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id)
) ENGINE=INNODB;

CREATE TABLE resenas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  negocio_id BIGINT UNSIGNED NOT NULL,
  venta_id BIGINT UNSIGNED NOT NULL UNIQUE,              -- solo opina quien si fue atendido
  barbero_id BIGINT UNSIGNED,
  estrellas TINYINT NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
  comentario VARCHAR(1000),
  publicada BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  FOREIGN KEY (negocio_id, venta_id) REFERENCES ventas(negocio_id, id),
  FOREIGN KEY (negocio_id, barbero_id) REFERENCES barberos(negocio_id, id)
) ENGINE=INNODB;

-- ============================================================
-- 9. CONSULTAS LISTAS PARA LAS PANTALLAS
-- ============================================================
-- Hoy se calcula como UTC-6 (hora del centro de Mexico)
CREATE VIEW v_suscripciones AS
SELECT n.id AS negocio_id, n.nombre AS negocio, p.nombre AS plan, p.precio_mensual, s.vigente_hasta,
       DATEDIFF(s.vigente_hasta, DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) AS dias_restantes,
       CASE WHEN s.baja_en IS NOT NULL THEN 'baja'
            WHEN s.suspendida THEN 'suspendida'
            WHEN DATEDIFF(s.vigente_hasta, DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) > 7 THEN 'al_corriente'
            WHEN DATEDIFF(s.vigente_hasta, DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) >= 0 THEN 'por_vencer'
            WHEN DATEDIFF(s.vigente_hasta, DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) >= -s.dias_gracia THEN 'en_gracia'
            ELSE 'solo_consulta' END AS estado
  FROM suscripciones s JOIN negocios n ON n.id = s.negocio_id JOIN planes p ON p.id = s.plan_id;

CREATE VIEW v_corte_caja AS
SELECT x.*, x.fondo_inicial + x.efectivo_cobrado - x.gastos AS efectivo_esperado,
       x.efectivo_contado - (x.fondo_inicial + x.efectivo_cobrado - x.gastos) AS diferencia
  FROM (SELECT c.negocio_id, c.id AS caja_id, c.sucursal_id, c.abierta_en, c.cerrada_en,
               c.fondo_inicial, c.efectivo_contado,
               (SELECT COALESCE(SUM(vp.monto + vp.propina), 0) FROM ventas v
                  JOIN venta_pagos vp ON vp.venta_id = v.id
                 WHERE v.caja_id = c.id AND NOT v.cancelada AND vp.metodo = 'efectivo') AS efectivo_cobrado,
               (SELECT COALESCE(SUM(g.monto), 0) FROM gastos g WHERE g.caja_id = c.id) AS gastos
          FROM cajas c) X;

CREATE VIEW v_comisiones AS
SELECT x.*, x.ganado - x.pagado AS pendiente
  FROM (SELECT b.negocio_id, b.id AS barbero_id, b.nombre AS barbero,
               (SELECT COALESCE(SUM(d.comision), 0) FROM venta_detalle d JOIN ventas v ON v.id = d.venta_id
                 WHERE d.barbero_id = b.id AND NOT v.cancelada) AS ganado,
               (SELECT COALESCE(SUM(pc.monto), 0) FROM pagos_comision pc WHERE pc.barbero_id = b.id) AS pagado
          FROM barberos b) X;

-- Conectado = con actividad en los ultimos 5 minutos
CREATE VIEW v_usuarios_conectados AS
SELECT s.id AS sesion_id, s.negocio_id, n.nombre AS negocio, u.nombre AS usuario, m.rol, s.equipo, s.ultima_actividad
  FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
  LEFT JOIN negocios n ON n.id = s.negocio_id
  LEFT JOIN miembros m ON m.negocio_id = s.negocio_id AND m.usuario_id = s.usuario_id
 WHERE s.cerrada_en IS NULL AND s.expira_en > UTC_TIMESTAMP()
   AND s.ultima_actividad >= UTC_TIMESTAMP() - INTERVAL 5 MINUTE;

CREATE VIEW v_actividad_negocios AS
SELECT n.id AS negocio_id, n.nombre AS negocio, MAX(s.ultima_actividad) AS ultima_actividad,
       DATEDIFF(UTC_TIMESTAMP(), MAX(s.ultima_actividad)) AS dias_sin_usar
  FROM negocios n LEFT JOIN sesiones s ON s.negocio_id = n.id GROUP BY n.id, n.nombre;

CREATE VIEW v_existencias AS
SELECT su.negocio_id, su.id AS sucursal_id, su.nombre AS sucursal, p.id AS producto_id, p.nombre AS producto,
       COALESCE(SUM(m.cantidad), 0) AS existencia, p.stock_minimo,
       COALESCE(SUM(m.cantidad), 0) <= p.stock_minimo AS poco_inventario
  FROM sucursales su JOIN productos p ON p.negocio_id = su.negocio_id AND p.activo
  LEFT JOIN movimientos_inventario m ON m.sucursal_id = su.id AND m.producto_id = p.id
 WHERE su.activa GROUP BY su.negocio_id, su.id, su.nombre, p.id, p.nombre, p.stock_minimo;

-- Historial resumido: visitas, gasto, dias sin volver y sellos
CREATE VIEW v_clientes AS
SELECT c.negocio_id, c.id AS cliente_id, c.nombre, c.telefono, c.acepta_mensajes,
       (SELECT COUNT(*) FROM ventas v WHERE v.cliente_id = c.id AND NOT v.cancelada) AS visitas,
       (SELECT COALESCE(SUM(d.importe), 0) FROM ventas v JOIN venta_detalle d ON d.venta_id = v.id
         WHERE v.cliente_id = c.id AND NOT v.cancelada) AS gasto_total,
       (SELECT DATEDIFF(UTC_TIMESTAMP(), MAX(v.creado_en)) FROM ventas v
         WHERE v.cliente_id = c.id AND NOT v.cancelada) AS dias_sin_volver,
       (SELECT COALESCE(SUM(l.sellos), 0) FROM lealtad_sellos l JOIN ventas v ON v.id = l.venta_id
         WHERE l.cliente_id = c.id AND NOT v.cancelada) AS sellos
  FROM clientes c;

-- Una fila por renglon vendido: base para reportes y para descargar a Excel
CREATE VIEW v_ventas AS
SELECT v.negocio_id, v.id AS venta_id, v.creado_en, su.nombre AS sucursal, b.nombre AS barbero, c.nombre AS cliente,
       COALESCE(s.nombre, p.nombre, q.nombre) AS concepto, d.cantidad, d.descuento, d.importe, d.comision
  FROM ventas v JOIN venta_detalle d ON d.venta_id = v.id
  JOIN cajas k ON k.id = v.caja_id JOIN sucursales su ON su.id = k.sucursal_id
  LEFT JOIN barberos b ON b.id = d.barbero_id LEFT JOIN clientes c ON c.id = v.cliente_id
  LEFT JOIN servicios s ON s.id = d.servicio_id LEFT JOIN productos p ON p.id = d.producto_id
  LEFT JOIN paquetes q ON q.id = d.paquete_id
 WHERE NOT v.cancelada;

-- ============================================================
-- 10. REGLAS AUTOMATICAS
-- ============================================================
DELIMITER $$

-- Detiene la operacion si la barberia vencio o esta suspendida
CREATE PROCEDURE exigir_suscripcion(IN p_negocio BIGINT UNSIGNED)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM suscripciones
                  WHERE negocio_id = p_negocio AND NOT suspendida AND baja_en IS NULL
                    AND vigente_hasta + INTERVAL dias_gracia DAY >= DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Suscripcion vencida: la cuenta esta en solo consulta';
  END IF;
END$$

-- Detiene citas encimadas del mismo barbero, incluso si dos personas reservan a la vez
CREATE PROCEDURE exigir_horario_libre(IN p_cita BIGINT UNSIGNED, IN p_barbero BIGINT UNSIGNED,
                                      IN p_inicio DATETIME, IN p_fin DATETIME)
BEGIN
  DECLARE v_id BIGINT UNSIGNED;
  DECLARE v_choques INT;
  SELECT id INTO v_id FROM barberos WHERE id = p_barbero FOR UPDATE;   -- una reserva a la vez por barbero
  SELECT COUNT(*) INTO v_choques FROM citas
   WHERE barbero_id = p_barbero AND id <> p_cita AND estado NOT IN ('cancelada','no_asistio')
     AND inicio < p_fin AND fin > p_inicio FOR SHARE;
  IF v_choques > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El barbero ya tiene una cita en ese horario';
  END IF;
END$$

CREATE TRIGGER citas_antes_crear BEFORE INSERT ON citas FOR EACH ROW
BEGIN
  CALL exigir_suscripcion(NEW.negocio_id);
  IF NEW.estado NOT IN ('cancelada','no_asistio') THEN
    CALL exigir_horario_libre(0, NEW.barbero_id, NEW.inicio, NEW.fin);
  END IF;
END$$

CREATE TRIGGER citas_antes_cambiar BEFORE UPDATE ON citas FOR EACH ROW
BEGIN
  CALL exigir_suscripcion(NEW.negocio_id);
  IF NEW.estado NOT IN ('cancelada','no_asistio') AND
     (NEW.barbero_id <> OLD.barbero_id OR NEW.inicio <> OLD.inicio OR NEW.fin <> OLD.fin
      OR OLD.estado IN ('cancelada','no_asistio')) THEN
    CALL exigir_horario_libre(NEW.id, NEW.barbero_id, NEW.inicio, NEW.fin);
  END IF;
END$$

CREATE TRIGGER fila_antes_crear BEFORE INSERT ON fila_espera FOR EACH ROW
  CALL exigir_suscripcion(NEW.negocio_id)$$

CREATE TRIGGER cajas_antes_abrir BEFORE INSERT ON cajas FOR EACH ROW
  CALL exigir_suscripcion(NEW.negocio_id)$$

CREATE TRIGGER ventas_antes_crear BEFORE INSERT ON ventas FOR EACH ROW
BEGIN
  CALL exigir_suscripcion(NEW.negocio_id);
  IF EXISTS (SELECT 1 FROM cajas WHERE id = NEW.caja_id AND cerrada_en IS NOT NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La caja ya esta cerrada';
  END IF;
END$$

-- Registrar una mensualidad extiende la vigencia
CREATE TRIGGER pago_extiende_vigencia AFTER INSERT ON pagos_suscripcion FOR EACH ROW
  UPDATE suscripciones
     SET vigente_hasta = GREATEST(vigente_hasta, DATE(UTC_TIMESTAMP() - INTERVAL 6 HOUR)) + INTERVAL NEW.meses MONTH
   WHERE negocio_id = NEW.negocio_id$$

CREATE TRIGGER suscripcion_alta AFTER INSERT ON suscripciones FOR EACH ROW
  INSERT INTO suscripcion_eventos (negocio_id, tipo, plan_id) VALUES (NEW.negocio_id, 'alta', NEW.plan_id)$$

CREATE TRIGGER suscripcion_cambio AFTER UPDATE ON suscripciones FOR EACH ROW
BEGIN
  IF NEW.plan_id <> OLD.plan_id THEN
    INSERT INTO suscripcion_eventos (negocio_id, tipo, plan_anterior_id, plan_id)
    VALUES (NEW.negocio_id, 'cambio_plan', OLD.plan_id, NEW.plan_id);
  END IF;
  IF NEW.baja_en IS NOT NULL AND OLD.baja_en IS NULL THEN
    INSERT INTO suscripcion_eventos (negocio_id, tipo, plan_id) VALUES (NEW.negocio_id, 'baja', NEW.plan_id);
  ELSEIF NEW.suspendida AND NOT OLD.suspendida THEN
    INSERT INTO suscripcion_eventos (negocio_id, tipo, plan_id) VALUES (NEW.negocio_id, 'suspension', NEW.plan_id);
  ELSEIF (OLD.suspendida AND NOT NEW.suspendida) OR (OLD.baja_en IS NOT NULL AND NEW.baja_en IS NULL) THEN
    INSERT INTO suscripcion_eventos (negocio_id, tipo, plan_id) VALUES (NEW.negocio_id, 'reactivacion', NEW.plan_id);
  END IF;
END$$

-- El plan limita cuantas sucursales activas puede tener
CREATE PROCEDURE exigir_cupo_sucursales(IN p_negocio BIGINT UNSIGNED)
BEGIN
  IF (SELECT COUNT(*) FROM sucursales WHERE negocio_id = p_negocio AND activa) >=
     COALESCE((SELECT p.max_sucursales FROM suscripciones s JOIN planes p ON p.id = s.plan_id
                WHERE s.negocio_id = p_negocio), 0) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El plan no permite mas sucursales';
  END IF;
END$$
CREATE TRIGGER sucursales_antes_crear BEFORE INSERT ON sucursales FOR EACH ROW
BEGIN IF NEW.activa THEN CALL exigir_cupo_sucursales(NEW.negocio_id); END IF; END$$
CREATE TRIGGER sucursales_antes_cambiar BEFORE UPDATE ON sucursales FOR EACH ROW
BEGIN IF NEW.activa AND NOT OLD.activa THEN CALL exigir_cupo_sucursales(NEW.negocio_id); END IF; END$$

CREATE TRIGGER citas_guardar_historial AFTER UPDATE ON citas FOR EACH ROW
BEGIN
  IF NEW.estado <> OLD.estado OR NEW.inicio <> OLD.inicio THEN
    INSERT INTO cita_historial (negocio_id, cita_id, estado_antes, estado_despues, inicio_antes, inicio_despues)
    VALUES (NEW.negocio_id, NEW.id, OLD.estado, NEW.estado, OLD.inicio, NEW.inicio);
  END IF;
END$$

-- Inventario automatico. El detalle no se edita: se cancela la venta o se hace un ajuste.
CREATE TRIGGER venta_descuenta_inventario AFTER INSERT ON venta_detalle FOR EACH ROW
BEGIN
  IF NEW.producto_id IS NOT NULL THEN
    INSERT INTO movimientos_inventario (negocio_id, sucursal_id, producto_id, cantidad, motivo, origen_id)
    SELECT NEW.negocio_id, k.sucursal_id, NEW.producto_id, -NEW.cantidad, 'venta', v.id
      FROM ventas v JOIN cajas k ON k.id = v.caja_id WHERE v.id = NEW.venta_id;
  END IF;
END$$
CREATE TRIGGER ventas_antes_cambiar BEFORE UPDATE ON ventas FOR EACH ROW
BEGIN
  IF OLD.cancelada AND NOT NEW.cancelada THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Una venta cancelada no se reactiva; registra otra';
  END IF;
END$$
CREATE TRIGGER venta_cancelada AFTER UPDATE ON ventas FOR EACH ROW
BEGIN
  IF NEW.cancelada AND NOT OLD.cancelada THEN
    INSERT INTO movimientos_inventario (negocio_id, sucursal_id, producto_id, cantidad, motivo, origen_id)
    SELECT d.negocio_id, k.sucursal_id, d.producto_id, d.cantidad, 'devolucion', NEW.id
      FROM venta_detalle d JOIN cajas k ON k.id = NEW.caja_id
     WHERE d.venta_id = NEW.id AND d.producto_id IS NOT NULL;
    INSERT INTO bitacora (negocio_id, usuario_id, tabla, registro_id, accion)
    VALUES (NEW.negocio_id, @app_usuario_id, 'ventas', NEW.id, 'cancelar');
  END IF;
END$$
CREATE TRIGGER compra_suma_inventario AFTER INSERT ON compra_detalle FOR EACH ROW
BEGIN
  INSERT INTO movimientos_inventario (negocio_id, sucursal_id, producto_id, cantidad, motivo, origen_id)
  SELECT NEW.negocio_id, c.sucursal_id, NEW.producto_id, NEW.cantidad, 'compra', c.id FROM compras c WHERE c.id = NEW.compra_id;
  UPDATE productos SET costo = NEW.costo_unitario WHERE id = NEW.producto_id;
END$$
CREATE TRIGGER traspaso_mueve_inventario AFTER INSERT ON traspaso_detalle FOR EACH ROW
BEGIN
  INSERT INTO movimientos_inventario (negocio_id, sucursal_id, producto_id, cantidad, motivo, origen_id)
  SELECT NEW.negocio_id, t.origen_id, NEW.producto_id, -NEW.cantidad, 'traspaso', t.id FROM traspasos t WHERE t.id = NEW.traspaso_id;
  INSERT INTO movimientos_inventario (negocio_id, sucursal_id, producto_id, cantidad, motivo, origen_id)
  SELECT NEW.negocio_id, t.destino_id, NEW.producto_id, NEW.cantidad, 'traspaso', t.id FROM traspasos t WHERE t.id = NEW.traspaso_id;
END$$

-- Bitacora de precios, comisiones y cortes
CREATE TRIGGER bitacora_servicios AFTER UPDATE ON servicios FOR EACH ROW
BEGIN
  IF NEW.precio <> OLD.precio THEN
    INSERT INTO bitacora (negocio_id, usuario_id, tabla, registro_id, accion, antes, despues)
    VALUES (NEW.negocio_id, @app_usuario_id, 'servicios', NEW.id, 'precio', JSON_OBJECT('precio', OLD.precio), JSON_OBJECT('precio', NEW.precio));
  END IF;
END$$
CREATE TRIGGER bitacora_productos AFTER UPDATE ON productos FOR EACH ROW
BEGIN
  IF NEW.precio <> OLD.precio THEN
    INSERT INTO bitacora (negocio_id, usuario_id, tabla, registro_id, accion, antes, despues)
    VALUES (NEW.negocio_id, @app_usuario_id, 'productos', NEW.id, 'precio', JSON_OBJECT('precio', OLD.precio), JSON_OBJECT('precio', NEW.precio));
  END IF;
END$$
CREATE TRIGGER bitacora_barberos AFTER UPDATE ON barberos FOR EACH ROW
BEGIN
  IF NEW.comision_pct <> OLD.comision_pct THEN
    INSERT INTO bitacora (negocio_id, usuario_id, tabla, registro_id, accion, antes, despues)
    VALUES (NEW.negocio_id, @app_usuario_id, 'barberos', NEW.id, 'comision', JSON_OBJECT('comision_pct', OLD.comision_pct), JSON_OBJECT('comision_pct', NEW.comision_pct));
  END IF;
END$$
CREATE TRIGGER bitacora_cajas AFTER UPDATE ON cajas FOR EACH ROW
BEGIN
  IF NOT (NEW.cerrada_en <=> OLD.cerrada_en AND NEW.efectivo_contado <=> OLD.efectivo_contado AND NEW.fondo_inicial = OLD.fondo_inicial) THEN
    INSERT INTO bitacora (negocio_id, usuario_id, tabla, registro_id, accion, antes, despues)
    VALUES (NEW.negocio_id, @app_usuario_id, 'cajas', NEW.id, 'corte',
      JSON_OBJECT('cerrada_en', OLD.cerrada_en, 'efectivo_contado', OLD.efectivo_contado, 'fondo_inicial', OLD.fondo_inicial),
      JSON_OBJECT('cerrada_en', NEW.cerrada_en, 'efectivo_contado', NEW.efectivo_contado, 'fondo_inicial', NEW.fondo_inicial));
  END IF;
END$$

DELIMITER ;

-- ============================================================
-- 11. PLANES INICIALES (los de tu Excel; cambia precios a tu gusto)
-- ============================================================
INSERT INTO planes (nombre, precio_mensual, max_sucursales) VALUES ('Básico', 299, 1), ('Plus', 499, 3);

INSERT INTO funciones (clave, nombre) VALUES
 ('agenda','Agenda y citas'),('reservas','Reservas en línea'),('caja','Caja, ventas y comisiones'),('fila','Clientes sin cita'),
 ('anticipos','Anticipos'),('fotos','Fotos de cortes'),('promociones','Paquetes y promociones'),('asistencia','Asistencia'),
 ('facturacion','Facturación'),('inventario','Inventario y proveedores'),('mensajes_auto','Mensajes automáticos'),
 ('lealtad','Tarjeta de visitas'),('resenas','Reseñas'),('reportes','Reportes avanzados'),('sucursales','Varias sucursales');

-- Propuesta: Básico lleva lo esencial y Plus lleva todo
INSERT INTO plan_funciones
SELECT p.id, f.clave FROM planes p JOIN funciones f
 WHERE p.nombre = 'Plus' OR f.clave IN ('agenda','reservas','caja','fila');
