const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = "cesarcp1969@gmail.com";
  
  // Buscar si ya existe
  let user = await prisma.user.findUnique({
    where: { email },
  });

  if (user) {
    console.log(`El usuario administrador con correo ${email} ya existe.`);
    return;
  }

  // Hashear contraseña (puedes cambiar '123456' si lo deseas)
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash("123456", salt);

  // Crear usuario admin
  user = await prisma.user.create({
    data: {
      email,
      name: "Cesar Administrador",
      password: hashedPassword,
      role: "admin",
      active: true,
    },
  });

  console.log("¡Usuario administrador creado exitosamente!");
  console.log("Correo:", user.email);
  console.log("Contraseña: 123456");
  console.log("Rol:", user.role);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
