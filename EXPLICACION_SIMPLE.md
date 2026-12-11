# TI3062-05 · Explicación simple de lo construido

**Autor:** Pablo Carvajal · **Número de lista:** 05  
**Asignatura:** TI3062 · Evaluación 4  
**Fecha de cierre:** 11 de diciembre de 2026

---

## 1. En una frase

Se construyeron **dos aplicaciones distintas** para cumplir la pauta:

1. Un **sistema de gestión** que planifica, documenta y genera el informe técnico.
2. Una **tienda web real** que guarda pedidos en una base de datos privada.

El sistema de gestión está en **Cloudflare Pages** y la tienda está en **AWS**, porque la pauta pide dos aplicaciones separadas y con propósitos diferentes.

| Aplicación | URL pública | Qué hace |
|---|---|---|
| Sistema de gestión | <https://ti3062-05-app.pages.dev> | Planificación, controles, bitácora, pruebas y PDF del proyecto |
| Tienda Aurora | <http://18.214.84.255/> | Formulario y listado de pedidos reales sobre MariaDB |

> La base de datos `bd-05` **no tiene IP pública** y no se abre desde Internet. Solo `web-05` puede conectarse a ella.

---

## 2. Qué se creó

### 2.1 Sistema de gestión (Cloudflare Pages)

Es una aplicación web de una sola página que funciona como **panel de control del proyecto**. Permite:

- Ver indicadores, avance, hitos y tareas.
- Revisar problemática, requerimientos y alternativas cloud.
- Consultar 23 controles NIST SP 800-53 Rev. 5.
- Registrar la bitácora y las 15 evidencias.
- Revisar las pruebas P1–P13, hallazgos y riesgos.
- Editar datos, exportar/importar JSON y **generar el documento técnico en PDF**.

El PDF no está escrito a mano: se construye desde los datos del sistema. Si se cambia el estado de una tarea o de una prueba, el PDF cambia.

### 2.2 Tienda Aurora (AWS)

Es la aplicación del caso. Está desplegada en la instancia `web-05` y usa MariaDB en `bd-05`.

- Formulario para **insertar pedidos**.
- Listado de pedidos **leídos desde la base de datos**.
- Tablas relacionadas: categorías, productos, clientes y pedidos.
- Métricas, vista de ventas y gráfico.
- La insignia debe decir **«API · MariaDB conectada»**; si dice «modo demo», no está usando la base real.

### 2.3 Infraestructura y seguridad

- VPC `10.0.0.0/16`, subred pública `10.0.5.0/24` y privada `10.0.6.0/24`.
- `web-05`: `10.0.5.181` con IP pública `18.214.84.255`.
- `bd-05`: `10.0.6.122`, sin IP pública.
- Security Groups de mínimo privilegio y UFW.
- SSH solo con llave ED25519; MFA TOTP obligatorio para `admin05`.
- Usuarios finales: `uadmin05`, `udev05`, `uaudit05`; se retiró `ubuntu`.
- `auditd`, cifrado LUKS, respaldos cifrados, restauración probada y snapshots.
- Usuario de base de datos `tienda05@10.0.5.181` con solo `SELECT, INSERT, UPDATE, DELETE` sobre `ti3062_05`.

---

## 3. Por qué se hizo así

### ¿Por qué dos aplicaciones?

Porque la pauta exige dos entregables diferentes:

- Una herramienta de **gestión y documentación** del proyecto.
- Una **aplicación del caso** que demuestre insertar y listar datos reales.

No son la misma cosa y por eso tienen URLs, tecnologías y funciones distintas.

### ¿Por qué la base de datos es privada?

Porque una base de datos expuesta a Internet es un riesgo innecesario. `bd-05` vive en la subred privada, no tiene IP pública y solo acepta conexiones desde `web-05`. Así se aplica defensa en profundidad.

### ¿Por qué el PDF se genera desde el sistema?

Para que el informe no sea un documento aparte que se desactualiza. El PDF sale del mismo estado que se edita en el panel. Eso también permite demostrar el flujo: cambio un dato → genero el PDF → el cambio aparece.

### ¿Por qué hay pruebas y evidencias?

Porque la evaluación no pide solo “que funcione”, sino demostrar **cómo se comprobó**. Las pruebas P1–P13 tienen comando, resultado esperado, resultado obtenido, fecha y control NIST asociado.

