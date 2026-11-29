import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request) {
  try {
    // 1. Quem está pedindo vem SEMPRE da sessão, nunca do corpo da requisição
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Apenas administradores podem promover usuários." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const targetUserId =
      typeof body === "object" && body !== null && "targetUserId" in body
        ? body.targetUserId
        : undefined;

    if (typeof targetUserId !== "string" || !targetUserId) {
      return NextResponse.json(
        { error: "Usuário alvo não informado." },
        { status: 400 }
      );
    }

    // 2. Atualizar o cargo do funcionário alvo para ADMIN
    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: "ADMIN" },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({
      message: `O usuário ${updatedUser.name} agora é um Administrador.`,
      user: updatedUser,
    });

  } catch (error) {
    console.error("Erro ao promover usuário:", error);
    return NextResponse.json(
      { error: "Erro ao promover usuário." },
      { status: 500 }
    );
  }
}
