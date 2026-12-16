
<script lang="ts">
    import { testBackendConnection } from "$lib/utils/api";
  
    let result = "";
    let loading = false;
  
    async function testConnection() {
      loading = true;
      result = "";
  
      try {
        const data = await testBackendConnection();
        result = JSON.stringify(data, null, 2);
      } catch (error) {
        result = "Connection failed. Check the browser console.";
      }
  
      loading = false;
    }
  </script>
  
  <svelte:head>
    <title>Backend Connection Test</title>
  </svelte:head>
  
  <main>
    <h1>Sembang Studio</h1>
    <h2>Backend Connection Test</h2>
  
    <button onclick={testConnection} disabled={loading}>
      {loading ? "Connecting..." : "Test Connection"}
    </button>
  
    <pre>{result}</pre>
  </main>
  
  <style>
    main {
      max-width: 600px;
      margin: 80px auto;
      padding: 24px;
      font-family: Arial, sans-serif;
    }
  
    button {
      padding: 12px 20px;
      cursor: pointer;
    }
  
    pre {
      margin-top: 20px;
      padding: 16px;
      background: #eee;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  </style>
  