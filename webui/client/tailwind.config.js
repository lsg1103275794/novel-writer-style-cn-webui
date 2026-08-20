/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Apple 风格黑暗模式颜色
        dark: {
          bg: '#1c1c1e',
          surface: '#2c2c2e',
          elevated: '#3a3a3c',
          border: '#48484a',
          text: {
            primary: '#ffffff',
            secondary: '#98989d',
            tertiary: '#636366'
          }
        },
        // 亮色模式
        light: {
          bg: '#f2f2f7',
          surface: '#ffffff',
          elevated: '#ffffff',
          border: '#c6c6c8',
          text: {
            primary: '#000000',
            secondary: '#6e6e73',
            tertiary: '#8e8e93'
          }
        },
        // 强调色
        accent: {
          blue: '#0a84ff',
          green: '#30d158',
          red: '#ff453a',
          orange: '#ff9f0a',
          purple: '#bf5af2'
        }
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['SF Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace']
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s infinite'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      }
    },
  },
  plugins: [],
}
