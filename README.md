# Práctica de autenticación con Firebase

Aplicación web sencilla que usa **Firebase Authentication** para iniciar y cerrar sesión con correo y contraseña. Tiene dos roles: `estudiante` y `administrador`. El administrador puede consultar un informe de ejemplo; el servidor verifica el token de Firebase y el rol antes de responder.

La práctica utiliza JavaScript, Node.js, Express, Firebase Authentication, Firebase Admin SDK y Docker Compose. Se puede ejecutar con el **emulador oficial de Firebase Authentication** sin crear un proyecto en la nube, o conectarse a un proyecto real de Firebase. Las capturas de ambos casos están más abajo.

## Requisitos

- Docker Desktop instalado y en ejecución, con Docker Compose.
- Puertos 3001 y 9099 libres en la computadora.
- Conexión a internet para descargar las imágenes y dependencias la primera vez.

## Ejecución con el emulador

```bash
git clone https://github.com/alfonso1031/practica-autenticacion-firebase.git
cd practica-autenticacion-firebase
```

Antes de iniciar por primera vez, genere credenciales locales para el emulador:

```powershell
.\configurar-demo.ps1
```

El script guarda dos contraseñas aleatorias en `.env` y las muestra una vez para iniciar sesión. `.env` está excluido del repositorio. Después, levante la aplicación:

```bash
docker compose up --build -d
docker compose ps
docker compose logs app
```

La primera construcción puede tardar varios minutos. Cuando el registro de la aplicación indique que los usuarios están preparados, abra <http://localhost:3001>.

La aplicación crea dos cuentas **solo en el emulador**: `estudiante@ejemplo.com` (rol estudiante) y `admin@ejemplo.com` (rol administrador). Use las contraseñas que muestra el script.

1. Inicie sesión como estudiante y pulse **Consultar panel de administración**. La aplicación muestra que el acceso está reservado para administradores; la API responde con HTTP 403.
2. Pulse **Cerrar sesión** e ingrese con la cuenta de administrador.
3. Pulse **Consultar panel de administración**. La API comprueba el rol y devuelve el informe de ejemplo.
4. Pulse **Cerrar sesión** para volver al formulario.

El cierre de sesión elimina la sesión del navegador. En un sistema real, la revocación de tokens ya emitidos requiere controles adicionales de sesión; aquí no se implementa esa función.

## Capturas con el emulador

**Inicio de sesión**

![Formulario de inicio de sesión](capturas/inicio.png)

**Acceso denegado al estudiante**

![Usuario estudiante sin permiso de administrador](capturas/estudiante.png)

**Acceso permitido al administrador**

![Usuario administrador con acceso al informe](capturas/administrador.png)

**Cierre de sesión**

![Formulario después de cerrar sesión](capturas/cierre.png)

## Cómo se comprueba el rol

En el emulador, el servidor crea dos cuentas de prueba y asigna el rol mediante un *custom claim* de Firebase Admin SDK. Tras iniciar sesión, el navegador envía el ID token en el encabezado `Authorization`. El servidor verifica el token con `verifyIdToken` y comprueba el claim `rol` antes de devolver el informe. Ocultar o mostrar botones en el navegador no es la protección de la API.

El emulador emite tokens sin firma, aceptados por Admin SDK solo cuando se configura `FIREBASE_AUTH_EMULATOR_HOST`. Es una configuración exclusiva para desarrollo local. No exponga el emulador ni use esa variable o las cuentas de prueba en una aplicación real.

## Pruebas

Con los contenedores iniciados y Python 3 instalado en la computadora:

```bash
python -m unittest -v prueba_integracion
```

Se comprueba el rechazo sin sesión, el inicio de sesión, la denegación al estudiante, el acceso del administrador y una contraseña incorrecta. La prueba utiliza exclusivamente el emulador local.

## Conectar un proyecto real de Firebase

Para conectar un proyecto real es necesario tener acceso a Firebase y configurar las credenciales de ese proyecto. La práctica también se ejecutó con el proyecto `practica-autenticacion-f20e6`, utilizando dos cuentas creadas únicamente para esta demostración.

1. Cree o seleccione un proyecto en [Firebase Console](https://console.firebase.google.com/). En **Authentication > Sign-in method**, active **Correo electrónico/contraseña**.
2. Registre una aplicación web en la configuración del proyecto y obtenga `projectId`, `apiKey` y `authDomain` de su configuración de Firebase.
3. Copie `.env.example` a `.env` y complete `GCLOUD_PROJECT`, `FIREBASE_WEB_API_KEY` y `FIREBASE_AUTH_DOMAIN`. La clave web de Firebase identifica el proyecto; no es una credencial de administrador.
4. En **Configuración del proyecto > Cuentas de servicio**, genere una clave JSON para el SDK de Admin y guárdela localmente como `credenciales/firebase-admin.json`. La cuenta de servicio necesita el rol **Administrador de Firebase Authentication** en IAM para administrar usuarios y asignar roles. La clave es privada: no la comparta ni la suba a GitHub. La carpeta está excluida en `.gitignore` y `.dockerignore`.
5. En Authentication cree los usuarios de correo y contraseña que utilizará. No emplee las cuentas de prueba del emulador como credenciales reales.
6. Inicie la aplicación con el archivo de Compose para Firebase real:

   ```bash
   docker compose -f compose.firebase.yaml up --build -d
   ```

7. Asigne un rol a una cuenta existente desde la terminal, con la aplicación en ejecución:

   ```bash
   docker compose -f compose.firebase.yaml exec app node asignar_rol.js usuario@ejemplo.com administrador
   ```

   También se puede asignar `estudiante`. Después de cambiar el rol, cierre sesión y vuelva a entrar para obtener un token actualizado. La asignación se hace desde el servidor, no desde la página web.

8. Abra <http://localhost:3001> y entre con la cuenta creada en su proyecto. Esta opción necesita un proyecto y credenciales propios.

Para detener el modo real use `docker compose -f compose.firebase.yaml down`.

### Capturas con Firebase real

El método correo y contraseña está habilitado y las dos cuentas de demostración aparecen en la consola:

![Método de acceso habilitado en Firebase](capturas/firebase-proveedor.png)

![Usuarios de demostración en Firebase Authentication](capturas/firebase-usuarios.png)

La aplicación se ejecutó en Docker conectada a ese proyecto. Se muestra el inicio de sesión, el acceso denegado al estudiante, el acceso concedido al administrador y el cierre de sesión:

![Inicio de sesión con Firebase real](capturas/firebase-inicio.png)

![Acceso denegado para estudiante](capturas/firebase-estudiante.png)

![Acceso al panel de administrador](capturas/firebase-administrador.png)

![Cierre de sesión](capturas/firebase-cierre.png)

## Detener el modo de prueba

```bash
docker compose down
```

Las cuentas del emulador son temporales y se vuelven a crear al iniciar la aplicación.

## Referencias

- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Emulador de Authentication](https://firebase.google.com/docs/emulator-suite/connect_auth)
- [Roles mediante custom claims](https://firebase.google.com/docs/auth/admin/custom-claims)
