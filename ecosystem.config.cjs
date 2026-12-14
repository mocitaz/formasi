module.exports = {
  apps: [
    {
      name: "formasi",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3000",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "1200M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
