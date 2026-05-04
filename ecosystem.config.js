module.exports = {
  apps: [
    {
      name: "fintrack-api",
      script: "src/index.js",
      cwd: "/home/ubuntu/fintrack/backend",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      error_file: "/home/ubuntu/logs/fintrack-error.log",
      out_file: "/home/ubuntu/logs/fintrack-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      merge_logs: true,
    },
  ],
};
