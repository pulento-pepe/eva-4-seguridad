# Guía AWS Academy · TI3062-05

**Proyecto:** Tienda Aurora · Evaluación 4
**Estudiante:** Pablo Carvajal · Número de lista **05**
**Región:** `us-east-1` (N. Virginia) · **Zona:** `us-east-1a`
**Repositorio:** <https://github.com/pulento-pepe/eva-4-seguridad>
**Sistema de gestión:** <https://ti3062-05-app.pages.dev>

Esta guía se ejecuta **desde cero** en AWS Academy Learner Lab. Cada bloque indica qué comando usar, qué debe verse y qué captura tomar. Las capturas son evidencia obligatoria: si un control no está evidenciado, se considera no realizado.

---

## 0. Convenciones y corrección de direccionamiento

| Elemento | Valor |
|---|---|
| VPC | `VPC-05` · `10.0.0.0/16` |
| Subred pública | `subred-publica-05` · `10.0.5.0/24` |
| Subred privada | `subred-privada-05` · `10.0.6.0/24` |
| Internet Gateway | `igw-05` |
| Instancia web | `web-05` · `10.0.5.181` |
| Instancia BD | `bd-05` · `10.0.6.122` |
| Security Groups | `sg-web-05`, `sg-bd-05` |
| Base de datos | `ti3062_05` · usuario `tienda05@10.0.5.181` |

> **Corrección de direccionamiento.** La pauta escribe `10.NN.0.0/16` y `10.NN.1.0/24`. Con `NN = 05` eso daría `10.5.0.0/16` y `10.5.1.0/24`, dejando el tercer octeto sin uso. Para que el número de lista identifique realmente la subred se usa el tercer octeto: VPC `10.0.0.0/16`, pública `10.0.5.0/24` y privada `10.0.6.0/24`. El identificador `05` se conserva en todos los nombres (`VPC-05`, `web-05`, `bd-05`, `sg-web-05`, `sg-bd-05`).

### Mapa de evidencias

| Evidencia | Qué debe mostrar | Sección |
|---|---|---|
| E-01 | VPC-05 y las dos subredes | §3 |
| E-02 | Tabla de rutas privada sin `0.0.0.0/0` | §3.4 |
| E-03 | Reglas exactas de `sg-web-05` y `sg-bd-05` | §4 |
| E-04 | Instancias `web-05` y `bd-05` encendidas | §5 |
| E-05 | Tienda Aurora insertando y listando desde MariaDB | §8 |
| E-06 | Grupos y usuarios funcionales | §6.2 |
| E-07 | `sshd -T` con SSH endurecido | §6.3 |
| E-08 | TOTP configurado (sin mostrar semilla ni códigos) | §6.4 |
| E-09 | `ufw status verbose` en ambas instancias | §6.6 |
| E-10 | `auditctl -l` y evento de sudo denegado | §6.7 |
| E-11 | `luksDump`, montaje y respaldo diario | §9 |
| E-12 | Restauración verificada | §10 |
| E-13 | Pruebas P1–P8 ejecutadas | §11 |
| E-14 | Snapshots de ambos volúmenes | §12 |
| E-15 | PDF generado por el sistema | §13 |

> **Regla de oro para capturas:** el prompt debe mostrar `usuario@web-05` o `usuario@bd-05`. Nunca capture llaves privadas, contraseñas, semillas TOTP, códigos QR, códigos de emergencia ni la IP pública completa. Si aparece una IP, tápela parcialmente.

---

## 1. Preparar la sesión de AWS Academy

1. Entre a AWS Academy → curso TI3062 → **Learner Lab** → **Start Lab**. Espere a que el círculo esté **verde**.
2. Abra **AWS Details**:
   - **AWS CLI:** confirme que las credenciales están activas.
   - **SSH key:** descargue `labsuser.pem` (llave de arranque `vockey`).
3. Abra la consola AWS y verifique arriba a la derecha: **N. Virginia (`us-east-1`)**.
4. En su PC, restrinja el permiso de la llave (Windows):

```powershell
icacls .\labsuser.pem /inheritance:r
icacls .\labsuser.pem /grant:r "$($env:USERNAME):(R)"
```

5. Compruebe su IP pública de administración (de aquí sale el `/32` para SSH):

```powershell
(Invoke-RestMethod https://checkip.amazonaws.com).Trim()
```

Anote el resultado como `IP_ESTUDIANTE`. Ejemplo: `190.160.10.25` → regla `190.160.10.25/32`.

> El Learner Lab se detiene al terminar la sesión. Antes de la defensa: **Start Lab**, verificar que `web-05` y `bd-05` estén `running` y que la Elastic IP siga asociada.

---

## 2. Crear llaves ED25519 por usuario

La pauta exige llave ED25519 por usuario. Genere una por cada rol en su PC (no en la instancia):

```bash
ssh-keygen -t ed25519 -a 100 -C "uadmin05@ti3062-05" -f ~/.ssh/ti3062_05_uadmin05
ssh-keygen -t ed25519 -a 100 -C "udev05@ti3062-05"   -f ~/.ssh/ti3062_05_udev05
ssh-keygen -t ed25519 -a 100 -C "uaudit05@ti3062-05" -f ~/.ssh/ti3062_05_uaudit05
```

En Windows con PowerShell:

```powershell
ssh-keygen -t ed25519 -a 100 -C "uadmin05@ti3062-05" -f $HOME\.ssh\ti3062_05_uadmin05
ssh-keygen -t ed25519 -a 100 -C "udev05@ti3062-05"   -f $HOME\.ssh\ti3062_05_udev05
ssh-keygen -t ed25519 -a 100 -C "uaudit05@ti3062-05" -f $HOME\.ssh\ti3062_05_uaudit05
```

Use passphrase. Nunca copie las llaves privadas al repositorio ni a las instancias.

---

## 3. Crear la red VPC-05

