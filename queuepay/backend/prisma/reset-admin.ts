// backend/prisma/reset-admin.ts
//
// Supprime tous les utilisateurs existants (Admin, Agents, Clients — la
// suppression cascade sur Agent, Wallet, Ticket, etc. grâce à onDelete: Cascade
// dans le schema.prisma) puis recrée un unique compte Admin propre.
//
// Utilisation :
//   cd backend
//   npx ts-node prisma/reset-admin.ts
//
// Si ts-node n'est pas installé : npm install -D ts-node

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Suppression de tous les utilisateurs existants...');
  const deleted = await prisma.user.deleteMany({});
  console.log(`${deleted.count} utilisateur(s) supprimé(s).`);

  const hashedPassword = await bcrypt.hash('Admin123!', 10);

  const admin = await prisma.user.create({
    data: {
      firstName: 'Admin',
      lastName: 'QueuePay',
      phone: '0340000000',
      password: hashedPassword,
      role: 'ADMIN',
      isActive: true,
      isVerified: true,
    },
  });

  console.log('Nouvel admin créé :');
  console.log(`  Téléphone : ${admin.phone}`);
  console.log(`  Mot de passe : Admin123!`);
  console.log('Change ce mot de passe une fois connecté si besoin.');
}

main()
  .catch((e) => {
    console.error('Erreur lors du reset :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });