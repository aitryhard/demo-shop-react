import { useState } from "react";

export default function LoginPage({ onLogin, onBack }) {
  const [loginValue, setLoginValue] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    onLogin(loginValue);
    setLoginValue("");
  };

  return (
    <section className="panel login-box">
      <div className="page-bar">
        <h1>Вход в систему</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="login-input">
          <strong>Логин пользователя</strong>
        </label>
        <input
          id="login-input"
          className="input"
          value={loginValue}
          onChange={(event) => setLoginValue(event.target.value)}
          placeholder="Например: client1"
          autoComplete="username"
        />
        <p className="field-hint">Пароль не требуется — вход выполняется только по логину.</p>

        <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 12 }}>
          Войти
        </button>
      </form>

      <div className="hint-logins">
        <span className="field-hint">Тестовые логины:</span>
        {["client1", "client2", "manager1", "admin1"].map((login) => (
          <button
            key={login}
            type="button"
            className="btn"
            onClick={() => setLoginValue(login)}
          >
            {login}
          </button>
        ))}
      </div>
    </section>
  );
}