### 3.1 VPC

Consola: **VPC → Your VPCs → Create VPC**

- Name tag: `VPC-05`
- IPv4 CIDR: `10.0.0.0/16`
- IPv6: sin IPv6
- Tenancy: Default

📸 **Captura E-01a:** VPC-05 con CIDR `10.0.0.0/16`, estado Available.

### 3.2 Subredes

**VPC → Subnets → Create subnet**

| Nombre | AZ | CIDR | IP pública automática |
|---|---|---|---|
| `subred-publica-05` | `us-east-1a` | `10.0.5.0/24` | Habilitada |
| `subred-privada-05` | `us-east-1a` | `10.0.6.0/24` | **Deshabilitada** |

En la subred privada: **Actions → Edit subnet settings → Enable auto-assign public IPv4 address: desmarcado**.

📸 **Captura E-01b:** ambas subredes, misma AZ, CIDR correctos y la privada sin IP pública automática.

### 3.3 Internet Gateway

**VPC → Internet gateways → Create internet gateway**

- Name: `igw-05`
- Luego: **Actions → Attach to VPC → VPC-05**

### 3.4 Tablas de rutas

**VPC → Route tables → Create route table**

1. `rt-publica-05` → VPC-05 → crear → pestaña **Subnet associations** → asociar `subred-publica-05`.
2. `rt-privada-05` → VPC-05 → crear → asociar `subred-privada-05`.

Rutas:

| Tabla | Destino | Target |
|---|---|---|
| `rt-publica-05` | `0.0.0.0/0` | `igw-05` |
| `rt-privada-05` | `10.0.0.0/16` | `local` (automática) |

La tabla privada **no** debe tener `0.0.0.0/0` en el estado final.

📸 **Captura E-02:** `rt-privada-05` solo con la ruta `local`. Esta captura es la prueba visual del aislamiento.

---

## 4. Security Groups exactos

**EC2 → Security Groups → Create security group**

### 4.1 `sg-web-05`

Descripción: `Capa web Tienda Aurora - TI3062-05`.

**Entrada:**

| Tipo | Puerto | Origen | Propósito |
|---|---|---|---|
| HTTP | 80 | `0.0.0.0/0` | Aplicación pública |
| HTTPS | 443 | `0.0.0.0/0` | Reservado para TLS |
| SSH | 22 | `IP_ESTUDIANTE/32` | Administración |

**Salida:** dejar la salida predeterminada (todo) para que la instancia pueda instalar paquetes y responder.

### 4.2 `sg-bd-05`

Descripción: `Capa de datos MariaDB - TI3062-05`.

**Entrada:**

| Tipo | Puerto | Origen | Propósito |
|---|---|---|---|
| MySQL/Aurora | 3306 | `sg-web-05` | Solo la capa web |
| SSH | 22 | `sg-web-05` | Bastión, sin exposición pública |

**Salida:** eliminar la regla `0.0.0.0/0` y dejar únicamente tráfico interno si la consola lo permite; si no, dejar la salida predeterminada y demostrar el aislamiento con la tabla de rutas y la prueba P4. **Lo que nunca se acepta es entrada 3306 o 22 desde `0.0.0.0/0`.**

> El origen del puerto 3306 debe ser **el Security Group** `sg-web-05`, no un CIDR. En la consola, en «Source», seleccione «Security Group» y escriba `sg-web-05`.

📸 **Captura E-03a:** reglas de entrada de `sg-web-05`.
📸 **Captura E-03b:** reglas de entrada de `sg-bd-05` con origen `sg-web-05` (no un rango IP).

---

## 5. Crear las instancias EC2

**EC2 → Instances → Launch instance** (dos veces).

| Parámetro | `web-05` | `bd-05` |
|---|---|---|
| AMI | Ubuntu Server 22.04 LTS (64-bit x86) | Ubuntu Server 22.04 LTS |
| Tipo | `t3.micro` | `t3.micro` |
| Key pair | `vockey` (arranque) | `vockey` |
| VPC | `VPC-05` | `VPC-05` |
| Subred | `subred-publica-05` | `subred-privada-05` |
| IP pública | Habilitada | **Ninguna** |
| Security Group | `sg-web-05` | `sg-bd-05` |
| Almacenamiento | 10 GiB gp3 | 10 GiB gp3 |
| Nombre | `web-05` | `bd-05` |

### 5.1 Elastic IP para web-05

**EC2 → Elastic IPs → Allocate Elastic IP address → Associate** con `web-05`.

Anote `EIP_WEB`. La IP pública cambia si no usa Elastic IP y la instancia se detiene; la defensa exige infraestructura accesible.

### 5.2 Hostnames

Conéctese a `web-05`:

```bash
ssh -i labsuser.pem ubuntu@EIP_WEB
sudo hostnamectl set-hostname web-05
exec bash
```

A `bd-05` se entra por el bastión (aún sin usuarios creados, use `ubuntu`):

```bash
ssh -i labsuser.pem -J ubuntu@EIP_WEB ubuntu@10.0.6.122
sudo hostnamectl set-hostname bd-05
exec bash
```

> En Windows, `-J` funciona con OpenSSH reciente. Si falla, use `ssh -i labsuser.pem ubuntu@EIP_WEB` y desde ahí `ssh ubuntu@10.0.6.122` con la llave copiada. También puede usar `ProxyJump` en `~/.ssh/config`.

📸 **Captura E-04:** consola EC2 con ambas instancias `running`, `web-05` con IP pública y `bd-05` con IP privada `10.0.6.122` y **sin** IP pública.

---

## 6. Endurecimiento del sistema operativo (ambas instancias)

Ejecute esta sección en `web-05` y en `bd-05`. Todo comando debe verse con el prompt `@web-05` o `@bd-05`.

