#!/usr/bin/env bash
# ============================================================
#  TI3062-05 - Reconstruccion reproducible (web-05 / bd-05)
#
#  Reaplica el endurecimiento y el despliegue acordados, para
#  no depender de la instancia anterior (AWS Academy borra las
#  instancias al terminar la sesion de laboratorio).
#
#  Uso, dentro de la instancia y con el repositorio copiado:
#
#    # web-05  (SSH_ADMIN_CIDR es obligatorio: evita perder SSH al activar UFW)
#    sudo SSH_ADMIN_CIDR="201.246.46.131/32" \
#         DB_PASS="<clave-tienda05>" bash despliegue/reconstruir-05.sh web
#
#    # bd-05   (requiere salida temporal a Internet para instalar paquetes)
#    sudo DB_PASS="<clave-tienda05>" bash despliegue/reconstruir-05.sh bd
#
#  El segundo factor NO se automatiza: es interactivo y su semilla no
#  debe quedar escrita en ningun archivo versionado. Cuando el script
#  avise "TOTP pendiente", ejecute como uadmin05:
#
#    google-authenticator
#
#  y vuelva a correr el script para activar el bloque Match de admin05.
# ============================================================
set -euo pipefail

ROLE="${1:-}"
REPO_DIR="${REPO_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
WEB_IP="${WEB_IP:-10.0.5.181}"
BD_IP="${BD_IP:-10.0.6.122}"
DB_NAME="${DB_NAME:-ti3062_05}"
DB_USER="${DB_USER:-tienda05}"
DB_PASS="${DB_PASS:-}"
SSH_ADMIN_CIDR="${SSH_ADMIN_CIDR:-}"

# Se deja "ubuntu" mientras se valida el acceso con los tres usuarios.
# Para cerrar identidades (guia 11.5): ALLOW_GROUPS="admin05 dev05 audit05"
ALLOW_GROUPS="${ALLOW_GROUPS:-admin05 dev05 audit05 ubuntu}"

log() { printf '\n=== %s ===\n' "$*"; }
need_root() { [[ $EUID -eq 0 ]] || { echo "Ejecute con sudo." >&2; exit 1; }; }
need_var() { [[ -n "${!1}" ]] || { echo "Falta la variable $1." >&2; exit 2; }; }

write_file() { # write_file RUTA MODO OWNER  (contenido por stdin)
  local path="$1" mode="$2" owner="$3"
  install -d -m 755 "$(dirname "$path")"
  cat > "$path"
  chown "$owner" "$path"
  chmod "$mode" "$path"
}

# ------------------------------------------------------------
base() {
  log "Paquetes base"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y vim curl gnupg ufw auditd audispd-plugins \
                     libpam-google-authenticator chrony
  timedatectl set-timezone America/Santiago
}

# ------------------------------------------------------------
identidades() {
  log "Grupos, usuarios y directorios"
  groupadd -f admin05
  groupadd -f dev05
  groupadd -f audit05

  local par user grp
  for par in uadmin05:admin05 udev05:dev05 uaudit05:audit05; do
    user="${par%%:*}"
    grp="${par##*:}"
    if ! id -u "$user" >/dev/null 2>&1; then
      useradd -m -s /bin/bash -G "$grp" "$user"
    fi
    passwd -l "$user" >/dev/null 2>&1 || true
  done

  install -d -m 750 -o root -g admin05 /srv/admin05
  install -d -m 750 -o root -g dev05   /srv/dev05
  install -d -m 750 -o root -g audit05 /srv/audit05
  chmod g+s /srv/admin05 /srv/dev05 /srv/audit05
  ls -ld /srv/admin05 /srv/dev05 /srv/audit05
}

# ------------------------------------------------------------
sudoers() {
  log "Sudoers por area"
  write_file /etc/sudoers.d/10-admin05 440 root:root <<'EOF'
%admin05 ALL=(ALL:ALL) NOPASSWD: ALL
EOF

  write_file /etc/sudoers.d/20-dev05 440 root:root <<'EOF'
%dev05 ALL=(root) NOPASSWD: /bin/systemctl restart apache2, /bin/systemctl status apache2, /bin/systemctl restart mariadb, /bin/systemctl status mariadb
EOF

  write_file /etc/sudoers.d/30-audit05 440 root:root <<'EOF'
%audit05 ALL=(root) NOPASSWD: /usr/sbin/ausearch *, /usr/sbin/aureport *, /usr/bin/journalctl -u ssh, /usr/bin/journalctl -u sshd, /bin/cat /var/log/auth.log
EOF

  visudo -c
  sudo -l -U uadmin05 | tail -n 3 || true
}

# ------------------------------------------------------------
sshd_hardening() {
  log "SSH endurecido"
  write_file /etc/ssh/sshd_config.d/99-hardening05.conf 644 root:root <<EOF
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication yes
PubkeyAuthentication yes
MaxAuthTries 3
MaxSessions 3
ClientAliveInterval 300
ClientAliveCountMax 2
LoginGraceTime 30
X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding local
PermitEmptyPasswords no
AllowGroups $ALLOW_GROUPS
EOF
  sshd -t
  systemctl reload ssh
  sshd -T | grep -Ei 'permitrootlogin|passwordauthentication|maxauthtries|maxsessions|clientalive|allowgroups'
}

