// Solo se ejecuta desde la terminal por un administrador del proyecto.
const admin = require('firebase-admin');
const [correo, rol] = process.argv.slice(2);
if (!correo || !['estudiante', 'administrador'].includes(rol)) {
  console.error('Uso: node asignar_rol.js correo estudiante|administrador');
  process.exit(1);
}
admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
admin.auth().getUserByEmail(correo)
  .then(async usuario => {
    await admin.auth().setCustomUserClaims(usuario.uid, { ...usuario.customClaims, rol });
    console.log(`Rol ${rol} asignado a ${correo}. Inicia sesión de nuevo para actualizar el token.`);
  })
  .catch(error => { console.error(error.message); process.exit(1); });