### 6.1 Actualizar y herramientas base

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install vim curl gnupg ufw auditd audispd-plugins libpam-google-authenticator chrony
sudo timedatectl set-timezone America/Santiago
```

### 6.2 Grupos, usuarios y directorios

Tres grupos funcionales y **un usuario nominal por grupo** (máximo 3 usuarios humanos por instancia):

> La AMI trae el usuario `ubuntu`, que se usa para el despliegue. Para cumplir el máximo de 3, se retira al final (§11.5), cuando los tres usuarios funcionales ya estén verificados.

```bash
sudo groupadd -f admin05
sudo groupadd -f dev05
sudo groupadd -f audit05

sudo useradd -m -s /bin/bash -G admin05 uadmin05
sudo useradd -m -s /bin/bash -G dev05   udev05
sudo useradd -m -s /bin/bash -G audit05 uaudit05

# Sin contraseña: el acceso es solo con llave ED25519 (+ TOTP para admin)
sudo passwd -l uadmin05
sudo passwd -l udev05
sudo passwd -l uaudit05
```

Directorios por área:

```bash
sudo install -d -m 750 -o root -g admin05 /srv/admin05
sudo install -d -m 750 -o root -g dev05   /srv/dev05
sudo install -d -m 750 -o root -g audit05 /srv/audit05
sudo chmod g+s /srv/admin05 /srv/dev05 /srv/audit05
```

Llaves públicas (desde su PC, pegue la pública correspondiente):

```bash
# En su PC: obtenga cada pública
cat ~/.ssh/ti3062_05_uadmin05.pub
```

En cada instancia:

```bash
for U in uadmin05:admin05 udev05:dev05 uaudit05:audit05; do
  USERNAME="${U%%:*}"
  GROUP="${U##*:}"
  sudo install -d -m 700 -o "$USERNAME" -g "$GROUP" "/home/$USERNAME/.ssh"
  sudo install -m 600 -o "$USERNAME" -g "$GROUP" /dev/null "/home/$USERNAME/.ssh/authorized_keys"
