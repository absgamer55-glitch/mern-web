const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

// Colours come from the numbers in src/index.css (:root), so the whole site can be re-coloured from one place.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: v('ink'), // main text (ivory)
        mist: v('mist'), // page background (warm black); also the text colour on ivory buttons
        surface: v('surface'), // cards, inputs, menus
        glass: v('glass'), // soft raised panels
        resin: v('resin'), // gold used for small text and italics
        gold: v('gold'),
        plum: '#3B1140',
        night: '#14100F', // always dark, for text on light or gold backgrounds
        ivory: '#F4EEE4', // always light, for text on dark backgrounds
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
