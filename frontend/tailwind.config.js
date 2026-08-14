/** @type {import(tailwindcss).Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: "#3B82F6",  // Blue accent Visualize Dashboard[cite: 1]
        accent: "#8B5CF6", // Purple AI accent Visualize reports[cite: 1]
      },
    },
  },
  plugins: [],
}