done
```

Pegue cada clave pública en el `authorized_keys` de su usuario con `sudo -u usuario tee` o `sudo nano`. Verifique permisos:

```bash
sudo ls -l /home/uadmin05/.ssh /home/udev05/.ssh /home/uaudit05/.ssh
getent group admin05 dev05 audit05
```

📸 **Captura E-06:** `getent group` con los tres grupos y `ls -ld /srv/*` con permisos 750.

### 6.3 SSH endurecido

```bash
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak

sudo tee /etc/ssh/sshd_config.d/99-hardening05.conf >/dev/null <<'EOF'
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
AllowGroups admin05 dev05 audit05
EOF

sudo sshd -t
sudo systemctl reload ssh
sudo sshd -T | egrep 'permitrootlogin|passwordauthentication|maxauthtries|maxsessions|clientalive|allowgroups'
```

Pruebe en **una sesión nueva** que `uadmin05` entra con su llave antes de cerrar la sesión actual. Si algo falla, la sesión vieja sigue abierta para corregir.

📸 **Captura E-07:** salida de `sshd -T` con `permitrootlogin no`, `passwordauthentication no`, `maxauthtries 3`, `maxsessions 3`, `clientaliveinterval 300` y `allowgroups admin05 dev05 audit05`.

### 6.4 MFA TOTP para el grupo administrador

El TOTP se aplica al grupo `admin05`, que existe en **ambas** instancias. Ejecute este bloque primero en `web-05` y, cuando el acceso con TOTP ya funcione, repítalo en `bd-05`. Cada instancia genera su propia semilla: en la app registre dos entradas distinguibles (`web-05` y `bd-05`). En cada host, solo el administrador configura TOTP:

```bash
sudo -u uadmin05 google-authenticator
```

Respuestas: `y` (time-based), `y` (update file), `y` (disallow reuse), `y` (rate limit), `y` (window 3). **No capture el QR ni los códigos de emergencia.** Guárdelos fuera de la instancia.

Ajuste PAM y SSH:

```bash
# Deshabilitar el prompt de contraseña de PAM en keyboard-interactive
sudo sed -i 's/^@include common-auth/#@include common-auth/' /etc/pam.d/sshd

# Exigir TOTP cuando se use keyboard-interactive
grep -q pam_google_authenticator /etc/pam.d/sshd || \
  echo 'auth required pam_google_authenticator.so' | sudo tee -a /etc/pam.d/sshd

# Solo admin05 combina llave + TOTP.
# El bloque Match debe ir al final del archivo principal, no dentro de
# sshd_config.d (los archivos incluidos se leen al inicio y el Match
# afectaría a las directivas globales posteriores).
sudo tee -a /etc/ssh/sshd_config >/dev/null <<'EOF'

Match Group admin05
    AuthenticationMethods publickey,keyboard-interactive:pam
EOF

sudo sshd -t
sudo systemctl restart ssh
sudo sshd -T -C user=uadmin05,host=localhost,addr=127.0.0.1 | grep -i authenticationmethods
```

Debe mostrarse `authenticationmethods publickey,keyboard-interactive:pam`.

Pruebas en **web-05**:

```bash
# Debe solicitar "Verification code" y rechazar si no se ingresa
ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@EIP_WEB

# Debe entrar con llave + código vigente
ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@EIP_WEB
```

En **bd-05** el acceso encadena dos factores por host: primero `uadmin05` + TOTP en `web-05` (bastión) y luego `uadmin05` + TOTP de `bd-05`:

```bash
ssh -i ~/.ssh/ti3062_05_uadmin05 -J uadmin05@EIP_WEB uadmin05@10.0.6.122
```

Si el doble TOTP complica la defensa, mantenga una sesión de `uadmin05` en `web-05` y desde ahí ejecute `ssh uadmin05@10.0.6.122`; el segundo salto pedirá el TOTP de `bd-05`.

📸 **Captura E-08:** `/etc/pam.d/sshd` y el bloque `Match Group admin05` (sin semilla, sin códigos), con el hostname visible.
📸 **P6:** intento sin TOTP rechazado.
📸 **P13:** acceso exitoso con TOTP (prompt `uadmin05@web-05`, sin mostrar el código).

> **Riesgo de bloqueo:** mantenga una sesión SSH abierta mientras prueba. Si se bloquea, use la consola de EC2 (EC2 Instance Connect o el usuario `ubuntu` con `vockey`) para revertir el bloque `Match` de `/etc/ssh/sshd_config` y el archivo `99-hardening05.conf`. Aplique el cambio en `bd-05` solo después de validar `web-05`, y deje abierta una sesión hacia `bd-05` mientras prueba.

### 6.5 Sudoers por área

```bash
sudo tee /etc/sudoers.d/10-admin05 >/dev/null <<'EOF'
%admin05 ALL=(ALL:ALL) NOPASSWD: ALL
EOF

sudo tee /etc/sudoers.d/20-dev05 >/dev/null <<'EOF'
%dev05 ALL=(root) NOPASSWD: /bin/systemctl restart apache2, /bin/systemctl status apache2, /bin/systemctl restart mariadb, /bin/systemctl status mariadb
EOF

sudo tee /etc/sudoers.d/30-audit05 >/dev/null <<'EOF'
%audit05 ALL=(root) NOPASSWD: /usr/sbin/ausearch *, /usr/sbin/aureport *, /usr/bin/journalctl -u ssh, /usr/bin/journalctl -u sshd, /bin/cat /var/log/auth.log
EOF

sudo chmod 440 /etc/sudoers.d/10-admin05 /etc/sudoers.d/20-dev05 /etc/sudoers.d/30-audit05
sudo visudo -c
```

> **Por qué `NOPASSWD`:** las cuentas se crean sin contraseña (`passwd -l`), así que `sudo` no tendría con qué autenticarlas y quedarían bloqueadas. El control de identidad queda en la llave ED25519 y, para `admin05`, en el TOTP. Si se usara `ALL` sin `NOPASSWD`, `sudo` pediría una contraseña de sistema que no existe.

> **Sin comodines en los argumentos:** `sudo` no acepta `*` dentro de los argumentos de un comando (`wildcards are not allowed in command arguments`) y lo reporta como advertencia en cada ejecución. Por eso las reglas enumeran comandos completos, sin rutas con `*`. Si un área necesita desplegar archivos, se crea un *wrapper* en `/usr/local/sbin` propiedad de root y se autoriza solo ese script, nunca `tee`/`cp` con comodín.

Ningún grupo no administrador recibe `ALL`. Los comandos son específicos.

📸 **Captura:** `visudo -c` con «parsed OK» y `sudo -l -U udev05`.

### 6.6 Firewall de host (UFW)

**web-05:**

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from IP_ESTUDIANTE to any port 22 proto tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
sudo ufw status verbose
```

Reemplace `IP_ESTUDIANTE` por su IP real (sin `/32` en UFW).

**bd-05:**

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 10.0.5.181 to any port 3306 proto tcp
sudo ufw allow from 10.0.5.181 to any port 22 proto tcp
sudo ufw --force enable
sudo ufw status verbose
```

La política de salida en `bd-05` puede quedar en `allow outgoing`: el aislamiento a Internet se garantiza por la tabla de rutas (P4). Si desea reforzarlo, cambie a `deny outgoing` después de instalar todo y verifique que MariaDB sigue respondiendo a `web-05` (las respuestas de conexiones establecidas están permitidas por conntrack).

📸 **Captura E-09a:** `ufw status verbose` en `web-05`.
📸 **Captura E-09b:** `ufw status verbose` en `bd-05`.

### 6.7 Auditoría con auditd

```bash
sudo tee /etc/audit/rules.d/ti3062-05.rules >/dev/null <<'EOF'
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

sudo augenrules --load
sudo systemctl enable --now auditd
sudo auditctl -l
```

Debe ver al menos 8 reglas activas.

📸 **Captura E-10a:** `auditctl -l` con las reglas.

Prueba de denegación (como `udev05`):

```bash
sudo -u udev05 sudo cat /etc/shadow
# Resultado esperado: "Sorry, user udev05 is not allowed to execute '/usr/bin/cat /etc/shadow' as root"

# Como admin o audit05:
sudo ausearch -k sudo_uso -ts recent | tail -n 20
```

📸 **Captura E-10b:** denegación de sudo y evento en `ausearch` (P7).

---

## 7. Preparar bd-05 sin salida a Internet (salida temporal)

La subred privada no tiene ruta a Internet. Para instalar MariaDB se permite una **salida temporal**; el estado final debe quedar aislado. Use una de estas dos opciones y **revierta siempre**.

### Opción A · NAT temporal a través de web-05 (recomendada)

**En web-05:**

```bash
sudo sysctl -w net.ipv4.ip_forward=1
sudo iptables -t nat -A POSTROUTING -s 10.0.6.0/24 -o ens5 -j MASQUERADE
sudo iptables -A FORWARD -s 10.0.6.0/24 -j ACCEPT
sudo iptables -A FORWARD -d 10.0.6.0/24 -j ACCEPT
ip -br a   # confirme el nombre de la interfaz, normalmente ens5
```

Consola AWS:
1. **EC2 → Instances → web-05 → Actions → Networking → Change source/dest. check → Disabled.**
2. **VPC → Route tables → rt-privada-05 → Edit routes → Add route:** `0.0.0.0/0` → **Network Interface** → seleccione la ENI de `web-05`.
3. **EC2 → Security Groups → sg-web-05 → Edit inbound rules:** agregue temporalmente `All traffic` desde `10.0.6.0/24`. Anótelo como temporal.

**En bd-05:**

```bash
ping -c 2 1.1.1.1
sudo apt update
sudo apt -y install mariadb-server mariadb-client
```

### Opción B · Ruta transitoria + Elastic IP

Si la opción A falla: asocie una Elastic IP temporal a `bd-05`, agregue `0.0.0.0/0 → igw-05` en `rt-privada-05`, instale, y luego **desasocie la EIP y elimine la ruta**.

### Reversión obligatoria (después de instalar)

1. **VPC → rt-privada-05 → Edit routes → eliminar `0.0.0.0/0`.** Debe quedar solo `local`.
2. **EC2 → web-05 → Actions → Networking → Change source/dest. check → Enabled.**
3. **sg-web-05:** eliminar la regla temporal `All traffic` desde `10.0.6.0/24`.
4. **En web-05:**

```bash
sudo iptables -t nat -D POSTROUTING -s 10.0.6.0/24 -o ens5 -j MASQUERADE
sudo iptables -D FORWARD -s 10.0.6.0/24 -j ACCEPT
sudo iptables -D FORWARD -d 10.0.6.0/24 -j ACCEPT
sudo sysctl -w net.ipv4.ip_forward=0
```

5. **En bd-05:** verifique que P4 falla (ver §11).

📸 **Captura E-02 (repetir al final):** `rt-privada-05` sin ruta a Internet y `sg-web-05` sin la regla temporal.

---

## 8. Configurar MariaDB y desplegar Tienda Aurora

### 8.1 MariaDB en bd-05

```bash
sudo sed -i "s/^bind-address.*/bind-address = 10.0.6.122/" /etc/mysql/mariadb.conf.d/50-server.cnf
grep -q '^skip-name-resolve' /etc/mysql/mariadb.conf.d/50-server.cnf || \
  echo 'skip-name-resolve' | sudo tee -a /etc/mysql/mariadb.conf.d/50-server.cnf

