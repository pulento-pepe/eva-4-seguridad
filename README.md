# TI3062-05 · Proyecto Integrador de Seguridad en Infraestructura Cloud y Redes

**Tienda Aurora** — sistema de gestión del proyecto + aplicación del caso desplegada en AWS Academy.

| Dato | Valor |
|---|---|
| Estudiante | Pablo Carvajal |
| Número de lista | **05** |
| Asignatura | TI3062 · Daniel Ruz Moreno |
| Sede | La Serena |
| Sistema de gestión | <https://ti3062-05-app.pages.dev> |
| Repositorio | <https://github.com/pulento-pepe/eva-4-seguridad> |
| Aplicación del caso | <http://18.214.84.255/> (EC2 `web-05`) |
| Datos del proyecto | [`data/proyecto-05.json`](data/proyecto-05.json) |

---

## 1. Qué contiene la entrega

La pauta exige **dos aplicaciones distintas**:

1. **Sistema de gestión, planificación y automatización del informe** → `index.html`, publicado en Cloudflare Pages.
   - Panel con indicadores calculados desde los datos.
   - Planificación con hitos, tareas, responsables, fechas, dependencias y estados.
   - Problemática, actores, RF/RNF y características clave.
   - Alternativas cloud con comparación y justificación.
   - Controles NIST SP 800-53 Rev. 5 por capa y requerimiento.
   - Bitácora de implementación con evidencias.
   - Validación: pruebas P1–P13, hallazgos, CIA, riesgos residuales, Gobierno TI y mejoras.
   - **Documento técnico en PDF** (secciones 0–7) generado en vivo con jsPDF desde el estado, sin textos fijos.
   - Persistencia en `localStorage`, exportación e importación JSON, CRUD completo.

2. **Aplicación del caso, Tienda Aurora** → carpeta [`tienda/`](tienda/), desplegada en `web-05` con MariaDB en `bd-05`.
   - Formulario que **inserta** pedidos en la base de datos.
   - Vista que **lista** los pedidos desde la base de datos.
   - Tablas relacionadas (`categorias`, `productos`, `clientes`, `pedidos`), vista de ventas, métricas y gráfico.
   - Usuario `tienda05@10.0.5.181` con permisos DML solo sobre `ti3062_05`; credenciales fuera del código.
   - Modo demostración automático si la API no está disponible (solo para probar la interfaz).

La infraestructura, el endurecimiento y las pruebas se documentan paso a paso en la **[Guía AWS Academy](GUIA_AWS_ACADEMY.md)**.

Si solo necesita una explicación breve de qué se construyó y por qué, lea **[`EXPLICACION_SIMPLE.md`](EXPLICACION_SIMPLE.md)** (también disponible como `documento/EXPLICACION_SIMPLE.pdf`).

Las capturas de evidencia y la guía para tomarlas están en **[`evidencias/README.md`](evidencias/README.md)**.

---

## 2. Estructura del repositorio

```
TI3062-05/
├── index.html                  Sistema de gestión autónomo (CSS, JS y datos embebidos)
├── data/
│   └── proyecto-05.json        Fuente de verdad del proyecto (28 tareas, 23 controles NIST, 13 pruebas)
├── src/
│   ├── index.template.html     Plantilla con marcadores de build
│   ├── styles.css              Diseño Material 3 / Carbon, WCAG 2.2 AA, grilla de 8 px
│   ├── app.part1.js            Estado, cálculos, gráficos, panel, planificación, problemática, cloud
│   ├── app.part2.js            NIST, bitácora, validación, riesgos, datos y persistencia
│   ├── app.part3.js            Vista del documento y generación del PDF
│   └── app.part4.js            CRUD, modal, importación/exportación, eventos e init
├── tienda/
│   ├── index.html              Interfaz de Tienda Aurora
│   ├── api.php                 API JSON con PDO y consultas preparadas
│   ├── schema.sql              Base ti3062_05, tablas, vista y catálogo
│   ├── config.sample.php       Plantilla de credenciales
│   ├── deploy.sh               Despliegue reproducible en web-05
│   └── README.md               Detalle de la aplicación del caso
├── documento/
│   ├── TI3062-05_Documento_Tecnico.pdf   Ejemplo de PDF generado por el sistema
│   └── EXPLICACION_SIMPLE.pdf            Resumen simple en PDF
├── EXPLICACION_SIMPLE.md       Resumen simple: qué se creó y por qué
├── build.ps1                   Ensambla CSS + JS + JSON en index.html
├── serve.ps1                   Servidor HTTP local para pruebas
├── GUIA_AWS_ACADEMY.md         Guía desde cero con comandos y capturas
├── PROMPT_RCI.md               Prompt Rol–Contexto–Instrucción del proyecto
└── .gitignore
```

---

## 3. Uso del sistema de gestión

### 3.1 Abrir publicado

<https://ti3062-05-app.pages.dev>

### 3.2 Abrir en local

El archivo `index.html` es autónomo (las librerías vienen por CDN). Puede abrirlo con doble clic o servirlo para evitar restricciones de `file://`:

```powershell
cd D:\TI3062-05
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8085
# http://localhost:8085/
```

### 3.3 Operaciones principales

