// Otorga el rol de administrador al primer usuario (los siguientes se promueven desde el panel).
// Uso: GOOGLE_APPLICATION_CREDENTIALS=service-account.json npm run set-admin -- correo@dominio
const email = process.argv[2];
if (!email) {
  console.error("Uso: npm run set-admin -- correo@dominio");
  process.exit(1);
}

const { auth } = await import("../src/firebase.js");
const usuario = await auth.getUserByEmail(email).catch(() => null);
if (!usuario) {
  console.error(`No existe una cuenta con el correo ${email}. Regístrala primero.`);
  process.exit(1);
}
await auth.setCustomUserClaims(usuario.uid, { ...usuario.customClaims, admin: true });
console.log(`${email} ahora es administrador. Debe cerrar sesión y volver a entrar.`);