sudo systemctl enable --now mariadb
sudo systemctl restart mariadb
sudo ss -lntp | grep 3306
```

Debe escuchar en `10.0.6.122:3306`, no en `0.0.0.0`.

Aseguramiento básico:

```bash
sudo mariadb -e "DELETE FROM mysql.user WHERE User=''; DROP DATABASE IF EXISTS test; FLUSH PRIVILEGES;"
sudo mariadb -e "SELECT User, Host FROM mysql.user;"
```

### 8.2 Importar el esquema

Desde su PC (el repositorio está en `D:\TI3062-05`):

```powershell
scp -i .\labsuser.pem -J ubuntu@EIP_WEB .\tienda\schema.sql ubuntu@10.0.6.122:/tmp/schema.sql
```

En bd-05:

```bash
sudo mariadb < /tmp/schema.sql
sudo mariadb -e "USE ti3062_05; SHOW TABLES; SELECT COUNT(*) AS pedidos FROM pedidos;"
```

Debe ver 5 tablas/vista y 5 pedidos iniciales.

### 8.3 Usuario exclusivo de la aplicación

Genere una contraseña robusta (no la escriba en el repositorio):

```bash
openssl rand -base64 24
```

En bd-05, como root de MariaDB:

```bash
sudo mariadb
```

```sql
CREATE USER 'tienda05'@'10.0.5.181' IDENTIFIED BY 'LA_CLAVE_GENERADA';
GRANT SELECT, INSERT, UPDATE, DELETE ON ti3062_05.* TO 'tienda05'@'10.0.5.181';
FLUSH PRIVILEGES;
SHOW GRANTS FOR 'tienda05'@'10.0.5.181';
```

Debe aparecer solo `USAGE` global y `SELECT, INSERT, UPDATE, DELETE` sobre `ti3062_05`; **sin `ALL` y sin host `%`**.

📸 **Captura E-13/P12:** `SHOW GRANTS` (tape la contraseña; los grants no la muestran).

### 8.4 Desplegar la aplicación en web-05

Desde su PC:

```powershell
scp -i .\labsuser.pem -r .\tienda ubuntu@EIP_WEB:/tmp/tienda
ssh -i .\labsuser.pem ubuntu@EIP_WEB
```

En web-05:

```bash
cd /tmp/tienda
chmod +x deploy.sh
sudo ./deploy.sh
```

Edite la configuración y coloque la clave real:

```bash
sudo nano /etc/tienda/config.php
sudo chmod 640 /etc/tienda/config.php
sudo chown root:www-data /etc/tienda/config.php
```

Verifique:

```bash
curl -s http://localhost/api.php?action=health
curl -s "http://localhost/api.php?action=pedidos&limit=3"
```

Debe responder JSON con `"ok":true` y pedidos reales.

📸 **Captura E-05a:** `curl` a `health` y `pedidos` con datos de MariaDB.
📸 **Captura E-05b:** navegador en `http://EIP_WEB/`, insignia «API · MariaDB conectada», pedido insertado y listado.

### 8.5 Comprobar la conexión desde web-05

```bash
sudo apt -y install mariadb-client
mysql -h 10.0.6.122 -u tienda05 -p -e "SELECT COUNT(*) AS pedidos FROM ti3062_05.pedidos;"
```

Esta es la prueba P3.

---

## 9. Cifrado LUKS y respaldos en bd-05

### 9.1 Crear y adjuntar el volumen

Consola: **EC2 → Volumes → Create volume**

- Tipo: `gp3`
- Tamaño: `10 GiB`
- AZ: **`us-east-1a`** (la misma de bd-05)
- Nombre: `vol-respaldos-05`

Luego **Actions → Attach volume** → instancia `bd-05` → dispositivo `/dev/sdf`.

En bd-05:

```bash
lsblk
# El volumen nuevo suele ser /dev/nvme1n1. NO formatee el disco raíz.
sudo cryptsetup luksFormat --type luks2 /dev/nvme1n1
sudo cryptsetup open /dev/nvme1n1 respaldos05
sudo mkfs.ext4 -L respaldos05 /dev/mapper/respaldos05
sudo mkdir -p /respaldos
sudo mount /dev/mapper/respaldos05 /respaldos
sudo chown root:root /respaldos
sudo chmod 700 /respaldos
findmnt /respaldos
sudo cryptsetup luksDump /dev/nvme1n1 | head -n 20
```

