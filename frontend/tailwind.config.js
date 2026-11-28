/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F1F4F3", ink: "#162626", pine: { DEFAULT: "#12595B", dark: "#0C3F41", soft: "#DCE9E8" },
        line: "#D5DDDB", muted: "#5B6B6A",
        risk: { high: "#B3261E", medium: "#B7791F", low: "#2E7D5B" },
        slate2: "#4A6FA5", plum: "#7A4E7E",
      },
      fontFamily: { display: ['"Familjen Grotesk"', "system-ui", "sans-serif"], sans: ['"Hanken Grotesk"', "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
