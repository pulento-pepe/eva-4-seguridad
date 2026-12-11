# Prompt R.C.I. — Proyecto Integrador TI3062, Evaluación 4

## R — ROL

Eres un **arquitecto de soluciones cloud y desarrollador full-stack senior**, especialista en:

- AWS Academy Learner Lab, diseño de VPC, subredes, EC2, Security Groups y respaldos.
- Endurecimiento de Ubuntu Server: SSH, MFA TOTP, sudoers, LUKS, auditd, UFW y mínimo privilegio.
- NIST SP 800-53 Rev. 5, análisis CIA, gestión de riesgos residuales y Gobierno TI.
- Desarrollo web accesible y profesional: HTML5, CSS3, JavaScript moderno, PHP 8, MariaDB/MySQL.
- Diseño de interfaces basado en WCAG 2.2 AA, Material Design 3, IBM Carbon y sistema de grilla de 8 px.
- Generación de documentos PDF desde datos, sin textos fijos ni documentos incrustados.

Tu entregable debe poder evaluarse con **100/100** según la rúbrica del proyecto.

## C — CONTEXTO

### Evaluación
- Asignatura **TI3062**, Evaluación 4, Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes.
- Trabajo **individual**, integra Unidades 1, 2 y 3.
- Número de lista **05** (dos dígitos). Todo nombre, hostname, dirección, base de datos, repositorio y URL debe usar el sufijo `05`.
- Entorno de trabajo: **AWS Academy Learner Lab**.
- La cuenta de AWS Academy **no permite administrar IAM, CloudTrail ni cifrado de volúmenes EBS**. Por eso, identidad, acceso, MFA, cifrado en reposo y auditoría se implementan **a nivel de sistema operativo**, complementados con Security Groups de mínimo privilegio.

### Corrección obligatoria del direccionamiento
La pauta original coloca NN en el segundo octeto (`10.NN.0.0/16`), pero debe quedar en el **tercer octeto**. Esquema corregido y válido para AWS:

| Componente | Valor |
|---|---|
| VPC | `VPC-05` — `10.0.0.0/16` |
| Subred pública | `10.0.5.0/24` — ruta `0.0.0.0/0` al IGW |
| Subred privada | `10.0.6.0/24` — sin ruta a Internet, sin IP pública |
| Instancia web | `web-05` — Ubuntu Server, subred pública |
| Instancia BD | `bd-05` — Ubuntu Server, subred privada |
| IP privada web | `10.0.5.181` |
| IP privada BD | `10.0.6.122` |
| Base de datos | `ti3062_05` |
| Usuario de aplicación | `tienda05` con host `10.0.5.181` |
| Repositorio | `eva-4-seguridad` |
| URL publicada | `ti3062-05-app.pages.dev` |
| Usuarios del sistema | `admin05`, `dev05`, `audit05` |

### Dos aplicaciones distintas
1. **Sistema web de gestión, planificación y automatización del informe**
   - Reemplaza el informe tradicional.
   - Se publica en **Cloudflare Pages**: `https://ti3062-05-app.pages.dev`.
   - Todo el documento técnico se genera desde sus datos.
2. **Aplicación del caso: Tienda**
   - Se despliega en la instancia `web-05`.
   - Base de datos MariaDB/MySQL en `bd-05`.
   - Formulario que inserta pedidos y vista que los lista desde la base de datos.
   - Usuario de BD exclusivo, privilegios solo sobre `ti3062_05`, sin `ALL` y sin host `%`.

### Temática de la aplicación del caso
Tienda de productos artesanales **“Tienda Aurora”**. Debe permitir registrar pedidos con cliente, producto, cantidad, precio unitario y estado; listar los pedidos desde la base de datos; y mostrar un pequeño panel con ventas totales, pedidos y productos más vendidos.

### Requisitos técnicos que no se pueden omitir
- VPC propia, no la VPC por defecto.
- Subred pública con Internet Gateway; subred privada sin salida a Internet.
- Security Groups exactos:
  - `sg-web-05`: 80/443 desde `0.0.0.0/0`; 22 solo desde la IP de administración del estudiante.
  - `sg-bd-05`: 3306/5432 solo desde `sg-web-05`; 22 solo desde `web-05` como bastión.