No agregue una entrada en `/etc/crypttab`: el volumen se abre manualmente. Eso permite demostrar P8 (volumen cerrado = datos ilegibles).

📸 **Captura E-11a:** `lsblk`, `findmnt /respaldos` y `luksDump` (sin mostrar la clave).

### 9.2 Script de respaldo diario

```bash
sudo tee /usr/local/sbin/backup-ti3062.sh >/dev/null <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

DEST=/respaldos/mariadb
FECHA=$(date +%F_%H%M)
ARCHIVO="$DEST/ti3062_05_$FECHA.sql.gz"

if ! mountpoint -q /respaldos; then
  logger -t backup-ti3062 "ERROR: /respaldos no esta montado; respaldo abortado"
  exit 1
fi

install -d -m 700 "$DEST"
mariadb-dump --single-transaction --routines --triggers --events ti3062_05 | gzip -9 > "$ARCHIVO"
sha256sum "$ARCHIVO" > "$ARCHIVO.sha256"
chmod 600 "$ARCHIVO" "$ARCHIVO.sha256"
find "$DEST" -type f -mtime +7 -delete

logger -t backup-ti3062 "Respaldo OK: $ARCHIVO ($(du -h "$ARCHIVO" | cut -f1))"
echo "Respaldo generado: $ARCHIVO"
EOF

sudo chmod 700 /usr/local/sbin/backup-ti3062.sh
```

Programar a las 02:00:

```bash
echo '0 2 * * * root /usr/local/sbin/backup-ti3062.sh >> /var/log/backup-ti3062.log 2>&1' | \
  sudo tee /etc/cron.d/backup-ti3062
sudo chmod 644 /etc/cron.d/backup-ti3062
```

Ejecutar una vez y verificar:

```bash
sudo /usr/local/sbin/backup-ti3062.sh
sudo ls -lh /respaldos/mariadb
sudo cat /var/log/syslog | grep backup-ti3062 | tail
```

📸 **Captura E-11b:** `ls -lh /respaldos/mariadb`, `crontab`/`/etc/cron.d/backup-ti3062` y el respaldo del día.

---

## 10. Restauración probada (P10 / E-12)

```bash
sudo mariadb -e "DROP DATABASE IF EXISTS ti3062_05_restore; CREATE DATABASE ti3062_05_restore;"
sudo sh -c 'gunzip -c /respaldos/mariadb/ti3062_05_*.sql.gz | mariadb ti3062_05_restore'
sudo mariadb -e "SELECT COUNT(*) AS pedidos_restaurados FROM ti3062_05_restore.pedidos;"
sudo mariadb -e "SELECT COUNT(*) AS pedidos_produccion FROM ti3062_05.pedidos;"
```

Los conteos deben coincidir. Luego:

```bash
sudo mariadb -e "DROP DATABASE ti3062_05_restore;"
```

📸 **Captura E-12:** ambos `COUNT(*)` iguales y restauración exitosa.

---

## 11. Pruebas P1–P13

Registre cada prueba en el sistema de gestión (módulo Validación) con ID, objetivo, comando, resultado esperado, resultado obtenido y control NIST. Las capturas deben mostrar el hostname.

### P1 · Acceso a la aplicación desde Internet

Desde su PC, navegue a `http://EIP_WEB/`. Inserte un pedido y verifíquelo en el listado. Inspeccione la respuesta de `api.php` si lo desea.

**Esperado:** aplicación operativa, inserta y lista datos desde MariaDB.
📸 Captura del formulario, el pedido nuevo y la insignia «API · MariaDB conectada».

### P2 · Escaneo de la base de datos desde Internet

```bash
nmap -Pn -p 22,80,443,3306 EIP_WEB
```

**Esperado:** solo 22/80/443 en `web-05`; 3306 cerrado desde Internet. En la consola, `bd-05` no tiene IP pública. Desde `web-05`, `nmap -Pn -p 3306 10.0.6.122` sí debe mostrarlo abierto (tráfico interno).

📸 Captura del `nmap` externo y de la ficha de `bd-05` sin IP pública.

### P3 · Conexión web-05 → bd-05

```bash
# En web-05
mysql -h 10.0.6.122 -u tienda05 -p -e "SELECT COUNT(*) FROM ti3062_05.pedidos;"
```

**Esperado:** conexión exitosa solo desde `10.0.5.181`.

### P4 · Salida a Internet desde bd-05

```bash
ping -c 3 1.1.1.1
curl -m 5 -sS https://aws.amazon.com >/dev/null; echo "curl exit=$?"
```

**Esperado:** `Network is unreachable` / fallo de `curl`. Si funciona, la ruta temporal no se eliminó: vuelva a §7.

📸 Captura E-02 final + P4 fallando.

### P5 · SSH con contraseña o como root

Desde su PC:

```bash
ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no root@EIP_WEB
ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no ubuntu@EIP_WEB
```

**Esperado:** `Permission denied (publickey)`.

### P6 · SSH administrativo sin TOTP

```bash
ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@EIP_WEB
# Deje vacío o ingrese un código incorrecto
```

**Esperado:** rechazo. Ver §6.4.

### P7 · Comando no autorizado en sudoers

```bash
# En web-05, como udev05
sudo -u udev05 sudo cat /etc/shadow
# Luego como admin:
sudo ausearch -k sudo_uso -ts recent | tail
```

**Esperado:** denegado por sudoers y registrado en auditd.

### P8 · Lectura del volumen LUKS cerrado

```bash
sudo umount /respaldos
sudo cryptsetup close respaldos05
lsblk
sudo file -s /dev/nvme1n1
sudo mount /dev/nvme1n1 /mnt    # debe fallar
sudo dd if=/dev/nvme1n1 bs=512 count=8 2>/dev/null | strings | head
```