---

## 4. Por qué `https://ti3062-05-app.pages.dev/` se ve distinto

Hay varias razones posibles. Ninguna significa que el sitio esté mal.

### 4.1 No es la tienda: es el sistema de gestión

La URL de Cloudflare **no muestra la tienda Aurora**. Muestra el panel de gestión del proyecto: menú lateral, indicadores, planificación, controles, bitácora, pruebas y PDF.

La tienda está en otra URL: **<http://18.214.84.255/>**.

Que se vean distintas es correcto: son dos aplicaciones diferentes.

### 4.2 Es una aplicación de una sola página

El sistema es un solo archivo `index.html` con CSS, JavaScript y datos embebidos. No es un sitio React con varias rutas. Al navegar, el contenido cambia dentro de la misma página.

### 4.3 Se adapta al tamaño de la pantalla

En pantalla ancha se ve la barra lateral completa. En pantalla angosta o en un teléfono, la barra se convierte en un menú hamburguesa y el contenido se apila. Es diseño responsive, no una versión distinta.

### 4.4 Cada navegador puede mostrar datos diferentes

El sistema guarda el estado en `localStorage`. Si en ese navegador se editó algo antes, se verá ese estado y no el estado inicial del repositorio.

Para volver al estado de entrega:

1. Abrir **Datos del sistema**.
2. Usar **Restaurar datos iniciales**, o
3. **Importar JSON** y seleccionar `data/proyecto-05.json`.

También sirve abrir una ventana de incógnito.

### 4.5 La URL antigua era otra

`https://ti3062-05.pages.dev` corresponde a un proyecto de **otra cuenta** y muestra una aplicación React antigua. La entrega final es:

**<https://ti3062-05-app.pages.dev>**

El nombre `ti3062-05` ya estaba ocupado, por eso se usó `ti3062-05-app`. Esta desviación está documentada en la guía, sección 13.2.

---

## 5. Dónde están los documentos

| Documento | Ruta | Para qué sirve |
|---|---|---|
| Explicación simple | `EXPLICACION_SIMPLE.md` y `documento/EXPLICACION_SIMPLE.pdf` | Resumen para entender qué se hizo y por qué |
| README principal | `README.md` | Índice general, URLs, estructura y uso |
| Guía AWS Academy | `GUIA_AWS_ACADEMY.md` | Paso a paso técnico: VPC, EC2, hardening, MariaDB, pruebas |
| Documento técnico | `documento/TI3062-05_Documento_Tecnico.pdf` | Informe de 10 páginas generado por el sistema |
| Datos del proyecto | `data/proyecto-05.json` | Fuente de verdad: tareas, controles, pruebas, bitácora |
| README de la tienda | `tienda/README.md` | Detalle de la aplicación del caso y su seguridad |
| README de reconstrucción | `despliegue/README.md` | Cómo reconstruir el laboratorio desde cero |
| Prompt del proyecto | `PROMPT_RCI.md` | Rol, contexto e instrucción usados para desarrollar |

---

## 6. Demostración en dos minutos

1. Abrir **<https://ti3062-05-app.pages.dev>**.
2. Mostrar el panel, la planificación y los controles NIST.
3. Ir a **Validación** y mostrar las pruebas P1–P13.
4. Cambiar el estado de una tarea o prueba.
5. Generar el PDF y comprobar que el cambio aparece.
6. Abrir **<http://18.214.84.255/>**.
7. Crear un pedido y verlo en el listado; confirmar la insignia «API · MariaDB conectada».
8. Abrir **<http://18.214.84.255/api.php?action=health>** y mostrar la respuesta JSON con MariaDB y el conteo de pedidos.

---

## 7. Nota sobre AWS Academy

Si el laboratorio se apaga o se reinicia, la IP pública de `web-05` puede cambiar. La IP usada al cierre es **`18.214.84.255`**. Si cambia:

1. Actualizar la URL en `README.md`, `data/proyecto-05.json` y este documento.
2. Regenerar `index.html` con `build.ps1`.
3. Regenerar el PDF desde el sistema.
4. Volver a publicar en Cloudflare Pages.

La configuración interna del laboratorio no sobrevive al cierre, pero el repositorio, los scripts de reconstrucción, los respaldos y los snapshots permiten recuperar el entorno.
