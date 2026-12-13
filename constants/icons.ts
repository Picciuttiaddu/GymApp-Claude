// A comprehensive set of SVG icons for various gym exercises, inspired by user-provided style.
// Using fill="currentColor" to allow easy color changes via CSS (e.g., text-white).

export const ICONS: { name: string, svg: string }[] = [
  // Barbell exercises
  { name: 'barbell', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 11H3V13H21V11Z M6 15H4V9H6V15Z M20 15H18V9H20V15Z M9 16H7V8H9V16Z M17 16H15V8H17V16Z"/></svg>' },
  { name: 'squat', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5.5 21V18H4V16H20V18H18.5V21H16.5V18H7.5V21H5.5ZM19 14H5L3 7H6V5H18V7H21L19 14ZM7.5 7H16.5V10H7.5V7Z M12 4C10.9 4 10 3.1 10 2C10 0.9 10.9 0 12 0C13.1 0 14 0.9 14 2C14 3.1 13.1 4 12 4Z"/></svg>' },
  { name: 'bench-press', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M22 8H2V10H22V8ZM5 11H3V15H5V11ZM21 11H19V15H21V11ZM18 11.5L16.25 4H7.75L6 11.5V17H18V11.5ZM13.5 12.5H15V15.5H13.5V12.5ZM9 12.5H10.5V15.5H9V12.5ZM11.25 12.5H12.75V15.5H11.25V12.5Z"/></svg>' },
  { name: 'deadlift', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C13.1 3 14 3.9 14 5C14 6.1 13.1 7 12 7C10.9 7 10 6.1 10 5C10 3.9 10.9 3 12 3ZM7 8H17L17.5 13H15V21H9V13H6.5L7 8ZM21 19H3V21H21V19Z M6 19H4V21H6V19Z M20 19H18V21H20V19Z"/></svg>' },
  { name: 'shoulder-press-barbell', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 4H3V6H21V4Z M6 8H4V4H6V8Z M20 8H18V4H20V8Z M9 9H7V4H9V9Z M17 9H15V4H17V9Z M8 10H16V13L15 17H13.5V22H10.5V17H9L8 13V10Z M12 11C10.9 11 10 11.9 10 13V15H14V13C14 11.9 13.1 11 12 11Z"/></svg>' },
  { name: 'hip-thrust', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M4 11H20V13H4V11ZM7 14H17V16H7V14ZM22 17H2V19H22V17ZM18 9C16.9 9 16 8.1 16 7C16 5.9 16.9 5 18 5C19.1 5 20 5.9 20 7C20 8.1 19.1 9 18 9Z M6 9C4.9 9 4 8.1 4 7C4 5.9 4.9 5 6 5C7.1 5 8 5.9 8 7C8 8.1 7.1 9 6 9Z"/></svg>' },

  // Dumbbell exercises
  { name: 'dumbbell', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 11H3V13H21V11Z M7 15H4V9H7V15Z M20 15H17V9H20V15Z"/></svg>' },
  { name: 'bicep-curl', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 6C10.9 6 10 6.9 10 8C10 9.1 10.9 10 12 10C13.1 10 14 9.1 14 8C14 6.9 13.1 6 12 6ZM16 11H8V13H9.5V22H11V17H13V22H14.5V13H16V11ZM7 14H5V11H7V14ZM19 14H17V11H19V14Z"/></svg>' },
  { name: 'tricep-extension', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 6C13.1 6 14 5.1 14 4C14 2.9 13.1 2 12 2C10.9 2 10 2.9 10 4C10 5.1 10.9 6 12 6Z M9 8H15L14 14H10L9 8Z M11 15H13V22H11V15Z M6 7H4V10H6V7Z M20 7H18V10H20V7Z"/></svg>' },
  { name: 'lateral-raise', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4Z M15 9H9V12.5L7 14L8 22H16L17 14L15 12.5V9Z M8 11H4V14H8V11Z M20 11H16V14H20V11Z"/></svg>' },
  { name: 'lunge', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4ZM17 9H14L13 14L15 16V22H13V17L10.5 15.5L9.5 12.5L10 9H7L5 11H2V14H5V11L7 9V22H9V14L11 12L12 16L13.5 10H17Z"/></svg>' },
  { name: 'shoulder-press-dumbbell', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 6C10.9 6 10 6.9 10 8C10 9.1 10.9 10 12 10C13.1 10 14 9.1 14 8C14 6.9 13.1 6 12 6Z M16 11H8V13.5L9.5 22H14.5L16 13.5V11Z M8 9H4V6H8V9Z M20 9H16V6H20V9Z"/></svg>' },

  // Machine and Cable exercises
  { name: 'lat-pulldown', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C10.9 2 10 2.9 10 4C10 5.1 10.9 6 12 6S14 5.1 14 4C14 2.9 13.1 2 12 2Z M21 7H3V9H21V7Z M18 10H6L7 16H9V22H15V16H17L18 10Z"/></svg>' },
  { name: 'cable-fly', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4Z M16 9H8L7 14H9.5V22H14.5V14H17L16 9Z M4 11H2V14H4V11Z M22 11H20V14H22V11Z"/></svg>' },
  { name: 'leg-press', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M15 15.5L13 13L15.5 10H22V18H19.5L15 15.5Z M14 20L11.5 22H2V15H4L10.5 16L14 20Z M5 4H11L13 8L8.5 12L5 4Z M13 9C11.9 9 11 8.1 11 7C11 5.9 11.9 5 13 5C14.1 5 15 5.9 15 7C15 8.1 14.1 9 13 9Z"/></svg>' },
  { name: 'leg-extension', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 22L12 17H10L8 12H16L14.5 22Z M20 10H4V12H20V10Z M22 2H2V8H22V2Z M10 7C9.45 7 9 6.55 9 6C9 5.45 9.45 5 10 5H14C14.55 5 15 5.45 15 6C15 6.55 14.55 7 14 7H10Z"/></svg>' },
  { name: 'tricep-pushdown', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4ZM16 9H8L7 15H9V22H15V15H17L16 9ZM4 2H2V22H4V2ZM22 2H20V22H22V2Z"/></svg>' },
  { name: 'face-pull', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4Z M16 9H8L7 15H9V22H15V15H17L16 9Z M4 11H2V14H4V11Z M22 11H20V14H22V11Z"/></svg>' },
  
  // Bodyweight exercises
  { name: 'pull-up', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 3H3V5H21V3ZM18 6H6L7 12H9V18H15V12H17L18 6ZM12 7C10.9 7 10 7.9 10 9C10 10.1 10.9 11 12 11S14 10.1 14 9C14 7.9 13.1 7 12 7Z"/></svg>' },
  { name: 'push-up', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 6C10.9 6 10 6.9 10 8C10 9.1 10.9 10 12 10C13.1 10 14 9.1 14 8C14 6.9 13.1 6 12 6ZM22 15L20 13L14 15L9 14L4 16L3 18H21L22 15Z M10 16H14V18H10V16Z"/></svg>' },
  { name: 'dip', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M22 6H20V16H22V6Z M4 6H2V16H4V6Z M12 7C10.9 7 10 7.9 10 9C10 10.1 10.9 11 12 11C13.1 11 14 10.1 14 9C14 7.9 13.1 7 12 7Z M16 12H8L7 18H9V22H15V18H17L16 12Z"/></svg>' },
  { name: 'abs', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4C10.9 4 10 4.9 10 6C10 7.1 10.9 8 12 8C13.1 8 14 7.1 14 6C14 4.9 13.1 4 12 4ZM16 9H8L7 15L9.5 17L8 22H16L14.5 17L17 15L16 9Z"/></svg>' },
  
  // Cardio
  { name: 'treadmill', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16L19 13H15L12 15L10 13L7 16H3V18H21V16Z M14.5 5C13.4 5 12.5 5.9 12.5 7C12.5 8.1 13.4 9 14.5 9S16.5 8.1 16.5 7C16.5 5.9 15.6 5 14.5 5Z M17 10H12L10 12L12 14H18V12L17 10Z M20 3H4V12H8L10 10H11V4H18V10H20V3Z"/></svg>' },
  { name: 'rowing-machine', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M21 15H11L9 18H2V15H7L12 12L8 10C8 10 5 11 3 13L2 12C4 10 8 8 11 8L13 10H21V12H15L21 15Z M12 5C10.9 5 10 5.9 10 7C10 8.1 10.9 9 12 9C13.1 9 14 8.1 14 7C14 5.9 13.1 5 12 5Z"/></svg>' },

  // General/Other
  { name: 'kettlebell', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3C10.34 3 9 4.34 9 6H15C15 4.34 13.66 3 12 3ZM19 8H5C3.9 8 3 8.9 3 10V14C3 16.76 5.24 19 8 19H16C18.76 19 21 16.76 21 14V10C21 8.9 20.1 8 19 8Z"/></svg>' },
  { name: 'weight-plate', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 14C10.9 14 10 13.1 10 12C10 10.9 10.9 10 12 10C13.1 10 14 10.9 14 12C14 13.1 13.1 14 12 14Z"/></svg>' },
  { name: 'flame', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M13.04 1.21C11.06 3.52 10.21 6.38 10.95 9.04C11.68 11.62 13.23 13.83 15.5 15.5C16.1 13.83 16.29 12.06 16.05 10.3C15.82 8.56 15.19 6.89 14.18 5.34C13.56 6.11 12.87 6.8 12.11 7.4C9.56 9.47 9.22 13.1 11.29 15.65C12.32 16.92 13.65 17.85 15.12 18.42C14.16 19.53 13.11 20.54 12 21.43C7.22 18.44 6.43 12.28 9.42 7.5C10.46 5.86 11.89 4.43 13.57 3.25C13.39 2.56 13.22 1.88 13.04 1.21Z"/></svg>' }
];