**Esperado:** `LUKS encrypted file`, montaje fallido y ausencia de datos legibles. Vuelva a abrir:

```bash
sudo cryptsetup open /dev/nvme1n1 respaldos05
sudo mount /dev/mapper/respaldos05 /respaldos
```

### P9 · Coherencia UFW ↔ Security Groups

```bash
sudo ufw status verbose     # en web-05 y bd-05
```

Compare con las reglas de §4. Documente diferencias (por ejemplo, UFW restringe además por IP).

### P10 · Restauración de respaldo

Ver §10.

### P11 · Importación JSON y regeneración del PDF

En el sistema de gestión: cambie el estado de una tarea → **Exportar JSON** → **Importar JSON** → **Generar PDF**. El PDF debe reflejar el cambio. Ver §13.

### P12 · Privilegios mínimos del usuario de base de datos

```sql
SHOW GRANTS FOR 'tienda05'@'10.0.5.181';
```

**Esperado:** solo DML sobre `ti3062_05`, sin `ALL`, sin `%`.

### P13 · Autenticación TOTP exitosa

```bash
ssh -i ~/.ssh/ti3062_05_uadmin05 uadmin05@EIP_WEB
# Ingrese el código vigente
```

**Esperado:** acceso y prompt `uadmin05@web-05`.

### 11.5 Cierre de identidades: retirar la cuenta de arranque

La pauta limita a **3 usuarios por instancia** (uno por grupo funcional). La AMI de Ubuntu crea además el usuario `ubuntu`, que se usó para el despliegue. Una vez verificados `uadmin05`, `udev05` y `uaudit05`, retire esa cuenta para que el conteo sea exacto.

> **Antes de continuar:** abra una sesión nueva con `uadmin05` + TOTP y compruébela. Mantenga esa sesión abierta. Cree un snapshot de la instancia (o tenga claro cómo recuperarla) por si necesita revertir.

```bash
# En web-05 y bd-05, con una sesión de uadmin05 ya validada
getent passwd | awk -F: '$3 >= 1000 && $3 < 65534 { print $1 }'
# Debe listar: uadmin05, udev05, uaudit05, ubuntu

sudo pkill -KILL -u ubuntu || true
sudo userdel -r ubuntu

# Verificación final: solo tres usuarios humanos
getent passwd | awk -F: '$3 >= 1000 && $3 < 65534 { print $1 }'
```

A partir de este punto, sustituya `ubuntu@EIP_WEB` por `uadmin05@EIP_WEB` en cualquier comando de administración (incluido `scp` y el bastión `-J`). Si la sesión de `uadmin05` falla justo después, use el snapshot o vuelva a asociar temporalmente la llave `vockey` desde la consola.

📸 **Captura E-06 (definitiva):** `getent group admin05 dev05 audit05` y `getent passwd` con solo los tres usuarios funcionales.

---

## 12. Snapshots de los volúmenes (E-14)

Consola: **EC2 → Volumes** → seleccione el volumen raíz de `web-05` → **Actions → Create snapshot** → nombre `snap-web-05-AAAAMMDD`.

Repita con:
- Volumen raíz de `bd-05` → `snap-bd-05-AAAAMMDD`.
- Volumen LUKS de respaldos → `snap-respaldos-05-AAAAMMDD` (contiene cifrado LUKS; el snapshot de EBS no está cifrado por limitación de la cuenta, por eso el cifrado se aplica con LUKS).

📸 **Captura E-14:** lista de snapshots con los tres nombres y estado `completed`.

> En AWS Academy no se puede administrar cifrado EBS ni IAM/CloudTrail. Por eso los controles de identidad, MFA, cifrado y auditoría se aplican en el sistema operativo, y se complementan con Security Groups.

---

## 13. Publicar el sistema de gestión (GitHub + Cloudflare Pages)

### 13.1 Repositorio

```powershell
cd D:\TI3062-05
git init
git add .
git commit -m "chore: estructura inicial y prompt R.C.I."
# ... commits progresivos por módulo ...
git branch -M main
git remote add origin https://github.com/pulento-pepe/eva-4-seguridad.git
git push -u origin main
```

Verifique en GitHub:
- `index.html` en la raíz.
- `data/proyecto-05.json` accesible.
- Historial con varios commits (no uno solo).
- `tienda/config.php`, llaves y respaldos **no** aparecen (`.gitignore`).

### 13.2 Cloudflare Pages

> **Desviación documentada:** el nombre `ti3062-05` estaba ocupado por un proyecto Pages de otra cuenta, por lo que Cloudflare no permitió reutilizar `ti3062-05.pages.dev`. El sistema se publicó finalmente en **`https://ti3062-05-app.pages.dev`** (proyecto `ti3062-05-app`).

1. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Direct Upload** (no conectar el repositorio; el build es local).
2. Ejecute `build.ps1` y reúna `index.html` y `data/proyecto-05.json` en una carpeta de despliegue (por ejemplo `publicar/`).
3. Project name: **`ti3062-05-app`** (la URL resultante es `ti3062-05-app.pages.dev`).
4. Arrastre la carpeta `publicar/` o publique con Wrangler:
   `npx wrangler pages deploy .\publicar --project-name ti3062-05-app --branch main`.
5. **Deploy site**.
6. Abra `https://ti3062-05-app.pages.dev`, pruebe el panel, los filtros y la descarga del PDF.

> Si el nombre `ti3062-05-app` también estuviera ocupado, use otro sufijo y actualice `meta.systemUrl` en `data/proyecto-05.json`, `README.md` y esta guía antes de regenerar el PDF.

### 13.3 Verificación del PDF en vivo

