
<script>
    import { adminLogin } from '../utils/api';
  
    let username = $state('');
    let password = $state('');
    let error = $state('');
    let loading = $state(false);
    
    let { onLogin } = $props();
  
    async function handleLogin() {
      error = '';
  
      if (!username.trim() || !password) {
        error = 'Please enter your username and password.';
        return;
      }
  
      loading = true;
  
      try {
        const result = await adminLogin(username, password);
  
        if (!result.success || !result.token) {
          throw new Error(result.message || 'Login failed.');
        }
  
        // Keep the temporary session for this browser tab.
        sessionStorage.setItem('adminToken', result.token);
  
        onLogin?.();
  
      } catch (err) {
        error = err.message || 'Unable to connect. Please try again.';
      } finally {
        loading = false;
      }
    }
  </script>
  
  
  <div class="login-page">
    <div class="login-card">
      <div class="brand">SEMBANG STUDIO</div>
  
      <div class="login-heading">
        <h1>Welcome back</h1>
        <p>Sign in to manage your studio.</p>
      </div>
  
      <form onsubmit={(e) => {
        e.preventDefault();
        handleLogin();
      }}>
        <label for="username">Username</label>
        <input
          id="username"
          type="text"
          placeholder="Enter username"
          bind:value={username}
        />
  
        <label for="password">Password</label>
        <input
          id="password"
          type="password"
          placeholder="Enter password"
          bind:value={password}
        />
  
        {#if error}
          <p class="error">{error}</p>
        {/if}
  
        <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
      </form>
  
      <p class="footer">Sembang Studio · Admin Portal</p>
    </div>
  </div>
  
  <style>
    .login-page {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f4f3f0;
      font-family: Arial, sans-serif;
    }
  
    .login-card {
      width: 100%;
      max-width: 400px;
      padding: 40px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 10px 40px rgba(0,0,0,.07);
    }
  
    .brand {
      font-weight: 800;
      letter-spacing: 2px;
      font-size: 14px;
    }
  
    .login-heading {
      margin: 38px 0 28px;
    }
  
    h1 {
      font-size: 28px;
      margin: 0 0 8px;
    }
  
    .login-heading p,
    .footer {
      color: #777;
      font-size: 14px;
    }
  
    form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  
    label {
      font-size: 13px;
      font-weight: 600;
    }
  
    input {
      padding: 14px;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 15px;
      margin-bottom: 8px;
    }
  
    button {
      padding: 15px;
      border: 0;
      border-radius: 8px;
      background: #171717;
      color: white;
      font-weight: 600;
      cursor: pointer;
    }
  
    button:disabled {
      opacity: .6;
      cursor: not-allowed;
    }
  
    .error {
      color: #d93025;
      font-size: 13px;
    }
  
    .footer {
      text-align: center;
      margin: 28px 0 0;
    }
  
    @media (max-width: 480px) {
      .login-card {
        padding: 28px 22px;
      }
    }
  </style>
  