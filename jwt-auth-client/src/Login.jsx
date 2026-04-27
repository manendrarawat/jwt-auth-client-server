import { useContext, useState } from "react";
import api, { setAccessToken } from "./api";
import { AuthContext } from "./AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { setToken } = useContext(AuthContext);

  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = async () => {
    const res = await api.post("/login", {
      email,
      password
    });

    setAccessToken(res.data.accessToken);
    setToken(res.data.accessToken);

    // ✅ redirect after successful login
    navigate("/dashboard");
  };

  return (
    <div className="login-card">
      <h1>Login</h1>
      <div className="login-form">
        <input
          placeholder="Email"
          onChange={(e) =>
            setEmail(e.target.value)
          }
        />

        <input
          type="password"
          placeholder="Password"
          onChange={(e) =>
            setPassword(e.target.value)
          }
        />

        <button onClick={login}>
          Login
        </button>
      </div>
    </div>
  );
}