| Acción | Cómo |
|---|---|
| Navegar módulos | Barra lateral o teclas `Alt+1`…`Alt+9` |
| Crear / editar / eliminar | Botones «Agregar», lápiz y papelera de cada tabla |
| Cambiar estado de tarea | Selector rápido en la tabla de planificación |
| Buscar y filtrar | Campo de búsqueda y filtros de cada módulo |
| Exportar datos | Botón «Exportar JSON» (descarga `proyecto-05.json`) |
| Importar datos | Botón «Importar JSON» → seleccionar archivo del repositorio |
| Restaurar semilla | Menú de datos → «Restaurar datos iniciales» |
| Generar PDF | Botón «Generar PDF» (secciones 0–7, generadas en vivo) |
| Exportar CSV | Botón «Exportar CSV» de la tabla activa |

### 3.4 Modificar el PDF en vivo (defensa)

1. Cambie el avance de una tarea o el estado de una prueba.
2. Pulse **Generar PDF**.
3. Verifique que el cambio aparece en la sección correspondiente.
4. Exporte el JSON y confirme que el cambio está en el archivo.

El PDF se construye exclusivamente desde `state`; no hay párrafos fijos del informe en el código.

---

## 4. Reconstruir `index.html`

Si modifica `src/styles.css`, cualquier `src/app.part*.js` o `data/proyecto-05.json`:

```powershell
cd D:\TI3062-05
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

El script valida el JSON, embebe CSS/JS/seed y comprueba que las tres librerías CDN estén referenciadas. La salida es `index.html`.

---

## 5. Aplicación Tienda Aurora

### 5.1 Local (modo demostración)

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8085
# http://localhost:8085/tienda/
```

Sin PHP/MariaDB la interfaz activa el modo demo y guarda en `localStorage`. La evaluación exige el modo API: al desplegar en `web-05`, la insignia muestra «API · MariaDB conectada».

### 5.2 En AWS

Siga [`GUIA_AWS_ACADEMY.md`](GUIA_AWS_ACADEMY.md) §7–§8. Resumen:

1. MariaDB en `bd-05` con `bind-address = 10.0.6.122`.
2. Importar `tienda/schema.sql`.
3. Crear `tienda05@10.0.5.181` con `SELECT, INSERT, UPDATE, DELETE` sobre `ti3062_05`.
4. Copiar `tienda/` a `web-05`, ejecutar `sudo ./deploy.sh`.
5. Completar `/etc/tienda/config.php` (640 root:www-data).

---

## 6. Datos del proyecto

`data/proyecto-05.json` es la fuente de verdad y el respaldo que exige la pauta:

| Sección | Contenido |
|---|---|
| `meta` | Estudiante, número de lista, URLs, fechas |
| `overview` | Resumen, alcance, conclusión |
| `milestones` / `tasks` | 6 hitos y 28 tareas con rol, fechas, dependencia y estado |
| `problem` | Contexto, actores, procesos, necesidades, características |
| `requirements` | 18 RF/RNF con prioridad y control asociado |
| `cloud` / `layers` | Alternativas, comparación y defensa en profundidad |
| `nist` | 23 controles con riesgo, punto de aplicación, capa y requerimiento |
| `implementation` | Topología, Security Groups, hardening, disponibilidad y respaldos |
| `logbook` | Bitácora con fechas, responsables y evidencias |
| `tests` | 13 pruebas (P1–P13) con comando, resultado y control NIST |
| `findings` / `cia` | Hallazgos, análisis CIA, riesgos residuales |
| `governance` / `improvements` | Gobierno TI y acciones de mejora |
| `evidences` | 15 evidencias E-01…E-15 |
| `acceptance` | Checklist de causales de no aceptación |

Al importar el JSON del repositorio, el sistema restaura el proyecto completo.

---

## 7. Cumplimiento de la pauta

| Requisito | Dónde se cumple |
|---|---|
| Panel con indicadores calculados | `index.html` · Panel |
| Planificación con roles y dependencias | `index.html` · Planificación; `tasks` del JSON |
| Problemática y RF/RNF | `index.html` · Problemática; `requirements` |
| Alternativas cloud con costos y fuentes | `index.html` · Alternativas; `cloud` |
| Controles NIST por capa | `index.html` · NIST; `nist` |
| Bitácora con evidencias | `index.html` · Bitácora; `logbook` |
| Validación, CIA, riesgos y Gobierno TI | `index.html` · Validación; `tests`, `findings`, `cia`, `governance` |
| PDF generado desde los datos | `generatePDF()` en `src/app.part3.js` |
| Persistencia e import/export JSON | `localStorage` + módulo Datos |
| Repositorio `eva-4-seguridad` con `/data/proyecto-05.json` | Este repositorio |
| Publicación `ti3062-05-app.pages.dev` | Cloudflare Pages |
| Aplicación del caso distinta, con BD relacionada | `tienda/` + MariaDB |
| VPC propia, subredes, IGW, rutas | Guía §3 |
| Security Groups exactos y UFW | Guía §4 y §6.6 |
| Hardening, MFA, LUKS, auditd | Guía §6 y §9 |
| Respaldo, restauración y snapshots | Guía §9, §10 y §12 |
| Pruebas P1–P8 (+P9–P13) | Guía §11 |
| Evidencias sin secretos | Regla de capturas en la guía |

---

## 8. Autor

Pablo Carvajal · TI3062-05 · La Serena, Chile.
Trabajo individual para la Evaluación 4 (30%) de TI3062.