# ------------------------------------------------------------
mfa() {
  if [[ ! -s /home/uadmin05/.google_authenticator ]]; then
    log "TOTP pendiente: ejecute 'google-authenticator' como uadmin05 y repita el script"
    return 0
  fi
  log "PAM + TOTP obligatorio para admin05"
  sed -i -E 's|^([[:space:]]*)@include common-auth|\1#@include common-auth|' /etc/pam.d/sshd
  grep -q pam_google_authenticator /etc/pam.d/sshd \
    || echo 'auth required pam_google_authenticator.so' >> /etc/pam.d/sshd
  grep -q '^Match Group admin05' /etc/ssh/sshd_config \
    || printf '\nMatch Group admin05\n    AuthenticationMethods publickey,keyboard-interactive:pam\n' >> /etc/ssh/sshd_config
  sshd -t
  systemctl reload ssh
  sshd -T -C user=uadmin05,host=localhost,addr=127.0.0.1 | grep -i authenticationmethods
}

# ------------------------------------------------------------
firewall() {
  log "UFW"
  ufw --force reset >/dev/null
  ufw default deny incoming
  ufw default allow outgoing
  if [[ "$ROLE" == web ]]; then
    need_var SSH_ADMIN_CIDR
    ufw allow from "$SSH_ADMIN_CIDR" to any port 22 proto tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
  else
    ufw allow from "$WEB_IP" to any port 22 proto tcp
    ufw allow from "$WEB_IP" to any port 3306 proto tcp
  fi
  ufw --force enable
  ufw status verbose
}

# ------------------------------------------------------------
auditoria() {
  log "auditd"
  write_file /etc/audit/rules.d/ti3062-05.rules 640 root:root <<'EOF'
-w /etc/passwd -p wa -k identidad
-w /etc/group -p wa -k identidad
-w /etc/sudoers -p wa -k sudoers
-w /etc/sudoers.d/ -p wa -k sudoers
-w /etc/ssh/sshd_config -p wa -k sshd
-w /etc/ssh/sshd_config.d/ -p wa -k sshd
-w /etc/pam.d/sshd -p wa -k mfa
-a always,exit -F arch=b64 -S execve -F euid=0 -F auid>=1000 -F auid!=4294967295 -k sudo_uso
-w /var/log/auth.log -p wa -k accesos
EOF
  systemctl enable --now auditd
  augenrules --load >/dev/null
  auditctl -l
}

# ------------------------------------------------------------
web_stack() {
  log "Apache, PHP y Tienda Aurora"
  export DEBIAN_FRONTEND=noninteractive
  apt-get install -y apache2 php libapache2-mod-php mariadb-client

  install -d -m 750 /var/www/tienda
  install -m 644 "$REPO_DIR/tienda/index.html" "$REPO_DIR/tienda/api.php" /var/www/tienda/
  chown -R root:www-data /var/www/tienda
  chmod -R g+rX /var/www/tienda

  need_var DB_PASS
  local php_pass="${DB_PASS//\\/\\\\}"
  php_pass="${php_pass//\'/\\\'}"

  install -d -m 750 -o root -g www-data /etc/tienda
  write_file /etc/tienda/config.php 640 root:www-data <<EOF
<?php
return [
    'host' => '$BD_IP',
    'port' => 3306,
    'name' => '$DB_NAME',
    'user' => '$DB_USER',
    'pass' => '$php_pass',
];
EOF

  systemctl restart apache2
  sleep 2
  curl -s "http://127.0.0.1/api.php?action=health" || true
  echo
}

# ------------------------------------------------------------
bd_stack() {
  log "MariaDB"
  export DEBIAN_FRONTEND=noninteractive
  apt-get install -y mariadb-server mariadb-client

  local conf=/etc/mysql/mariadb.conf.d/50-server.cnf
  [[ -f $conf ]] && sed -i -E "s|^[#[:space:]]*bind-address[[:space:]]*=.*|bind-address = $BD_IP|" "$conf"
  systemctl restart mariadb

  mariadb < "$REPO_DIR/tienda/schema.sql"

  need_var DB_PASS
  local sql_pass="${DB_PASS//\\/\\\\}"
  sql_pass="${sql_pass//\'/\\\'}"
  mariadb <<SQL
CREATE USER IF NOT EXISTS '$DB_USER'@'$WEB_IP' IDENTIFIED BY '$sql_pass';
ALTER USER '$DB_USER'@'$WEB_IP' IDENTIFIED BY '$sql_pass';
GRANT SELECT, INSERT, UPDATE, DELETE ON \`$DB_NAME\`.* TO '$DB_USER'@'$WEB_IP';
FLUSH PRIVILEGES;
SQL

  mariadb -e "SHOW GRANTS FOR '$DB_USER'@'$WEB_IP';"
  ss -lntp | grep 3306 || true
}

# ------------------------------------------------------------
need_root
case "$ROLE" in
  web|bd) ;;
  *) echo "Uso: sudo bash $0 web|bd" >&2; exit 2 ;;
esac

log "Rol: $ROLE  |  repo: $REPO_DIR"

base
identidades
sudoers
sshd_hardening
mfa
firewall
auditoria
if [[ "$ROLE" == web ]]; then web_stack; else bd_stack; fi

log "Terminado"
cat <<'FIN'
Verificaciones sugeridas:
  sudo sshd -T | egrep 'permitrootlogin|passwordauthentication|maxauthtries|maxsessions|allowgroups'
  sudo ufw status verbose
  sudo auditctl -l
  getent group admin05 dev05 audit05
  ls -ld /srv/admin05 /srv/dev05 /srv/audit05
  sudo -l -U udev05
Si ya valido el acceso de los tres usuarios, cierre identidades con:
  ALLOW_GROUPS="admin05 dev05 audit05" sudo -E bash despliegue/reconstruir-05.sh <rol>
FIN
