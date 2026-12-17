module.exports = {
  apps: [
    {
      name: "my-yonz",
      script: "./server.js",
      cwd: "/root/my-yonz",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 2486
      }
    }
  ]
};
