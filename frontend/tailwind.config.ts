import type { Config } from 'tailwindcss';

const config: Config = {
  // ARCHITECTURE DECISION: `class` strategy for dark mode.
  // Instead of responding to the OS preference (`media` strategy), we control
  // dark mode ourselves by toggling a `dark` class on <html>. This lets us
  // build a theme toggle button later — users can override their OS preference.
  darkMode: 'class',

  // Content paths tell Tailwind which files to scan for class names.
  // It removes any classes NOT found here from the production bundle (tree-shaking CSS).
  content: ['./index.html', './src/**/*.{ts,tsx}'],

  theme: {
    extend: {
      // Custom grid-template-areas for the bento layout
      gridTemplateColumns: {
        bento: 'repeat(6, 1fr)',
      },
      // Keyframe animation for the results panel fading in
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-subtle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out forwards',
        'pulse-subtle': 'pulse-subtle 1.5s ease-in-out infinite',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
