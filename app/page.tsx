"use client";

import { loginUser } from "../services/authService";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const handleLogin = async () => {
    const result = await loginUser("logicuser@gmail.com", "12345678");

    if (result.success) {
      router.push("/dashboard");
    }
  };

  return (
    <div style={{ padding: "40px" }}>
      <h2>Login Page</h2>
      <button onClick={handleLogin}>Login</button>
    </div>
  );
}