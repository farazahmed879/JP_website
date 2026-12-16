module.exports = {
  content: ["<liveDir>/html/*.html"],
  css: ["<liveDir>/vendor/bootstrap.css"],
  output: "<liveDir>/vendor/out",
  safelist: { standard: [/^show$/, /^active$/, /^fade$/, /^collapse/, /^collapsing$/, /^open$/] },
  keyframes: false,
  fontFace: false,
  variables: false,
};
