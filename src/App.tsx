import { useState, type FormEvent } from 'react'
import './App.css'

const VALID_USER = 'admin'
const VALID_PASS = 'password123'

function App() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loggedIn, setLoggedIn] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!username || !password) {
      setError('Username and password are required')
      return
    }
    if (username === VALID_USER && password === VALID_PASS) {
      setError('')
      setLoggedIn(true)
    } else {
      setError('Invalid username or password')
    }
  }

  const handleLogout = () => {
    setLoggedIn(false)
    setUsername('')
    setPassword('')
    setError('')
  }

  if (loggedIn) {
    return (
      <main className="container" data-testid="dashboard">
        <h1>Welcome, {username}!</h1>
        <p>You are now logged in.</p>
        <button onClick={handleLogout} data-testid="logout-btn">
          Log out
        </button>
      </main>
    )
  }

  return (
    <main className="container">
      <h1>Login</h1>
      <form onSubmit={handleSubmit} data-testid="login-form" noValidate>
        <label>
          Username
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            data-testid="username-input"
            autoComplete="username"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            data-testid="password-input"
            autoComplete="current-password"
          />
        </label>
        <button type="submit" data-testid="submit-btn">
          Sign in
        </button>
        {error && (
          <p className="error" data-testid="error-message" role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  )
}

export default App