1. Abra el sistema publicado.
2. Cambie un dato (por ejemplo, el avance de una tarea o el estado de una prueba).
3. Genere el PDF y confirme que el cambio aparece.
4. Exporte el JSON y verifique que el archivo descargado contiene el cambio.
5. Importe el JSON del repositorio y confirme que restaura el proyecto completo.

📸 **Captura E-15:** PDF generado con portada, fecha y las secciones 0–7.

---

## 14. Checklist de defensa

- [ ] `web-05` y `bd-05` encendidas; Elastic IP asociada.
- [ ] `https://ti3062-05-app.pages.dev` operativo.
- [ ] Repositorio público con historial de commits y `data/proyecto-05.json`.
- [ ] Tienda Aurora operativa en `http://18.214.84.255/` e inserta y lista desde MariaDB (no modo demo).
- [ ] `SHOW GRANTS` sin `ALL` y sin `%`.
- [ ] PDF generado desde el sistema; cambia al modificar un dato.
- [ ] P1–P13 documentadas con capturas y control NIST.
- [ ] Solo 3 usuarios humanos por instancia (`uadmin05`, `udev05`, `uaudit05`).
- [ ] Evidencias sin secretos, llaves, QR ni códigos de emergencia.
- [ ] Snapshots creados.
- [ ] Guion de 5 minutos: problema → arquitectura → controles → pruebas → PDF.

### Preguntas probables del docente

| Pregunta | Respuesta breve |
|---|---|
| ¿Por qué el tercer octeto? | `10.0.0.0/16` reserva el bloque; `10.0.5.0/24` y `10.0.6.0/24` identifican las subredes con NN=05 sin desperdiciar el /16. |
| ¿Cómo impide el acceso a la BD? | `sg-bd-05` solo acepta 3306/22 desde `sg-web-05`; la subred privada no tiene ruta a Internet; UFW refuerza; MariaDB escucha en `10.0.6.122`. |
| ¿Dónde está la contraseña de la BD? | En `/etc/tienda/config.php`, 640 root:www-data, fuera del repositorio. |
| ¿Qué pasa si se cae la AZ? | RTO 4 h/RPO 24 h con snapshots y dumps; mejora: Multi-AZ y réplica. Está en la sección 7 del documento. |
| ¿Por qué LUKS si EBS cifra? | La cuenta Learner Lab no permite administrar cifrado EBS; LUKS cifra a nivel de SO y protege el volumen adjunto y sus snapshots. |
| ¿Cómo se que el PDF no es fijo? | Se genera con jsPDF desde el estado en `localStorage`; al cambiar un dato y regenerar, el texto cambia. |

---

## 15. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| SSH pide contraseña | `PasswordAuthentication` sigue en `yes` | Revise `sshd -T`; el archivo en `sshd_config.d/` debe cargarse antes que otros. |
| SSH rechaza la llave | Permisos de `.ssh` o `authorized_keys` | `chmod 700 ~/.ssh`, `chmod 600 ~/.ssh/authorized_keys`, dueño correcto. |
| TOTP no aparece | PAM o `Match Group` mal aplicado | `sudo sshd -t`; revise `/etc/pam.d/sshd` y el bloque `Match`. |
| bd-05 no instala paquetes | Ruta temporal eliminada | Repita §7 y vuelva a revertir. |
| `api.php` responde 503 | No conecta a MariaDB | Verifique `bind-address`, UFW, `sg-bd-05`, y que `config.php` tenga la clave correcta. |
| La app queda en modo demo | `api.php` no responde | Abra `http://EIP/api.php?action=health`, revise logs de Apache y PHP. |
| El gráfico no aparece | CDN bloqueado | La tabla y los KPI siguen funcionando; permita `cdn.jsdelivr.net`. |
| PDF no descarga | Bloqueador de ventanas o CDN | Permita descargas y `cdnjs.cloudflare.com`. |
| MariaDB no escucha en 10.0.6.122 | `bind-address` incorrecto | Corrija `50-server.cnf`, reinicie y `ss -lntp`. |
| Cloudflare da 404 | Output directory incorrecto | Use `/` o suba `index.html` y `data/` en la raíz del proyecto. |

---

## Anexo · Orden de comandos consolidado

```bash
# ---------- web-05 ----------
sudo hostnamectl set-hostname web-05
sudo apt update && sudo apt -y upgrade
sudo apt -y install vim curl gnupg ufw auditd audispd-plugins libpam-google-authenticator chrony mariadb-client
sudo timedatectl set-timezone America/Santiago

sudo groupadd -f admin05; sudo groupadd -f dev05; sudo groupadd -f audit05
sudo useradd -m -s /bin/bash -G admin05 uadmin05
sudo useradd -m -s /bin/bash -G dev05 udev05
sudo useradd -m -s /bin/bash -G audit05 uaudit05
sudo passwd -l uadmin05; sudo passwd -l udev05; sudo passwd -l uaudit05
sudo install -d -m 750 -o root -g admin05 /srv/admin05
sudo install -d -m 750 -o root -g dev05 /srv/dev05
sudo install -d -m 750 -o root -g audit05 /srv/audit05

# SSH + MFA + sudoers + UFW + auditd: ver §6.3 a §6.7
# Apache + PHP + Tienda Aurora: ver §8.4

# ---------- bd-05 ----------
sudo hostnamectl set-hostname bd-05
sudo apt update && sudo apt -y install mariadb-server mariadb-client
sudo sed -i "s/^bind-address.*/bind-address = 10.0.6.122/" /etc/mysql/mariadb.conf.d/50-server.cnf
echo 'skip-name-resolve' | sudo tee -a /etc/mysql/mariadb.conf.d/50-server.cnf
sudo systemctl enable --now mariadb
sudo mariadb < /tmp/schema.sql
# Usuario tienda05, LUKS y respaldo: ver §8.3, §9 y §10
```

---

**Fin de la guía.** Si un paso no queda evidenciado, no cuenta. Repita la captura con el hostname visible y sin secretos.
