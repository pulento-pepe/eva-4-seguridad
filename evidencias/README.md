# Evidencias · cómo tomarlas y subirlas

Esta carpeta guarda las capturas que respaldan cada requisito. La pauta es explícita: **lo que no esté evidenciado se considera no realizado**.

## Reglas de oro

1. **Hostname visible:** en cada terminal debe verse `uadmin05@web-05` o `uadmin05@bd-05` (o el usuario que corresponda).
2. **Sin secretos:** nunca captures llaves privadas, contraseñas, semilla TOTP, código QR, códigos de emergencia ni códigos TOTP vigentes.
3. **IP pública:** si aparece completa, tápala parcialmente. Muestra lo suficiente para demostrar la conexión.
4. **Formato PNG:** legible, sin fondo borroso. Aumenta la letra de la terminal antes de capturar.
5. **Un archivo por evidencia:** usa los nombres de la tabla para no tener que cambiar el JSON después.
6. **Captura el contexto:** nombre del recurso, región, estado y comando ejecutado. No sirve una captura recortada que no permita saber dónde se tomó.

## Cómo capturar en Windows

- Atajo: **Win + Shift + S** → seleccionar área → se copia al portapapeles.
- Abrir **Paint** o **Snipping Tool** → pegar → guardar como PNG.
- Guardar directamente en:

```text
D:\TI3062-05\evidencias\
```

Si usas Snipping Tool, puedes pulsar **Ctrl + V** después de capturar y luego **Ctrl + S**.

## Evidencias E-01 a E-14

| Archivo | Qué debe mostrar | Dónde / comando |
|---|---|---|
| `E-01-vpc-subredes.png` | VPC-05 y las dos subredes; la privada con IP pública automática deshabilitada | Consola AWS → VPC → Subnets |
| `E-02-rutas-privadas.png` | Tabla de rutas privada sin `0.0.0.0/0` | Consola AWS → Route tables |
| `E-03-security-groups.png` | Reglas de entrada/salida de `sg-web-05` y `sg-bd-05` | Consola AWS → Security Groups |
| `E-04-instancias.png` | `web-05` y `bd-05` en running; `bd-05` sin IP pública | Consola AWS → EC2 → Instances |
| `E-05-tienda.png` | Tienda con un pedido insertado, listado y la insignia «API · MariaDB conectada» | Navegador en `http://18.214.84.255/` |
| `E-06-usuarios-grupos.png` | Grupos `admin05`, `dev05`, `audit05` y solo 3 usuarios humanos | En `web-05` y `bd-05`: `getent group admin05 dev05 audit05` y `getent passwd` |
| `E-07-sshd.png` | SSH endurecido: sin root, sin password, MaxAuthTries 3, MaxSessions, AllowGroups | `sudo sshd -T \| egrep 'permitrootlogin\|passwordauthentication\|maxauthtries\|maxsessions\|clientalive\|allowgroups'` |
| `E-08-mfa.png` | PAM con `pam_google_authenticator` y bloque `Match Group admin05` | `sudo grep -n 'pam_google_authenticator' /etc/pam.d/sshd` y `sudo grep -A2 'Match Group admin05' /etc/ssh/sshd_config` |
| `E-09-ufw.png` | UFW en `web-05` y `bd-05`, coherente con los Security Groups | `sudo ufw status verbose` en ambas |
| `E-10-auditd.png` | Reglas de auditd y evento de sudo denegado | `sudo auditctl -l` y `sudo ausearch -k sudo_uso -ts recent \| tail` |
| `E-11-luks-backup.png` | LUKS abierto, `/respaldos` montado y respaldo diario | `sudo cryptsetup luksDump /dev/nvme1n1`, `mount \| grep respaldos`, `sudo ls -lh /respaldos/mariadb` |
| `E-12-restauracion.png` | Restauración con conteo de pedidos coincidente | Ver §10 de la guía |
| `E-13-pruebas-p1-p8.png` | Captura compuesta o carpeta con las pruebas P1–P8 | Ver tabla de pruebas abajo |
| `E-14-snapshots.png` | Snapshots de `web-05`, `bd-05` y volumen de respaldos en `completed` | Consola AWS → EC2 → Snapshots |
| `E-15` | Ya existe: `documento/TI3062-05_Documento_Tecnico.pdf` | No requiere captura nueva |

