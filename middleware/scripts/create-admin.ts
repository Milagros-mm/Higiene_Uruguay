import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

async function createAdminUser(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrador";
  const rawRole = (process.env.ADMIN_ROLE || "ADMIN").trim().toUpperCase();
  const role = rawRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN";

  if (!email || !password || password.length < 8) {
    console.error(
      "Debés definir ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 8 caracteres) como variables de entorno.",
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        name,
        password: hashedPassword,
        role,
      },
      create: {
        email,
        name,
        password: hashedPassword,
        role,
      },
      select: { id: true, email: true, role: true },
    });

    console.info(`Usuario administrador listo: ${user.email} (rol: ${user.role})`);
  } finally {
    await prisma.$disconnect();
  }
}

createAdminUser().catch((error) => {
  console.error("Error al crear usuario administrador:", error);
  process.exit(1);
});
