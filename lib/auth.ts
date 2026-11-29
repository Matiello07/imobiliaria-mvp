import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { DEFAULT_USER_PASSWORD } from "@/lib/constants";

// LÓGICA SEM BANCO DE DADOS (ZERO DB CHANGES):
// a flag é derivada comparando o hash atual com a senha padrão do sistema.
async function usesDefaultPassword(passwordHash: string): Promise<boolean> {
  if (!DEFAULT_USER_PASSWORD) return false;
  return bcrypt.compare(DEFAULT_USER_PASSWORD, passwordHash);
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        // 1. Validação dos dados de entrada (Zod)
        const result = loginSchema.safeParse(credentials);

        if (!result.success) {
          throw new Error("Dados inválidos.");
        }

        const { email, password } = result.data;

        // 2. Busca o usuário no banco
        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.password) {
          throw new Error("Credenciais inválidas.");
        }

        // 3. Verifica a senha fornecida
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
          throw new Error("Credenciais inválidas.");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          // Passamos a flag para o token
          isDefaultPassword: await usesDefaultPassword(user.password),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Atualização inicial no login
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.isDefaultPassword = user.isDefaultPassword;
      }

      // Suporte para atualizar a sessão via cliente (update())
      // Útil quando o usuário acaba de trocar a senha e queremos remover o bloqueio sem relogar.
      // O payload do cliente é ignorado: a flag é recalculada a partir do banco.
      if (trigger === "update") {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id },
            select: { password: true },
          });
          if (dbUser) {
            token.isDefaultPassword = await usesDefaultPassword(dbUser.password);
          }
        } catch (error) {
          // Falha momentânea no banco: mantém a flag atual (bloqueio segue) sem derrubar a sessão
          console.error("Erro ao revalidar a senha padrão:", error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.isDefaultPassword = token.isDefaultPassword;
      }
      return session;
    },
  },
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