> Para `E-13` puedes crear la carpeta `E-13-pruebas-p1-p8/` con las capturas `P01` a `P08` y subirla completa.

## Pruebas P1 a P13

| Archivo | Qué debe mostrar | Comando o acción |
|---|---|---|
| `P01-acceso-web.png` | Tienda operativa, pedido insertado y listado, insignia API | Navegador en `http://18.214.84.255/` |
| `P02-nmap-bd.png` | Desde tu PC: solo 22/80/443 en `web-05`; 3306 cerrado. Además, `bd-05` sin IP pública | `nmap -Pn -p 22,80,443,3306 18.214.84.255` y consola EC2 |
| `P03-conexion-bd.png` | Conexión exitosa desde `web-05` a `bd-05` | `mysql -h 10.0.6.122 -u tienda05 -p -e "SELECT COUNT(*) FROM ti3062_05.pedidos;"` |
| `P04-sin-salida.png` | `bd-05` sin salida a Internet | `ping -c 3 1.1.1.1` y `curl -m 5 -sS https://aws.amazon.com >/dev/null; echo "curl exit=$?"` |
| `P05-ssh-rechazo.png` | SSH con contraseña o como root rechazado | `ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no root@18.214.84.255` |
| `P06-mfa-rechazo.png` | SSH administrativo sin TOTP rechazado | `ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@18.214.84.255` y dejar vacío/incorrecto el código |
| `P07-sudo-auditd.png` | Comando no autorizado denegado y registrado | Como `udev05`: `sudo cat /etc/shadow`; luego `sudo ausearch -k sudo_uso -ts recent \| tail` |
| `P08-luks.png` | LUKS cerrado: montaje falla y no se leen datos | `sudo umount /respaldos`, `sudo cryptsetup close respaldos05`, `sudo mount /dev/nvme1n1 /mnt` (debe fallar) |
| `P09-ufw.png` | UFW de ambas instancias | `sudo ufw status verbose` en `web-05` y `bd-05` |
| `P10-restauracion.png` | Restauración con conteos iguales | Ver §10 de la guía |
| `P11-json-pdf.png` | Cambio en el sistema, exportación/importación JSON y PDF regenerado con el cambio | Navegador en el sistema de gestión |
| `P12-grants.png` | `SHOW GRANTS` solo DML, sin `ALL` y sin `%` | En `bd-05`: `SHOW GRANTS FOR 'tienda05'@'10.0.5.181';` |
| `P13-totp-ok.png` | Login exitoso con TOTP y prompt `uadmin05@web-05` | `ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@18.214.84.255` |

## Cómo subirlas a GitHub

### Opción A · Desde la web de GitHub

1. Abrir <https://github.com/pulento-pepe/eva-4-seguridad>.
2. Entrar a la carpeta `evidencias/`.
3. Pulsar **Add file → Upload files**.
4. Arrastrar las imágenes.
5. Escribir un mensaje como `docs(evidencias): capturas E-01 a E-14 y P1-P13`.
6. Pulsar **Commit changes**.

### Opción B · Desde PowerShell (recomendada)

```powershell
cd D:\TI3062-05
git status
git add evidencias
git commit -m "docs(evidencias): capturas E-01 a E-14 y P1-P13"
git push
```

Verificar que quedaron versionadas:

```powershell
git ls-files evidencias
```

## Después de subirlas

Las referencias del sistema todavía apuntan a `capturas/...` y a nombres como `captura-p1-acceso-web.png`. Cuando las imágenes estén en `evidencias/`, hay que actualizar `data/proyecto-05.json`, reconstruir `index.html`, regenerar el PDF y volver a publicar en Cloudflare. Ese paso se puede hacer después de subir las capturas.

## Orden recomendado para no perder tiempo

1. Capturar primero **P1, P2, P4, P5, P6, P8, P12 y P13**, que son las que dependen de AWS encendido.
2. Capturar **E-01 a E-04 y E-14** en la consola AWS.
3. Capturar **E-05 a E-12 y P3, P7, P9, P10** dentro de las instancias.
4. Capturar **P11** en el sistema de gestión.
5. Subir todo y avisar para actualizar las referencias y regenerar el PDF.