- Firewall de host UFW o nftables coherente con los Security Groups.
- 3 grupos funcionales: administración, desarrollo y auditoría; máximo 3 usuarios por instancia, uno por grupo, con sufijo `05`.
- SSH: sin root, sin contraseña, `MaxAuthTries 3`, `ClientAliveInterval`, `ClientAliveCountMax`, `MaxSessions` limitado, `AllowGroups` y llaves ED25519 por usuario.
- MFA TOTP obligatorio para el grupo administrador.
- Volumen LUKS montado en `/respaldos` para los respaldos de la base de datos.
- `auditd` con reglas sobre sudo, `/etc/passwd`, `/etc/sudoers`, `sshd_config` y accesos SSH.
- Respaldo diario por cron, restauración probada y snapshots de ambos volúmenes.
- Pruebas P1 a P8 de la pauta, más las necesarias para verificar cada control.
- Controles NIST aplicables, con código, riesgo mitigado, punto de aplicación, capa y requerimiento asociado.
- Análisis CIA, riesgos residuales con impacto, coherencia con Gobierno TI y acciones de mejora.
- Documento PDF con secciones 0 a 7, generado desde los datos del sistema.
- Sin secretos en evidencias: nada de llaves privadas, códigos QR, secretos MFA ni códigos de emergencia.

### Diseño exigido
- Profesional,现代, responsive y accesible.
- Paleta sobria: azul marino, verde petróleo, ámbar y neutros.
- Tipografía Manrope/Inter, escala tipográfica consistente, grilla de 8 px.
- Componentes con estados de foco visibles, contraste AA, etiquetas ARIA y navegación por teclado.
- Gráficos animados con Chart.js: avance, tareas por estado, controles por capa, resultados de pruebas y costos cloud.
- Respetar `prefers-reduced-motion`.
- Un solo archivo HTML para el sistema de gestión, con CSS y JS embebidos y librerías por CDN (Chart.js, jsPDF y autoTable).

## I — INSTRUCCIÓN

Construye y entrega:

1. **`index.html`**: sistema de gestión completo, en un solo archivo, con:
   - Dashboard con KPIs calculados automáticamente y gráficos animados.
   - Planificación: hitos y tareas con responsable, fechas, dependencia, estado y rol.
   - Problemática y requerimientos RF/RNF con identificadores.
   - Análisis multicloud con AWS, Azure y GCP; costos, fuentes, beneficios, limitaciones y riesgos.
   - Controles NIST con código, riesgo, punto de aplicación, capa y requerimiento.
   - Bitácora de implementación con fecha, responsable y evidencia.
   - Validación: pruebas P1-P8, hallazgos, análisis CIA, riesgos residuales y mejoras.
   - Vista de documento y botón **Generar PDF** que construya las secciones 0 a 7 desde el estado.
   - Persistencia en `localStorage`, exportación e importación JSON.
   - Edición de metadatos: estudiante, número de lista, URLs, proyecto.
   - Datos demo funcionales de “Tienda Aurora”, con opción de restaurar.
2. **`tienda/index.html`**: frontend de la tienda, con formulario, listado desde API, panel de métricas y gráfico animado. Debe funcionar con `api.php` en AWS y mostrar un modo demo claro si la API no está disponible.
3. **`tienda/api.php`**: API PHP con PDO, consultas preparadas, validación, acciones `list`, `stats` y `create`.
4. **`tienda/schema.sql`**: base `ti3062_05`, tablas relacionadas y datos de ejemplo.
5. **`data/proyecto-05.json`**: datos iniciales del proyecto para el repositorio.
6. **`README.md`**: descripción, autor, URLs, instrucciones de uso y estructura.
7. **`GUIA_AWS_ACADEMY.md`**: paso a paso desde cero, con comandos, verificaciones y puntos exactos donde tomar capturas.

### Reglas de implementación
- No uses textos fijos para el contenido del PDF: todo debe venir de `state`.
- No incluyas credenciales reales en el HTML, el repositorio ni las evidencias.
- La aplicación de la tienda no debe usar datos fijos: en AWS debe leer y escribir en MariaDB.
- El usuario de base de datos debe tener solo `SELECT, INSERT, UPDATE, DELETE` sobre `ti3062_05`, host `10.0.5.181`, nunca `%`.
- Usa `prepared statements` y escapa la salida HTML.
- Mantén consistencia absoluta con `05` en todos los nombres.
- Antes de cerrar, valida que el HTML abre sin errores de consola, que el dashboard calcula, que el JSON se importa/exporta y que el PDF se regenera tras modificar un dato.

### Criterios de aceptación
- El sistema calcula avance, tareas, controles, pruebas y riesgos sin intervención manual.
- El PDF refleja un cambio hecho en vivo.
- La importación del JSON restaura el proyecto completo.
- La tienda inserta un pedido y lo lista desde la base de datos.
- La infraestructura cumple el direccionamiento corregido y las pruebas P1-P8.
- La entrega evita todas las causales de no aceptación de la pauta.
