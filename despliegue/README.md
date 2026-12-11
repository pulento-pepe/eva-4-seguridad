# Reconstrucción de TI3062-05

AWS Academy elimina las instancias al terminar la sesión de laboratorio, así que la
configuración interna (`/etc/ssh`, `/etc/pam.d`, `/etc/sudoers.d`, UFW, MariaDB) **no
sobrevive** al cierre. Lo que sí permanece es este repositorio.

`reconstruir-05.sh` codifica todo lo aplicado a mano, para volver a un estado equivalente
en pocos minutos la próxima vez.

## Uso

Copie el repositorio en la instancia (o clónelo) y ejecute desde la carpeta del proyecto:

```bash
# web-05: el CIDR de administración es obligatorio para no perder SSH al activar UFW
sudo SSH_ADMIN_CIDR="TU_IP/32" DB_PASS="<clave-de-tienda05>" \
     bash despliegue/reconstruir-05.sh web

# bd-05: necesita salida temporal a Internet mientras se instalan los paquetes
sudo DB_PASS="<clave-de-tienda05>" bash despliegue/reconstruir-05.sh bd
```

## Qué aplica

- Paquetes base, zona horaria `America/Santiago` y `chrony`.
- Grupos `admin05`, `dev05`, `audit05`; usuarios `uadmin05`, `udev05`, `uaudit05`.
- Directorios `/srv/*` con `750` y bit `g+s`.
- Sudoers por área con `NOPASSWD` (las cuentas no tienen contraseña) y sin comodines.
- `99-hardening05.conf`: sin root, sin password, `MaxAuthTries 3`, `AllowGroups`.
- UFW de mínimo privilegio (web: 22/80/443; bd: 22/3306 solo desde `10.0.5.181`).
- Reglas de `auditd` en `/etc/audit/rules.d/ti3062-05.rules`.
- `web`: Apache + PHP, tienda en `/var/www/tienda`, config fuera del webroot en `/etc/tienda/config.php`.
- `bd`: MariaDB escuchando en `10.0.6.122`, esquema importado y usuario `tienda05@10.0.5.181` con solo DML.

## Qué no automatiza

- **TOTP**: es interactivo y su semilla no puede quedar en el repositorio. Genérelo una vez
  como `uadmin05` con `google-authenticator` (etiqueta igual al hostname) y vuelva a ejecutar
  el script: activará el bloque `Match Group admin05` y PAM.
- **`ubuntu`**: se mantiene en `AllowGroups` por defecto. Cuando los tres usuarios estén
  validados, cierre identidades con `ALLOW_GROUPS="admin05 dev05 audit05"`.
- **LUKS, respaldos y snapshots**: dependen de volúmenes EBS nuevos, se hacen aparte (guía §9–§10).

## Secretos

La clave de `tienda05` se pasa por variable de entorno y solo se escribe en
`/etc/tienda/config.php` (640 `root:www-data`). Nunca se versiona: `config.php`, `*.pem`,
`respaldos/` y `*.sql.gz` están en `.gitignore`.
