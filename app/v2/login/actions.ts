"use server";

import {
  authenticate,
  createSession,
  destroySession,
} from "../../lib/auth";

import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  const username = String(
    formData.get("username") ?? ""
  ).trim();

  const password = String(
    formData.get("password") ?? ""
  );

  if (
    !username ||
    !password ||
    username.length > 100 ||
    password.length > 256
  ) {
    redirect("/v2/login?status=invalid");
  }

  const user = await authenticate(username, password);

  if (!user) {
    redirect("/v2/login?status=invalid");
  }

  await createSession(user.id);

  redirect("/v2/akun");
}

export async function logout() {
  await destroySession();

  redirect("/v2/login");
}