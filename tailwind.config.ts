import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      screens: {
        desk: '760px',
      },
      colors: {
        page: '#F9F5EB',
        card: '#FFFDF7',
        ink: '#463F36',
        muted: '#8D8375',
        goose: '#F5C85B',
        butter: '#FFF1B9',
        cream: '#FFF8DE',
        rice: '#F7F1E4',
        line: '#EEE4D2',
        sage: '#5E7359',
        sageDeep: '#415243',
        mint: '#BFE3D2',
        peach: '#F6C9A8',
        haze: '#BFD3E0',
        lilac: '#D9CDE8',
        blush: '#F4C7CC',
        cyanSoft: '#BEE0E0',
      },
      boxShadow: {
        soft: '0 16px 46px rgba(97,78,39,0.08)',
        tiny: '0 6px 18px rgba(97,78,39,0.07)',
        lift: '0 20px 52px rgba(97,78,39,0.13)',
      },
      borderRadius: {
        big: '28px',
        card: '22px',
        btn: '13px',
      },
      fontFamily: {
        sans: ['PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', 'sans-serif'],
        serif: ['Georgia', 'Songti SC', 'PingFang SC', 'serif'],
      },
      keyframes: {
        breathe: {
          '0%,100%': { opacity: '0.75', transform: 'translateY(0)' },
          '50%': { opacity: '1', transform: 'translateY(-4px)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '45%': { transform: 'scale(1.16)' },
          '100%': { transform: 'scale(1)' },
        },
        rise: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 2.2s ease-in-out infinite',
        pop: 'pop 0.34s ease-out',
        rise: 'rise 0.32s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
